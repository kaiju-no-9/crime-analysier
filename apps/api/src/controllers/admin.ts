import type { Request, Response } from "express";
import { prisma } from "db";
import { sendSuccess, sendError } from "../lib/response.js";
import { listKeycloakUsers, updateKeycloakUserRole, getKeycloakUser } from "../services/keycloak.js";
import { writeAuditLog } from "../services/audit.js";

export async function getAuditLog(req: Request, res: Response): Promise<void> {
  const { page = "1", limit = "20", user_id, action, from, to } = req.query as Record<string, string>;

  const pageNum = Number(page);
  const limitNum = Number(limit);
  const skip = (pageNum - 1) * limitNum;

  const where: Record<string, unknown> = {};
  if (user_id) where.userId = user_id;
  if (action) where.action = action;
  if (from || to) {
    const dateFilter: Record<string, Date> = {};
    if (from) dateFilter.gte = new Date(from);
    if (to) dateFilter.lte = new Date(to);
    where.createdAt = dateFilter;
  }

  const [entries, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take: limitNum,
      orderBy: { createdAt: "desc" },
    }),
    prisma.auditLog.count({ where }),
  ]);

  sendSuccess(res, { entries, total, page: pageNum });
}

export async function listUsers(req: Request, res: Response): Promise<void> {
  const { page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Number(page);
  const limitNum = Number(limit);
  const first = (pageNum - 1) * limitNum;

  try {
    const { users, total } = await listKeycloakUsers(first, limitNum);
    sendSuccess(res, { users, total, page: pageNum });
  } catch (err) {
    console.error("[Admin] Failed to list Keycloak users:", err);

    // Fallback: list employees from database
    const [employees, empTotal] = await Promise.all([
      prisma.employee.findMany({
        skip: first,
        take: limitNum,
        include: {
          rank: true,
          designation: true,
          unit: { select: { unitName: true } },
          district: { select: { districtName: true } },
        },
        orderBy: { firstName: "asc" },
      }),
      prisma.employee.count(),
    ]);

    sendSuccess(res, { users: employees, total: empTotal, page: pageNum, source: "database" });
  }
}

export async function updateUserRole(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const role = String(req.body.role);

  try {
    await updateKeycloakUserRole(id, role);

    await writeAuditLog({
      userId: req.user?.userId ?? "system",
      email: req.user?.email,
      action: "ROLE_CHANGE",
      resource: "user",
      resourceId: id,
      details: { new_role: role },
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });

    sendSuccess(res, { success: true, user_id: id, role });
  } catch (err) {
    console.error("[Admin] Failed to update role:", err);
    sendError(res, 500, "UPDATE_FAILED", `Failed to update role: ${err instanceof Error ? err.message : "unknown error"}`);
  }
}

export async function systemHealth(_req: Request, res: Response): Promise<void> {
  const checks: Record<string, { status: string; latency_ms?: number; details?: unknown }> = {};

  // Database health check
  const dbStart = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = { status: "ok", latency_ms: Date.now() - dbStart };
  } catch {
    checks.database = { status: "error", latency_ms: Date.now() - dbStart };
  }

  // Case count
  try {
    const caseCount = await prisma.caseMaster.count();
    checks.cases = { status: "ok", latency_ms: 0, details: { total: caseCount } };
  } catch {
    checks.cases = { status: "error" };
  }

  // Employee count
  try {
    const empCount = await prisma.employee.count();
    checks.employees = { status: "ok", latency_ms: 0, details: { total: empCount } };
  } catch {
    checks.employees = { status: "error" };
  }

  // Chat sessions count
  try {
    const sessionCount = await prisma.chatSession.count();
    checks.chat_sessions = { status: "ok", latency_ms: 0, details: { total: sessionCount } };
  } catch {
    checks.chat_sessions = { status: "error" };
  }

  // Audit log count
  try {
    const auditCount = await prisma.auditLog.count();
    checks.audit_log = { status: "ok", latency_ms: 0, details: { total: auditCount } };
  } catch {
    checks.audit_log = { status: "error" };
  }

  const allHealthy = Object.values(checks).every((c) => c.status === "ok");

  sendSuccess(res, {
    status: allHealthy ? "healthy" : "degraded",
    timestamp: new Date().toISOString(),
    services: checks,
  });
}
