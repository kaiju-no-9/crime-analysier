import { Router } from "express";
import {
  getCrimeHeads,
  getCrimeSubHeads,
  getCaseCategories,
  getGravityOffences,
  getCaseStatuses,
  getActs,
  getSections,
  getRanks,
  getDesignations,
  getDistricts,
  getStates,
  getUnitTypes,
} from "../controllers/lookups.js";
import { authenticate } from "../middleware/authenticate.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { sectionsQuery, crimeSubHeadsQuery } from "../validators/lookups.js";

const router = Router();

router.use(authenticate);

router.get("/crime-heads", asyncHandler(getCrimeHeads));
router.get("/crime-sub-heads", validateRequest({ query: crimeSubHeadsQuery }), asyncHandler(getCrimeSubHeads));
router.get("/case-categories", asyncHandler(getCaseCategories));
router.get("/gravity-offences", asyncHandler(getGravityOffences));
router.get("/case-statuses", asyncHandler(getCaseStatuses));
router.get("/acts", asyncHandler(getActs));
router.get("/sections", validateRequest({ query: sectionsQuery }), asyncHandler(getSections));
router.get("/ranks", asyncHandler(getRanks));
router.get("/designations", asyncHandler(getDesignations));
router.get("/districts", asyncHandler(getDistricts));
router.get("/states", asyncHandler(getStates));
router.get("/unit-types", asyncHandler(getUnitTypes));

export default router;
