import type { Request, Response } from "express";
import { prisma } from "db";
import { sendSuccess, sendError } from "../lib/response.js";

export async function getAccused(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const accused = await prisma.accused.findUnique({
    where: { accusedMasterId: id },
    include: {
      case: { include: { caseCategory: true, caseStatus: true, crimeMajorHead: true } },
      arrestSurrenders: { include: { court: true, investigatingOfficer: true, state: true, district: true } },
    },
  });
  if (!accused) { sendError(res, 404, "NOT_FOUND", "Accused not found"); return; }
  sendSuccess(res, accused);
}

export async function getVictim(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const victim = await prisma.victim.findUnique({
    where: { victimMasterId: id },
    include: {
      case: { include: { caseCategory: true, caseStatus: true, crimeMajorHead: true } },
    },
  });
  if (!victim) { sendError(res, 404, "NOT_FOUND", "Victim not found"); return; }
  sendSuccess(res, victim);
}

export async function getComplainant(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const complainant = await prisma.complainantDetails.findUnique({
    where: { complainantId: id },
    include: {
      case: { include: { caseCategory: true, caseStatus: true, crimeMajorHead: true } },
      occupation: true,
      religion: true,
      caste: true,
    },
  });
  if (!complainant) { sendError(res, 404, "NOT_FOUND", "Complainant not found"); return; }
  sendSuccess(res, complainant);
}

export async function getEmployee(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const employee = await prisma.employee.findUnique({
    where: { employeeId: id },
    include: {
      rank: true,
      designation: true,
      unit: { include: { unitType: true, district: true } },
      district: true,
      casesRegistered: { orderBy: { crimeRegisteredDate: "desc" }, take: 20 },
      arrestsMade: { orderBy: { arrestSurrenderDate: "desc" }, take: 20, include: { case: true } },
    },
  });
  if (!employee) { sendError(res, 404, "NOT_FOUND", "Employee not found"); return; }
  sendSuccess(res, employee);
}

export async function getUnit(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const unit = await prisma.unit.findUnique({
    where: { unitId: id },
    include: {
      unitType: true,
      state: true,
      district: true,
      employeesPosted: { include: { rank: true, designation: true } },
    },
  });
  if (!unit) { sendError(res, 404, "NOT_FOUND", "Unit not found"); return; }
  sendSuccess(res, unit);
}

export async function getUnitCases(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);

  const { page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Number(page);
  const limitNum = Number(limit);
  const skip = (pageNum - 1) * limitNum;

  const [cases, total] = await Promise.all([
    prisma.caseMaster.findMany({
      where: { policeStationId: id },
      skip,
      take: limitNum,
      orderBy: { crimeRegisteredDate: "desc" },
      include: { caseCategory: true, caseStatus: true, crimeMajorHead: true },
    }),
    prisma.caseMaster.count({ where: { policeStationId: id } }),
  ]);

  sendSuccess(res, cases, { page: pageNum, total });
}

export async function getAccusedCases(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);

  const accused = await prisma.accused.findUnique({
    where: { accusedMasterId: id },
    select: { accusedMasterId: true },
  });
  if (!accused) { sendError(res, 404, "NOT_FOUND", "Accused not found"); return; }

  // Find all cases this accused is linked to through ArrestSurrender junction table
  const arrestLinks = await prisma.invArrestSurrenderAccused.findMany({
    where: { accusedMasterId: id },
    select: { arrestSurrenderId: true },
  });

  const arrestIds = arrestLinks.map((l) => l.arrestSurrenderId);

  const arrests = await prisma.arrestSurrender.findMany({
    where: { arrestSurrenderId: { in: arrestIds } },
    select: { caseMasterId: true },
  });

  const directCase = await prisma.accused.findUnique({
    where: { accusedMasterId: id },
    select: { caseMasterId: true },
  });

  const caseIds = new Set<number>();
  if (directCase) caseIds.add(directCase.caseMasterId);
  for (const a of arrests) caseIds.add(a.caseMasterId);

  const cases = await prisma.caseMaster.findMany({
    where: { caseMasterId: { in: [...caseIds] } },
    include: { caseCategory: true, caseStatus: true, crimeMajorHead: true },
    orderBy: { crimeRegisteredDate: "desc" },
  });

  sendSuccess(res, { cases });
}

export async function getAccusedNetwork(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);

  const accused = await prisma.accused.findUnique({
    where: { accusedMasterId: id },
    include: {
      case: true,
      arrestSurrenders: { include: { investigatingOfficer: true, court: true } },
    },
  });

  if (!accused) { sendError(res, 404, "NOT_FOUND", "Accused not found"); return; }

  const nodes: Array<{ id: string; label: string; type: string }> = [];
  const edges: Array<{ from: string; to: string; relationship: string; properties?: Record<string, unknown> }> = [];

  // This accused node
  const myNodeId = `accused_${id}`;
  nodes.push({ id: myNodeId, label: accused.accusedName, type: "Accused" });

  // Case node
  const caseNodeId = `case_${accused.caseMasterId}`;
  nodes.push({ id: caseNodeId, label: accused.case.crimeNo, type: "Case" });
  edges.push({ from: myNodeId, to: caseNodeId, relationship: "ACCUSED_IN" });

  // Other accused in the same case
  const coAccused = await prisma.accused.findMany({
    where: { caseMasterId: accused.caseMasterId, accusedMasterId: { not: id } },
  });
  for (const ca of coAccused) {
    const nodeId = `accused_${ca.accusedMasterId}`;
    nodes.push({ id: nodeId, label: ca.accusedName, type: "Accused" });
    edges.push({ from: myNodeId, to: nodeId, relationship: "CO_ACCUSED" });
    edges.push({ from: nodeId, to: caseNodeId, relationship: "ACCUSED_IN" });
  }

  // Arrest-linked accused (via junction table)
  for (const arrest of accused.arrestSurrenders) {
    const linkedAccused = await prisma.invArrestSurrenderAccused.findMany({
      where: { arrestSurrenderId: arrest.arrestSurrenderId, accusedMasterId: { not: id } },
    });
    for (const link of linkedAccused) {
      const linked = await prisma.accused.findUnique({
        where: { accusedMasterId: link.accusedMasterId },
      });
      if (linked) {
        const nodeId = `accused_${linked.accusedMasterId}`;
        if (!nodes.find((n) => n.id === nodeId)) {
          nodes.push({ id: nodeId, label: linked.accusedName, type: "Accused" });
        }
        edges.push({
          from: myNodeId,
          to: nodeId,
          relationship: "ARRESTED_WITH",
          properties: { arrest_date: arrest.arrestSurrenderDate },
        });
      }
    }

    // Officer node
    const officerId = `officer_${arrest.investigatingOfficer.employeeId}`;
    if (!nodes.find((n) => n.id === officerId)) {
      nodes.push({ id: officerId, label: arrest.investigatingOfficer.firstName, type: "Employee" });
    }
    edges.push({ from: officerId, to: myNodeId, relationship: "ARRESTED_BY" });
  }

  sendSuccess(res, { nodes, edges });
}

export async function getAccusedTransactions(_req: Request, res: Response): Promise<void> {
  // TODO: No transaction table in current schema — requires external financial data integration
  sendSuccess(res, { transactions: [], total: 0 });
}
