import { Router } from "express";
import {
  getAuditLog,
  listUsers,
  updateUserRole,
  systemHealth,
} from "../controllers/admin.js";
import { authenticate } from "../middleware/authenticate.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { auditLogQuery, listUsersQuery, updateUserRoleSchema } from "../validators/admin.js";

const router = Router();

router.use(authenticate);
router.use(requireRole("supervisor"));

router.get("/audit-log", validateRequest({ query: auditLogQuery }), asyncHandler(getAuditLog));
router.get("/users", validateRequest({ query: listUsersQuery }), asyncHandler(listUsers));
router.put("/users/:id/role", validateRequest(updateUserRoleSchema), asyncHandler(updateUserRole));
router.get("/system/health", asyncHandler(systemHealth));

export default router;
