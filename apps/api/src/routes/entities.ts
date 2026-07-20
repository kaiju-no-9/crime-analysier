import { Router } from "express";
import {
  getAccused,
  getVictim,
  getComplainant,
  getEmployee,
  getUnit,
  getUnitCases,
  getAccusedCases,
  getAccusedNetwork,
  getAccusedTransactions,
} from "../controllers/entities.js";
import { authenticate } from "../middleware/authenticate.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { idParam, accusedTransactionsQuery } from "../validators/entities.js";

const router = Router();

router.use(authenticate);

router.get("/accused/:id", validateRequest({ params: idParam }), asyncHandler(getAccused));
router.get("/victims/:id", validateRequest({ params: idParam }), asyncHandler(getVictim));
router.get("/complainants/:id", validateRequest({ params: idParam }), asyncHandler(getComplainant));
router.get("/employees/:id", validateRequest({ params: idParam }), asyncHandler(getEmployee));
router.get("/units/:id", validateRequest({ params: idParam }), asyncHandler(getUnit));
router.get("/units/:id/cases", validateRequest({ params: idParam }), asyncHandler(getUnitCases));
router.get("/accused/:id/cases", validateRequest({ params: idParam }), asyncHandler(getAccusedCases));
router.get("/accused/:id/network", validateRequest({ params: idParam }), asyncHandler(getAccusedNetwork));
router.get("/accused/:id/transactions", validateRequest({ params: idParam, query: accusedTransactionsQuery }), requireRole("analyst"), asyncHandler(getAccusedTransactions));

export default router;
