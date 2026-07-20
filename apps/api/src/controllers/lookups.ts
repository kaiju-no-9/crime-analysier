import type { Request, Response } from "express";
import { prisma } from "db";
import { sendSuccess } from "../lib/response.js";

export async function getCrimeHeads(_req: Request, res: Response): Promise<void> {
  const data = await prisma.crimeHead.findMany({
    where: { active: true },
    include: { crimeSubHeads: true },
    orderBy: { crimeGroupName: "asc" },
  });
  sendSuccess(res, data);
}

export async function getCrimeSubHeads(req: Request, res: Response): Promise<void> {
  const { crime_head_id } = req.query as { crime_head_id?: string };
  const where = crime_head_id ? { crimeHeadId: Number(crime_head_id) } : {};
  const data = await prisma.crimeSubHead.findMany({
    where,
    include: { crimeHead: true },
    orderBy: { seqId: "asc" },
  });
  sendSuccess(res, data);
}

export async function getCaseCategories(_req: Request, res: Response): Promise<void> {
  const data = await prisma.caseCategory.findMany();
  sendSuccess(res, data);
}

export async function getGravityOffences(_req: Request, res: Response): Promise<void> {
  const data = await prisma.gravityOffence.findMany();
  sendSuccess(res, data);
}

export async function getCaseStatuses(_req: Request, res: Response): Promise<void> {
  const data = await prisma.caseStatusMaster.findMany();
  sendSuccess(res, data);
}

export async function getActs(_req: Request, res: Response): Promise<void> {
  const data = await prisma.act.findMany({
    where: { active: true },
    include: { _count: { select: { sections: true } } },
    orderBy: { actCode: "asc" },
  });
  sendSuccess(res, data);
}

export async function getSections(req: Request, res: Response): Promise<void> {
  const { act_code } = req.query as { act_code?: string };
  const where = act_code ? { actCode: act_code } : undefined;
  const data = await prisma.section.findMany({
    where,
    include: { act: true },
    orderBy: { sectionCode: "asc" },
  });
  sendSuccess(res, data);
}

export async function getRanks(_req: Request, res: Response): Promise<void> {
  const data = await prisma.rank.findMany({
    where: { active: true },
    include: { _count: { select: { employees: true } } },
    orderBy: { hierarchy: "asc" },
  });
  sendSuccess(res, data);
}

export async function getDesignations(_req: Request, res: Response): Promise<void> {
  const data = await prisma.designation.findMany({
    where: { active: true },
    include: { _count: { select: { employees: true } } },
    orderBy: { sortOrder: "asc" },
  });
  sendSuccess(res, data);
}

export async function getDistricts(_req: Request, res: Response): Promise<void> {
  const data = await prisma.district.findMany({
    where: { active: true },
    include: { state: true },
    orderBy: { districtName: "asc" },
  });
  sendSuccess(res, data);
}

export async function getStates(_req: Request, res: Response): Promise<void> {
  const data = await prisma.state.findMany({
    where: { active: true },
    include: { _count: { select: { districts: true } } },
    orderBy: { stateName: "asc" },
  });
  sendSuccess(res, data);
}

export async function getUnitTypes(_req: Request, res: Response): Promise<void> {
  const data = await prisma.unitType.findMany({
    where: { active: true },
    orderBy: { hierarchy: "asc" },
  });
  sendSuccess(res, data);
}
