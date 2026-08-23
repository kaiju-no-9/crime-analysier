import type { Request, Response } from "express";
import { prisma } from "db";
import { sendSuccess } from "../lib/response.js";

/**
 * Global Intelligence Network Graph
 * Returns a focused cross-case subgraph:
 *   - Top 15 repeat offenders (accused in 2+ cases)
 *   - Their associated cases (Case nodes)
 *   - Victims of those cases (Victim nodes)
 *   - Registering officer for each case (Employee node)
 *   - CO_ACCUSED relationships between accused sharing a case
 *
 * Max nodes: ~15 accused + ~30 cases + ~30 victims + ~15 officers = ~90 nodes max.
 * This replaces the broken "MATCH (n) RETURN n" approach that returned 883 nodes.
 */
export async function graphQuery(req: Request, res: Response): Promise<void> {
  const { query: cypherQuery, cypher, limit: rawLimit, parameters } = req.body;
  const resolvedQuery = cypherQuery ?? cypher ?? "MATCH (n) RETURN n";
  const limit = Math.max(1, Math.min(Number(rawLimit) || 5, 30));

  const nodeMap = new Map<string, { id: string; label: string; type: string; properties: Record<string, unknown> }>();
  const edgeSet = new Set<string>();
  const edges: Array<{ from: string; to: string; relationship: string; properties?: Record<string, unknown> }> = [];

  const addEdge = (from: string, to: string, relationship: string, properties?: Record<string, unknown>) => {
    const key = `${from}→${to}→${relationship}`;
    if (!edgeSet.has(key)) {
      edgeSet.add(key);
      edges.push({ from, to, relationship, properties });
    }
  };

  // ── Step 1: Top N repeat offenders ──────────────────────────────────────
  const repeatAccused = await prisma.$queryRaw<
    Array<{ accused_name: string; case_count: number }>
  >`
    SELECT "AccusedName" AS accused_name, COUNT(DISTINCT "CaseMasterID")::int AS case_count
    FROM "Accused"
    GROUP BY "AccusedName"
    HAVING COUNT(DISTINCT "CaseMasterID") >= 2
    ORDER BY case_count DESC
    LIMIT ${limit}
  `;

  const repeatNames = repeatAccused.map((r) => r.accused_name);
  if (repeatNames.length === 0) {
    sendSuccess(res, {
      query: resolvedQuery,
      parameters,
      results: { nodes: [], edges: [] },
      note: "No repeat offenders found in the database.",
    });
    return;
  }

  // ── Step 2: All accused rows for those names (with case + officer + unit) ─
  const accusedRows = await prisma.accused.findMany({
    where: { accusedName: { in: repeatNames } },
    include: {
      case: {
        include: {
          registeredByOfficer: { include: { rank: true } },
          registeredAtUnit: { include: { district: true } },
          victims: true,
        },
      },
    },
    take: 150, // guard
  });

  // Track which case IDs we've processed (to avoid duplicate nodes)
  const processedCaseIds = new Set<number>();

  for (const item of accusedRows) {
    const accusedId = `accused_${item.accusedName.replace(/\s+/g, "_")}`;
    const caseId = `case_${item.caseMasterId}`;

    // Accused node
    if (!nodeMap.has(accusedId)) {
      nodeMap.set(accusedId, {
        id: accusedId,
        label: item.accusedName,
        type: "Accused",
        properties: {
          age: item.ageYear,
          gender: item.genderId,
          repeatOffender: true,
          personId: item.personId,
          caseCount: repeatAccused.find((r) => r.accused_name === item.accusedName)?.case_count ?? 1,
        },
      });
    }

    // Case node
    if (!nodeMap.has(caseId)) {
      nodeMap.set(caseId, {
        id: caseId,
        label: `FIR #${item.case.caseNo || item.case.crimeNo}`,
        type: "Case",
        properties: {
          crimeNo: item.case.crimeNo,
          caseNo: item.case.caseNo,
          date: item.case.crimeRegisteredDate,
          station: item.case.registeredAtUnit?.unitName ?? null,
          district: item.case.registeredAtUnit?.district?.districtName ?? null,
        },
      });
    }

    // ACCUSED_IN edge
    addEdge(accusedId, caseId, "ACCUSED_IN", { personId: item.personId });

    // ── Per-case: victims + officer (only once per case) ──────────────────
    if (!processedCaseIds.has(item.caseMasterId)) {
      processedCaseIds.add(item.caseMasterId);

      // Officer node
      const officer = item.case.registeredByOfficer;
      const officerNodeId = `officer_${officer.employeeId}`;
      if (!nodeMap.has(officerNodeId)) {
        nodeMap.set(officerNodeId, {
          id: officerNodeId,
          label: officer.firstName,
          type: "Employee",
          properties: {
            employeeId: officer.employeeId,
            rank: officer.rank?.rankName ?? null,
          },
        });
      }
      addEdge(caseId, officerNodeId, "REGISTERED_BY");

      // Unit node
      const unit = item.case.registeredAtUnit;
      if (unit) {
        const unitNodeId = `unit_${unit.unitId}`;
        if (!nodeMap.has(unitNodeId)) {
          nodeMap.set(unitNodeId, {
            id: unitNodeId,
            label: unit.unitName,
            type: "Unit",
            properties: {
              unitId: unit.unitId,
              district: unit.district?.districtName ?? null,
            },
          });
        }
        addEdge(caseId, unitNodeId, "REGISTERED_AT");
      }

      // Victim nodes (max 3 per case to avoid explosion)
      const victimsToShow = item.case.victims.slice(0, 3);
      for (const v of victimsToShow) {
        const victimNodeId = `victim_${v.victimMasterId}`;
        if (!nodeMap.has(victimNodeId)) {
          nodeMap.set(victimNodeId, {
            id: victimNodeId,
            label: v.victimName,
            type: "Victim",
            properties: { age: v.ageYear, gender: v.genderId },
          });
        }
        addEdge(victimNodeId, caseId, "VICTIM_IN");
      }
    }
  }

  // ── Step 3: CO_ACCUSED edges (accused sharing a case) ────────────────────
  const coAccusedPairs = await prisma.$queryRaw<
    Array<{ accused_1_name: string; accused_2_name: string; case_master_id: number }>
  >`
    SELECT DISTINCT
      a1."AccusedName" AS accused_1_name,
      a2."AccusedName" AS accused_2_name,
      a1."CaseMasterID" AS case_master_id
    FROM "Accused" a1
    JOIN "Accused" a2
      ON a1."CaseMasterID" = a2."CaseMasterID"
      AND a1."AccusedName" < a2."AccusedName"
    WHERE a1."AccusedName" = ANY(${repeatNames})
      AND a2."AccusedName" = ANY(${repeatNames})
    LIMIT 60
  `;

  for (const pair of coAccusedPairs) {
    const id1 = `accused_${pair.accused_1_name.replace(/\s+/g, "_")}`;
    const id2 = `accused_${pair.accused_2_name.replace(/\s+/g, "_")}`;
    if (nodeMap.has(id1) && nodeMap.has(id2)) {
      addEdge(id1, id2, "CO_ACCUSED");
    }
  }

  const nodes = Array.from(nodeMap.values());

  sendSuccess(res, {
    query: resolvedQuery,
    parameters,
    results: { nodes, edges },
    note: "Cross-case knowledge graph: repeat offenders, their cases, victims, and registering officers.",
    stats: {
      totalNodes: nodes.length,
      accused: nodes.filter((n) => n.type === "Accused").length,
      cases: nodes.filter((n) => n.type === "Case").length,
      victims: nodes.filter((n) => n.type === "Victim").length,
      officers: nodes.filter((n) => n.type === "Employee").length,
      units: nodes.filter((n) => n.type === "Unit").length,
      edges: edges.length,
    },
  });
}

