/**
 * ETL Route
 *
 * POST /api/v1/etl/run — triggers Neo4j graph rebuild + document re-embedding
 * via the Python ML sidecar. Requires supervisor role since this changes
 * what every downstream endpoint (RAG, Cypher, risk-flags) serves.
 */

import { Router } from "express";
import type { Request, Response } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { requireRole } from "../middleware/requireRole.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { sendSuccess, sendError } from "../lib/response.js";
import { writeAuditLog } from "../services/audit.js";
import { sidecarRunETL } from "../services/sidecar.js";

const router = Router();

router.use(authenticate);

router.post(
  "/run",
  requireRole("supervisor"),
  asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const role = req.user?.role ?? "supervisor";

    // Audit before triggering — so even a sidecar failure is recorded
    if (req.user) {
      await writeAuditLog({
        userId: req.user.userId,
        email: req.user.email,
        action: "ETL_RUN",
        resource: "etl",
        details: { triggered_by_role: role },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });
    }

    const result = await sidecarRunETL(role);

    if (result.error ?? result.status === "error") {
      sendError(res, 503, "SIDECAR_ERROR", result.error ?? "ETL run failed on sidecar");
      return;
    }

    sendSuccess(res, {
      status: "ok",
      neo4j: result.neo4j,
      embeddings: result.embeddings,
    });
  }),
);

export default router;
