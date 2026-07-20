import { Router } from "express";
import {
  listCases,
  getCase,
  getCaseAccused,
  getCaseVictims,
  getCaseComplainants,
  getCaseArrests,
  getCaseActsSections,
  getCaseChargesheet,
  getCaseTimeline,
  getCaseSimilar,
  getCaseNetwork,
} from "../controllers/cases.js";
import { authenticate } from "../middleware/authenticate.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { listCasesQuery, caseIdParam, similarCasesQuery } from "../validators/cases.js";

const router = Router();

router.use(authenticate);

router.get("/", validateRequest({ query: listCasesQuery }), asyncHandler(listCases));
router.get("/:case_id", validateRequest({ params: caseIdParam }), asyncHandler(getCase));
router.get("/:case_id/accused", validateRequest({ params: caseIdParam }), asyncHandler(getCaseAccused));
router.get("/:case_id/victims", validateRequest({ params: caseIdParam }), asyncHandler(getCaseVictims));
router.get("/:case_id/complainants", validateRequest({ params: caseIdParam }), asyncHandler(getCaseComplainants));
router.get("/:case_id/arrests", validateRequest({ params: caseIdParam }), asyncHandler(getCaseArrests));
router.get("/:case_id/acts-sections", validateRequest({ params: caseIdParam }), asyncHandler(getCaseActsSections));
router.get("/:case_id/chargesheet", validateRequest({ params: caseIdParam }), asyncHandler(getCaseChargesheet));
router.get("/:case_id/timeline", validateRequest({ params: caseIdParam }), asyncHandler(getCaseTimeline));
router.get("/:case_id/similar", validateRequest({ params: caseIdParam, query: similarCasesQuery }), asyncHandler(getCaseSimilar));
router.get("/:case_id/network", validateRequest({ params: caseIdParam }), asyncHandler(getCaseNetwork));

export default router;
