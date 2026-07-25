import type { Request, Response } from "express";
import { prisma } from "db";
import { env } from "../../config/env.js";
import { sendSuccess, sendError } from "../lib/response.js";
import {
  loginViaKeycloak,
  refreshKeycloakToken,
  logoutKeycloak,
  getKeycloakUser,
} from "../services/keycloak.js";
import { blacklistToken } from "../services/redis.js";
import { writeAuditLog } from "../services/audit.js";

function extractJti(token: string): string | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1]!, "base64url").toString());
    return payload.jti ?? null;
  } catch {
    return null;
  }
}

function extractExp(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1]!, "base64url").toString());
    return payload.exp ?? null;
  } catch {
    return null;
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body;

  if (env.DEV_AUTH_BYPASS === "true") {
    // Attach a synthetic admin user so development is keycloak-independent
    sendSuccess(res, {
      token: "dev-bypass-token",
      refresh_token: "dev-bypass-refresh-token",
      user: {
        id: "dev-bypass-user",
        name: "Developer Admin",
        email: email,
        roles: ["admin"],
        role: "admin",
      },
      expires_in: 3600,
    });
    return;
  }

  try {
    const kcTokens = await loginViaKeycloak(email, password);

    // Fetch user profile from Keycloak to get employee linkage
    let employeeInfo = null;
    try {
      const parts = kcTokens.access_token.split(".");
      if (parts.length === 3) {
        const payload = JSON.parse(Buffer.from(parts[1]!, "base64url").toString());
        const userId = payload.sub;

        const kcUser = await getKeycloakUser(userId);
        employeeInfo = {
          id: userId,
          name: [kcUser.firstName, kcUser.lastName].filter(Boolean).join(" "),
          email: kcUser.email,
          roles: kcUser.realmRoles ?? [],
        };
      }
    } catch {
      // Employee linkage is optional — Keycloak auth is primary
    }

    await writeAuditLog({
      userId: employeeInfo?.id ?? email,
      email,
      action: "LOGIN",
      resource: "auth",
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });

    sendSuccess(res, {
      token: kcTokens.access_token,
      refresh_token: kcTokens.refresh_token,
      user: employeeInfo,
      expires_in: kcTokens.expires_in,
    });
  } catch (err) {
    console.error("[Auth] Login failed:", err);
    sendError(res, 401, "UNAUTHORIZED", "Invalid credentials");
  }
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const { refresh_token } = req.body;

  if (!refresh_token) {
    sendError(res, 400, "BAD_REQUEST", "refresh_token is required");
    return;
  }

  try {
    const kcTokens = await refreshKeycloakToken(refresh_token);

    sendSuccess(res, {
      token: kcTokens.access_token,
      refresh_token: kcTokens.refresh_token,
      expires_in: kcTokens.expires_in,
    });
  } catch (err) {
    console.error("[Auth] Refresh failed:", err);
    sendError(res, 401, "UNAUTHORIZED", "Invalid or expired refresh token");
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  const { refresh_token } = req.body;

  // Blacklist current access token if present
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const jti = extractJti(token);
    const exp = extractExp(token);
    if (jti && exp) {
      const ttl = exp - Math.floor(Date.now() / 1000);
      await blacklistToken(jti, ttl);
    }
  }

  // Revoke tokens at Keycloak
  if (refresh_token) {
    await logoutKeycloak(refresh_token);
  }

  if (req.user) {
    await writeAuditLog({
      userId: req.user.userId,
      email: req.user.email,
      action: "LOGOUT",
      resource: "auth",
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  }

  sendSuccess(res, { success: true });
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    sendError(res, 401, "UNAUTHORIZED", "Not authenticated");
    return;
  }

  try {
    const kcUser = await getKeycloakUser(req.user.userId);

    // Try to link to Employee record by email/KGID
    const employee = await prisma.employee.findFirst({
      where: { kgid: req.user.email },
      include: {
        rank: true,
        designation: true,
        unit: { include: { unitType: true, district: true } },
        district: true,
      },
    });

    sendSuccess(res, {
      user: {
        id: kcUser.id,
        name: [kcUser.firstName, kcUser.lastName].filter(Boolean).join(" "),
        email: kcUser.email,
        roles: kcUser.realmRoles ?? [],
      },
      employee: employee
        ? {
            id: employee.employeeId,
            name: employee.firstName,
            kgid: employee.kgid,
            rank: employee.rank.rankName,
            designation: employee.designation.designationName,
            unit: employee.unit.unitName,
            district: employee.district.districtName,
          }
        : null,
      jurisdiction: employee
        ? {
            unit: employee.unit.unitName,
            unit_type: employee.unit.unitType.unitTypeName,
            district: employee.district.districtName,
          }
        : null,
    });
  } catch (err) {
    console.error("[Auth] Failed to fetch user profile:", err);
    sendSuccess(res, {
      user: {
        id: req.user.userId,
        email: req.user.email,
        roles: [req.user.role],
      },
      employee: null,
      jurisdiction: null,
    });
  }
}
