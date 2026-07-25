import type { Request, Response } from "express";
import { prisma } from "db";
import { sendSuccess, sendError } from "../lib/response.js";

export async function listCases(req: Request, res: Response): Promise<void> {
  const {
    page,
    limit,
    police_station_id,
    case_status_id,
    crime_major_head_id,
    case_category_id,
    gravity_offence_id,
    from,
    to,
  } = req.query as Record<string, unknown>;

  const where: Record<string, unknown> = {};
  if (police_station_id) where.policeStationId = Number(police_station_id);
  if (case_status_id) where.caseStatusId = Number(case_status_id);
  if (crime_major_head_id) where.crimeMajorHeadId = Number(crime_major_head_id);
  if (case_category_id) where.caseCategoryId = Number(case_category_id);
  if (gravity_offence_id) where.gravityOffenceId = Number(gravity_offence_id);
  if (from || to) {
    const dateFilter: Record<string, Date> = {};
    if (from) dateFilter.gte = new Date(from as string);
    if (to) dateFilter.lte = new Date(to as string);
    where.crimeRegisteredDate = dateFilter;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.max(1, Number(limit) || 20);
  const skip = (pageNum - 1) * limitNum;

  const [cases, total] = await Promise.all([
    prisma.caseMaster.findMany({
      where,
      skip,
      take: limitNum,
      orderBy: { crimeRegisteredDate: "desc" },
      include: {
        caseCategory: true,
        gravityOffence: true,
        crimeMajorHead: true,
        caseStatus: true,
        registeredAtUnit: true,
      },
    }),
    prisma.caseMaster.count({ where }),
  ]);

  sendSuccess(res, cases, { page: pageNum, total });
}

export async function getCase(req: Request, res: Response): Promise<void> {
  const param = String(req.params.case_id || "").trim();
  const numericId = Number(param);

  let whereClause: any = {};
  if (!isNaN(numericId) && /^\d+$/.test(param) && param.length <= 9) {
    whereClause = { caseMasterId: numericId };
  } else {
    whereClause = {
      OR: [
        { crimeNo: param },
        { caseNo: param }
      ]
    };
  }

  const caseData = await prisma.caseMaster.findFirst({
    where: whereClause,
    include: {
      victims: true,
      accused: true,
      complainants: true,
      arrestSurrenders: {
        include: { accused: true, investigatingOfficer: true, court: true, state: true, district: true },
      },
      actSectionAssociations: { include: { act: true, section: true } },
      chargesheetDetails: { include: { filedByOfficer: true } },
      registeredByOfficer: true,
      registeredAtUnit: { include: { unitType: true, district: true } },
      caseCategory: true,
      gravityOffence: true,
      crimeMajorHead: true,
      crimeMinorHead: true,
      caseStatus: true,
      court: true,
    },
  });

  if (!caseData) {
    sendError(res, 404, "NOT_FOUND", "Case not found");
    return;
  }

  sendSuccess(res, caseData);
}

export async function getCaseAccused(req: Request, res: Response): Promise<void> {
  const caseId = Number(req.params.case_id);
  const accused = await prisma.accused.findMany({
    where: { caseMasterId: caseId },
    include: { arrestSurrenders: true },
  });
  sendSuccess(res, { accused });
}

export async function getCaseVictims(req: Request, res: Response): Promise<void> {
  const caseId = Number(req.params.case_id);
  const victims = await prisma.victim.findMany({ where: { caseMasterId: caseId } });
  sendSuccess(res, { victims });
}

export async function getCaseComplainants(req: Request, res: Response): Promise<void> {
  const caseId = Number(req.params.case_id);
  const complainants = await prisma.complainantDetails.findMany({
    where: { caseMasterId: caseId },
    include: { occupation: true, religion: true, caste: true },
  });
  sendSuccess(res, { complainants });
}

export async function getCaseArrests(req: Request, res: Response): Promise<void> {
  const caseId = Number(req.params.case_id);
  const arrests = await prisma.arrestSurrender.findMany({
    where: { caseMasterId: caseId },
    include: {
      accused: true,
      investigatingOfficer: { include: { rank: true } },
      court: true,
      state: true,
      district: true,
      unit: true,
    },
    orderBy: { arrestSurrenderDate: "asc" },
  });
  sendSuccess(res, { arrests });
}

export async function getCaseActsSections(req: Request, res: Response): Promise<void> {
  const caseId = Number(req.params.case_id);
  const actsSections = await prisma.actSectionAssociation.findMany({
    where: { caseMasterId: caseId },
    include: { act: true, section: true },
    orderBy: [{ actOrderId: "asc" }, { sectionOrderId: "asc" }],
  });
  sendSuccess(res, { acts_sections: actsSections });
}

export async function getCaseChargesheet(req: Request, res: Response): Promise<void> {
  const caseId = Number(req.params.case_id);
  const chargesheet = await prisma.chargesheetDetails.findUnique({
    where: { caseMasterId: caseId },
    include: {
      filedByOfficer: { include: { rank: true, designation: true } },
    },
  });
  sendSuccess(res, { chargesheet });
}

export async function getCaseTimeline(req: Request, res: Response): Promise<void> {
  const caseId = Number(req.params.case_id);

  const caseData = await prisma.caseMaster.findUnique({
    where: { caseMasterId: caseId },
    include: {
      arrestSurrenders: {
        include: { accused: true, investigatingOfficer: true },
        orderBy: { arrestSurrenderDate: "asc" },
      },
      chargesheetDetails: { include: { filedByOfficer: true } },
      actSectionAssociations: { include: { act: true, section: true } },
    },
  });

  if (!caseData) {
    sendError(res, 404, "NOT_FOUND", "Case not found");
    return;
  }

  const events: Array<{
    date: Date | null;
    type: string;
    description: string;
    details: Record<string, unknown>;
  }> = [];

  events.push({
    date: caseData.crimeRegisteredDate,
    type: "CASE_REGISTERED",
    description: `FIR registered — Crime No: ${caseData.crimeNo}`,
    details: { crimeNo: caseData.crimeNo, caseNo: caseData.caseNo },
  });

  if (caseData.incidentFromDate) {
    events.push({
      date: caseData.incidentFromDate,
      type: "INCIDENT_START",
      description: "Incident occurred (start)",
      details: { from: caseData.incidentFromDate, to: caseData.incidentToDate },
    });
  }

  for (const arrest of caseData.arrestSurrenders) {
    events.push({
      date: arrest.arrestSurrenderDate,
      type: "ARREST",
      description: `Arrest of ${arrest.accused.accusedName} by ${arrest.investigatingOfficer.firstName}`,
      details: {
        accused: arrest.accused.accusedName,
        officer: arrest.investigatingOfficer.firstName,
      },
    });
  }

  if (caseData.chargesheetDetails) {
    events.push({
      date: caseData.chargesheetDetails.csDate,
      type: "CHARGESHEET",
      description: `Chargesheet filed (Type: ${caseData.chargesheetDetails.csType})`,
      details: {
        type: caseData.chargesheetDetails.csType,
        officer: caseData.chargesheetDetails.filedByOfficer.firstName,
      },
    });
  }

  events.sort((a, b) => {
    if (!a.date) return 1;
    if (!b.date) return -1;
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });

  sendSuccess(res, {
    timeline_events: events,
    sources: caseData.actSectionAssociations.map((a) => ({
      act: a.act.shortName ?? a.actId,
      section: a.sectionId,
    })),
  });
}

export async function getCaseSimilar(req: Request, res: Response): Promise<void> {
  const caseId = Number(req.params.case_id);
  const topK = Number(req.query.top_k) || 5;

  const caseDoc = await prisma.caseDocument.findFirst({
    where: { caseMasterId: caseId, sourceType: "brief_facts" },
    select: { docId: true },
  });

  if (!caseDoc) {
    sendSuccess(res, { similar_cases: [], similarity_scores: [] });
    return;
  }

  // pgvector cosine similarity search — raw SQL required for vector operations
  // Fetch the embedding via raw query (Unsupported type not in Prisma client)
  const embeddingRows = await prisma.$queryRaw<Array<{ embedding: string }>>`
    SELECT embedding::text FROM case_documents
    WHERE case_master_id = ${caseId} AND source_type = 'brief_facts'
    LIMIT 1
  `;

  if (embeddingRows.length === 0) {
    sendSuccess(res, { similar_cases: [], similarity_scores: [] });
    return;
  }

  const embedding = embeddingRows[0]!.embedding;

  const results = await prisma.$queryRaw<
    Array<{
      case_master_id: number;
      crime_no: string;
      text_chunk: string;
      similarity: number;
    }>
  >`
    SELECT
      cd.case_master_id,
      cd.crime_no,
      cd.text_chunk,
      1 - (cd.embedding <=> ${embedding}::vector) AS similarity
    FROM case_documents cd
    WHERE cd.source_type = 'brief_facts'
      AND cd.case_master_id != ${caseId}
    ORDER BY cd.embedding <=> ${embedding}::vector
    LIMIT ${topK}
  `;

  sendSuccess(res, {
    similar_cases: results.map((r) => ({
      case_master_id: r.case_master_id,
      crime_no: r.crime_no,
      text_chunk: r.text_chunk,
    })),
    similarity_scores: results.map((r) => r.similarity),
  });
}

export async function getCaseNetwork(req: Request, res: Response): Promise<void> {
  const caseId = Number(req.params.case_id);

  const caseData = await prisma.caseMaster.findUnique({
    where: { caseMasterId: caseId },
    include: {
      accused: true,
      victims: true,
      complainants: true,
      registeredByOfficer: { include: { rank: true } },
      arrestSurrenders: { include: { accused: true, investigatingOfficer: true } },
    },
  });

  if (!caseData) {
    sendError(res, 404, "NOT_FOUND", "Case not found");
    return;
  }

  const nodes: Array<{ id: string; label: string; type: string }> = [];
  const edges: Array<{ from: string; to: string; relationship: string; properties?: Record<string, unknown> }> = [];

  // Case node
  nodes.push({ id: `case_${caseId}`, label: caseData.crimeNo, type: "Case" });

  // Accused nodes + edges
  for (const a of caseData.accused) {
    const nodeId = `accused_${a.accusedMasterId}`;
    nodes.push({ id: nodeId, label: a.accusedName, type: "Accused" });
    edges.push({ from: nodeId, to: `case_${caseId}`, relationship: "ACCUSED_IN", properties: { personId: a.personId } });
  }

  // Victim nodes + edges
  for (const v of caseData.victims) {
    const nodeId = `victim_${v.victimMasterId}`;
    nodes.push({ id: nodeId, label: v.victimName, type: "Victim" });
    edges.push({ from: nodeId, to: `case_${caseId}`, relationship: "VICTIM_IN" });
  }

  // Complainant nodes + edges
  for (const c of caseData.complainants) {
    const nodeId = `complainant_${c.complainantId}`;
    nodes.push({ id: nodeId, label: c.complainantName, type: "Complainant" });
    edges.push({ from: nodeId, to: `case_${caseId}`, relationship: "COMPLAINED_IN" });
  }

  // Officer node + edge
  const officer = caseData.registeredByOfficer;
  const officerNodeId = `officer_${officer.employeeId}`;
  nodes.push({ id: officerNodeId, label: officer.firstName, type: "Employee" });
  edges.push({ from: `case_${caseId}`, to: officerNodeId, relationship: "REGISTERED_BY" });

  // Arrest edges — connect accused to arresting officers
  for (const arrest of caseData.arrestSurrenders) {
    const arrestNodeId = `arrest_${arrest.arrestSurrenderId}`;
    nodes.push({ id: arrestNodeId, label: `Arrest ${arrest.arrestSurrenderDate ?? ""}`, type: "Arrest" });
    edges.push({
      from: `accused_${arrest.accusedMasterId}`,
      to: arrestNodeId,
      relationship: "ARRESTED_FOR",
      properties: { date: arrest.arrestSurrenderDate },
    });
    edges.push({
      from: arrestNodeId,
      to: `officer_${arrest.investigatingOfficer.employeeId}`,
      relationship: "ARRESTED_BY",
    });
  }

  // Co-accused edges (accused persons who share other cases)
  const allAccusedIds = caseData.accused.map((a) => a.accusedMasterId);
  if (allAccusedIds.length > 1) {
    const coAccusedCases = await prisma.accused.findMany({
      where: {
        caseMasterId: { not: caseId },
        accusedMasterId: { in: allAccusedIds },
      },
      select: { accusedMasterId: true, caseMasterId: true },
    });

    const seen = new Set<string>();
    for (const ca of coAccusedCases) {
      const otherAccused = await prisma.accused.findMany({
        where: { caseMasterId: ca.caseMasterId, accusedMasterId: { notIn: allAccusedIds } },
        select: { accusedMasterId: true, accusedName: true },
      });
      for (const other of otherAccused) {
        const key = `${ca.accusedMasterId}-${other.accusedMasterId}`;
        if (!seen.has(key)) {
          seen.add(key);
          const otherNodeId = `accused_${other.accusedMasterId}`;
          if (!nodes.find((n) => n.id === otherNodeId)) {
            nodes.push({ id: otherNodeId, label: other.accusedName, type: "Accused" });
          }
          edges.push({
            from: `accused_${ca.accusedMasterId}`,
            to: otherNodeId,
            relationship: "CO_ACCUSED",
            properties: { shared_case_count: 1 },
          });
        }
      }
    }
  }

  sendSuccess(res, { nodes, edges });
}
