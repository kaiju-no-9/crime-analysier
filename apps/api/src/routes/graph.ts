import { Router } from "express";
import {
  graphQuery,
  getCommunities,
  getCentrality,
  getShortestPath,
  getAccusedNetwork,
} from "../controllers/graph.js";
import { authenticate } from "../middleware/authenticate.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { graphQuerySchema, centralityQuery, shortestPathQuery } from "../validators/graph.js";

const router = Router();

router.use(authenticate);
router.use(requireRole("analyst"));

router.post("/query", validateRequest(graphQuerySchema), asyncHandler(graphQuery));
router.get("/communities", asyncHandler(getCommunities));
router.get("/centrality", validateRequest({ query: centralityQuery }), asyncHandler(getCentrality));
router.get("/shortest-path", validateRequest({ query: shortestPathQuery }), asyncHandler(getShortestPath));
router.get("/accused-network", asyncHandler(getAccusedNetwork));

export default router;