/**
 * Accused-Centric Network Graph
 * Given an accused name query, returns:
 *  - The accused + all their cases
 *  - Victims of those cases
 *  - Registering officer for each case
 *  - Co-accused who share any of those cases
 */
export async function getAccusedNetwork(req: Request, res: Response): Promise<void> {
  const name = String(req.query.name || "").trim();
  if (!name) {
    sendSuccess(res, { nodes: [], edges: [], note: "Provide ?name= query parameter" });
    return;
  }

  const nodeMap = new Map<string, { id: string; label: string; type: string; properties: Record<string, unknown> }>();
  const edgeSet = new Set<string>();
  const edges: Array<{ from: string; to: string; relationship: string; properties?: Record<string, unknown> }> = [];

  const addEdge = (from: string, to: string, relationship: string, props?: Record<string, unknown>) => {
    const key = `${from}→${to}→${relationship}`;
    if (!edgeSet.has(key)) {
      edgeSet.add(key);
      edges.push({ from, to, relationship, properties: props });
    }
  };

  // Find matching accused records (fuzzy name match, limit 5 persons)
  const matchingAccused = await prisma.accused.findMany({
    where: { accusedName: { contains: name, mode: "insensitive" } },
    include: {
      case: {
        include: {
          registeredByOfficer: { include: { rank: true } },
          registeredAtUnit: { include: { district: true } },
          victims: true,
          accused: true,
          complainants: true,
        },
      },
    },
    take: 50,
  });

  if (matchingAccused.length === 0) {
    sendSuccess(res, { nodes: [], edges: [], note: `No accused found matching "${name}"` });
    return;
  }

  for (const item of matchingAccused) {
    const accusedId = `accused_${item.accusedMasterId}`;
    const caseId = `case_${item.caseMasterId}`;

    // Primary accused node
    if (!nodeMap.has(accusedId)) {
      nodeMap.set(accusedId, {
        id: accusedId,
        label: item.accusedName,
        type: "Accused",
        properties: { age: item.ageYear, personId: item.personId, primary: true },
      });
    }

    // Case node
    if (!nodeMap.has(caseId)) {
      nodeMap.set(caseId, {
        id: caseId,
        label: `FIR #${item.case.caseNo || item.case.crimeNo}`,
        type: "Case",
        properties: {
          crimeNo: item.case.crimeNo,
          date: item.case.crimeRegisteredDate,
          station: item.case.registeredAtUnit?.unitName ?? null,
        },
      });
    }
    addEdge(accusedId, caseId, "ACCUSED_IN", { personId: item.personId });

    // Officer
    const officer = item.case.registeredByOfficer;
    const officerNodeId = `officer_${officer.employeeId}`;
    if (!nodeMap.has(officerNodeId)) {
      nodeMap.set(officerNodeId, {
        id: officerNodeId,
        label: officer.firstName,
        type: "Employee",
        properties: { rank: officer.rank?.rankName ?? null },
      });
    }
    addEdge(caseId, officerNodeId, "REGISTERED_BY");

    // Victims (max 3 per case)
    for (const v of item.case.victims.slice(0, 3)) {
      const victimNodeId = `victim_${v.victimMasterId}`;
      if (!nodeMap.has(victimNodeId)) {
        nodeMap.set(victimNodeId, {
          id: victimNodeId,
          label: v.victimName,
          type: "Victim",
          properties: { age: v.ageYear },
        });
      }
      addEdge(victimNodeId, caseId, "VICTIM_IN");
    }

    // Complainants (max 2 per case)
    for (const c of item.case.complainants.slice(0, 2)) {
      const complainantNodeId = `complainant_${c.complainantId}`;
      if (!nodeMap.has(complainantNodeId)) {
        nodeMap.set(complainantNodeId, {
          id: complainantNodeId,
          label: c.complainantName,
          type: "Complainant",
          properties: { age: c.ageYear },
        });
      }
      addEdge(complainantNodeId, caseId, "COMPLAINED_IN");
    }

    // Co-accused in same case
    for (const coAcc of item.case.accused) {
      if (coAcc.accusedMasterId === item.accusedMasterId) continue;
      const coAccNodeId = `accused_${coAcc.accusedMasterId}`;
      if (!nodeMap.has(coAccNodeId)) {
        nodeMap.set(coAccNodeId, {
          id: coAccNodeId,
          label: coAcc.accusedName,
          type: "Accused",
          properties: { age: coAcc.ageYear, personId: coAcc.personId, primary: false },
        });
      }
      addEdge(coAccNodeId, caseId, "ACCUSED_IN", { personId: coAcc.personId });
      addEdge(accusedId, coAccNodeId, "CO_ACCUSED");
    }
  }

  const nodes = Array.from(nodeMap.values());
  sendSuccess(res, {
    nodes,
    edges,
    stats: {
      totalNodes: nodes.length,
      accused: nodes.filter((n) => n.type === "Accused").length,
      cases: nodes.filter((n) => n.type === "Case").length,
      victims: nodes.filter((n) => n.type === "Victim").length,
      officers: nodes.filter((n) => n.type === "Employee").length,
      complainants: nodes.filter((n) => n.type === "Complainant").length,
      edges: edges.length,
    },
  });
}

export async function getCommunities(_req: Request, res: Response): Promise<void> {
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
