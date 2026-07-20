import type { Request, Response, NextFunction } from "express";
import { sendError } from "../lib/response.js";
import { introspectToken, getUserRole } from "../services/keycloak.js";
import { isTokenBlacklisted } from "../services/redis.js";

export interface AuthUser {
  userId: string;
  email: string;
  role: "officer" | "analyst" | "supervisor" | "admin";
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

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

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    sendError(res, 401, "UNAUTHORIZED", "Missing or invalid authorization header");
    return;
  }

  const token = authHeader.slice(7);

  // Check token blacklist (Redis) first — fast rejection
  const jti = extractJti(token);
  if (jti) {
    isTokenBlacklisted(jti)
      .then((blacklisted) => {
        if (blacklisted) {
          sendError(res, 401, "UNAUTHORIZED", "Token has been revoked");
          return;
        }
        introspectAndProceed(token, req, res, next);
      })
      .catch(() => {
        introspectAndProceed(token, req, res, next);
      });
  } else {
    introspectAndProceed(token, req, res, next);
  }
}

async function introspectAndProceed(
  token: string,
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const introspection = await introspectToken(token);

    if (!introspection.active) {
      sendError(res, 401, "UNAUTHORIZED", "Invalid or expired token");
      return;
    }

    req.user = {
      userId: introspection.sub,
      email: introspection.email ?? introspection.preferred_username ?? "",
      role: getUserRole(introspection),
    };

    next();
  } catch (err) {
    console.error("[Auth] Introspection error:", err);
    sendError(res, 401, "UNAUTHORIZED", "Authentication service unavailable");
  }
}
