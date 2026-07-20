import { Router } from "express";
import {
  getHotspots,
  getTrends,
  getPatterns,
  getDemographics,
  getForecast,
  customAnalytics,
} from "../controllers/analytics.js";
import { authenticate } from "../middleware/authenticate.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  hotspotsQuery,
  trendsQuery,
  patternsQuery,
  demographicsQuery,
  forecastQuery,
  customAnalyticsSchema,
} from "../validators/analytics.js";

const router = Router();

router.use(authenticate);

router.get("/hotspots", validateRequest({ query: hotspotsQuery }), asyncHandler(getHotspots));
router.get("/trends", validateRequest({ query: trendsQuery }), asyncHandler(getTrends));
router.get("/patterns", requireRole("analyst"), validateRequest({ query: patternsQuery }), asyncHandler(getPatterns));
router.get("/demographics", requireRole("analyst"), validateRequest({ query: demographicsQuery }), asyncHandler(getDemographics));
router.get("/forecast", requireRole("analyst"), validateRequest({ query: forecastQuery }), asyncHandler(getForecast));
router.post("/custom", requireRole("analyst"), validateRequest(customAnalyticsSchema), asyncHandler(customAnalytics));

export default router;
