import type { Request, Response } from "express";
import { prisma } from "db";
import { sendSuccess } from "../lib/response.js";

export async function graphQuery(req: Request, res: Response): Promise<void> {
  const { query: cypherQuery, parameters } = req.body;

  // Build graph data from PostgreSQL relationships as a Neo4j substitute
  // When Neo4j is connected, forward the Cypher query to the Neo4j driver

  // Parse the query intent — support basic relationship traversal
  const nodes: Array<{ id: string; label: string; type: string; properties: Record<string, unknown> }> = [];
  const edges: Array<{ from: string; to: string; relationship: string; properties: Record<string, unknown> }> = [];

  // Default: return the full relationship graph for all entities
  const accused = await prisma.accused.findMany({
    take: 100,
    include: { case: true },
  });

  const victims = await prisma.victim.findMany({
    take: 100,
    include: { case: true },
  });

  for (const a of accused) {
    nodes.push({
      id: `accused_${a.accusedMasterId}`,
      label: a.accusedName,
      type: "Accused",
      properties: { age: a.ageYear, gender: a.genderId },
    });
    edges.push({
      from: `accused_${a.accusedMasterId}`,
      to: `case_${a.caseMasterId}`,
      relationship: "ACCUSED_IN",
      properties: { personId: a.personId },
    });
  }

  for (const v of victims) {
    nodes.push({
      id: `victim_${v.victimMasterId}`,
      label: v.victimName,
      type: "Victim",
      properties: { age: v.ageYear },
    });
    edges.push({
      from: `victim_${v.victimMasterId}`,
      to: `case_${v.caseMasterId}`,
      relationship: "VICTIM_IN",
      properties: {},
    });
  }

  sendSuccess(res, {
    query: cypherQuery,
    parameters,
    results: { nodes, edges },
    note: "Graph built from PostgreSQL relationships. Connect Neo4j for native Cypher execution.",
  });
}

export async function getCommunities(_req: Request, res: Response): Promise<void> {
  // Community detection: find clusters of accused who appear together across multiple cases
  const coAccusedPairs = await prisma.$queryRaw<
    Array<{
      accused_1: number;
      accused_1_name: string;
      accused_2: number;
      accused_2_name: string;
      shared_cases: number;
    }>
  >`
    SELECT
      a1."AccusedMasterID" AS accused_1,
      a1."AccusedName" AS accused_1_name,
      a2."AccusedMasterID" AS accused_2,
      a2."AccusedName" AS accused_2_name,
      COUNT(DISTINCT a1."CaseMasterID")::int AS shared_cases
    FROM "Accused" a1
    JOIN "Accused" a2
      ON a1."CaseMasterID" = a2."CaseMasterID"
      AND a1."AccusedMasterID" < a2."AccusedMasterID"
    GROUP BY a1."AccusedMasterID", a1."AccusedName", a2."AccusedMasterID", a2."AccusedName"
    HAVING COUNT(DISTINCT a1."CaseMasterID") >= 2
    ORDER BY shared_cases DESC
  `;

  // Build simple communities via union-find on shared cases
  const communityMap = new Map<number, Set<number>>();
  const nodeNames = new Map<number, string>();

  for (const pair of coAccusedPairs) {
    nodeNames.set(pair.accused_1, pair.accused_1_name);
    nodeNames.set(pair.accused_2, pair.accused_2_name);

    const set1 = communityMap.get(pair.accused_1);
    const set2 = communityMap.get(pair.accused_2);

    if (set1 && set2) {
      if (set1 !== set2) {
        for (const node of set2) set1.add(node);
        for (const node of set2) communityMap.set(node, set1);
      }
    } else if (set1) {
      set1.add(pair.accused_2);
      communityMap.set(pair.accused_2, set1);
    } else if (set2) {
      set2.add(pair.accused_1);
      communityMap.set(pair.accused_1, set2);
    } else {
      const newSet = new Set([pair.accused_1, pair.accused_2]);
      communityMap.set(pair.accused_1, newSet);
      communityMap.set(pair.accused_2, newSet);
    }
  }

  const seen = new Set<Set<number>>();
  const communities: Array<{ id: number; members: Array<{ id: number; name: string }>; size: number }> = [];
  let communityId = 1;

  for (const [, members] of communityMap) {
    if (seen.has(members)) continue;
    seen.add(members);
    communities.push({
      id: communityId++,
      members: [...members].map((id) => ({ id, name: nodeNames.get(id) ?? "" })),
      size: members.size,
    });
  }

  sendSuccess(res, { communities: communities.filter((c) => c.size >= 2) });
}

