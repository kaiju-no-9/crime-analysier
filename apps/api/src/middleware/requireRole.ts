import type { Request, Response, NextFunction } from "express";
import { sendError } from "../lib/response.js";
import type { AuthUser } from "./authenticate.js";

const ROLE_HIERARCHY: Record<AuthUser["role"], number> = {
  officer: 0,
  analyst: 1,
  supervisor: 2,
  admin: 3,
};

export function requireRole(...roles: AuthUser["role"][]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    const hasRole = roles.some(
      (required) => ROLE_HIERARCHY[req.user!.role] >= ROLE_HIERARCHY[required],
    );

    if (!hasRole) {
      sendError(res, 403, "FORBIDDEN", "Insufficient permissions for this endpoint");
      return;
    }

    next();
  };
}