export async function getCentrality(req: Request, res: Response): Promise<void> {
  const type = (req.query.type as string) ?? "degree";
  const limit = Number(req.query.limit) || 20;

  if (type === "degree") {
    // Degree centrality: count how many cases each accused appears in
    const results = await prisma.accused.groupBy({
      by: ["accusedMasterId"],
      _count: { caseMasterId: true },
      orderBy: { _count: { caseMasterId: "desc" } },
      take: limit,
    });

    const enriched = await Promise.all(
      results.map(async (r) => {
        const accused = await prisma.accused.findUnique({
          where: { accusedMasterId: r.accusedMasterId },
          select: { accusedName: true },
        });
        return {
          id: r.accusedMasterId,
          name: accused?.accusedName ?? "",
          centrality: r._count.caseMasterId,
          type: "Accused",
        };
      }),
    );

    sendSuccess(res, { nodes: enriched, centrality_type: "degree" });
  } else {
    // Betweenness: approximated by case count for nodes that bridge different crime types
    const results = await prisma.$queryRaw<
      Array<{
        employee_id: number;
        name: string;
        cases_registered: number;
        cases_investigated: number;
        betweenness: number;
      }>
    >`
      SELECT
        e."EmployeeID" AS employee_id,
        e."FirstName" AS name,
        COUNT(DISTINCT cm."CaseMasterID")::int AS cases_registered,
        COUNT(DISTINCT ar."ArrestSurrenderID")::int AS cases_investigated,
        (COUNT(DISTINCT cm."CaseMasterID") + COUNT(DISTINCT ar."ArrestSurrenderID"))::float
          / NULLIF((SELECT COUNT(*) FROM "CaseMaster"), 0) AS betweenness
      FROM "Employee" e
      LEFT JOIN "CaseMaster" cm ON e."EmployeeID" = cm."PolicePersonID"
      LEFT JOIN "ArrestSurrender" ar ON e."EmployeeID" = ar."IOID"
      GROUP BY e."EmployeeID", e."FirstName"
      HAVING (COUNT(DISTINCT cm."CaseMasterID") + COUNT(DISTINCT ar."ArrestSurrenderID")) > 0
      ORDER BY betweenness DESC
      LIMIT ${limit}
    `;

    sendSuccess(res, { nodes: results, centrality_type: "betweenness" });
  }
}

export async function getShortestPath(req: Request, res: Response): Promise<void> {
  const fromId = Number(req.query.from);
  const toId = Number(req.query.to);

  // BFS-style shortest path through shared cases
  const fromAccused = await prisma.accused.findUnique({
    where: { accusedMasterId: fromId },
    select: { accusedName: true },
  });
  const toAccused = await prisma.accused.findUnique({
    where: { accusedMasterId: toId },
    select: { accusedName: true },
  });

  if (!fromAccused || !toAccused) {
    sendSuccess(res, { path: [], distance: -1, error: "One or both entities not found" });
    return;
  }

  // Find shared cases (direct connection)
  const sharedCases = await prisma.$queryRaw<
    Array<{ case_id: number; crime_no: string }>
  >`
    SELECT DISTINCT cm."CaseMasterID" AS case_id, cm."CrimeNo" AS crime_no
    FROM "Accused" a1
    JOIN "Accused" a2 ON a1."CaseMasterID" = a2."CaseMasterID"
    JOIN "CaseMaster" cm ON a1."CaseMasterID" = cm."CaseMasterID"
    WHERE a1."AccusedMasterID" = ${fromId}
      AND a2."AccusedMasterID" = ${toId}
  `;

  if (sharedCases.length > 0) {
    sendSuccess(res, {
      path: [
        { id: fromId, name: fromAccused.accusedName, type: "Accused" },
        { id: sharedCases[0]!.case_id, name: sharedCases[0]!.crime_no, type: "Case" },
        { id: toId, name: toAccused.accusedName, type: "Accused" },
      ],
      distance: 2,
      relationship: "CO_ACCUSED_IN_SAME_CASE",
    });
    return;
  }

  // 2-hop: through an intermediate accused
  const intermediateCases = await prisma.$queryRaw<
    Array<{ accused_id: number; accused_name: string; case_id: number; crime_no: string }>
  >`
    SELECT DISTINCT
      a3."AccusedMasterID" AS accused_id,
      a3."AccusedName" AS accused_name,
      cm."CaseMasterID" AS case_id,
      cm."CrimeNo" AS crime_no
    FROM "Accused" a1
    JOIN "Accused" a2 ON a1."CaseMasterID" = a2."CaseMasterID" AND a2."AccusedMasterID" = ${toId}
    JOIN "Accused" a3 ON a3."CaseMasterID" = a1."CaseMasterID" AND a3."AccusedMasterID" != ${fromId} AND a3."AccusedMasterID" != ${toId}
    JOIN "Accused" a4 ON a4."AccusedMasterID" = a3."AccusedMasterID" AND a4."CaseMasterID" != a1."CaseMasterID"
    JOIN "CaseMaster" cm ON a4."CaseMasterID" = cm."CaseMasterID"
    WHERE a1."AccusedMasterID" = ${fromId}
    LIMIT 1
  `;

  if (intermediateCases.length > 0) {
    const inter = intermediateCases[0]!;
    sendSuccess(res, {
      path: [
        { id: fromId, name: fromAccused.accusedName, type: "Accused" },
        { id: inter.case_id, name: inter.crime_no, type: "Case" },
        { id: inter.accused_id, name: inter.accused_name, type: "Accused" },
        { id: toId, name: toAccused.accusedName, type: "Accused" },
      ],
      distance: 4,
      relationship: "INDIRECT_CO_ACCUSED",
    });
    return;
  }

  sendSuccess(res, {
    path: [
      { id: fromId, name: fromAccused.accusedName, type: "Accused" },
      { id: toId, name: toAccused.accusedName, type: "Accused" },
    ],
    distance: -1,
    relationship: "NO_PATH_FOUND",
  });
}
