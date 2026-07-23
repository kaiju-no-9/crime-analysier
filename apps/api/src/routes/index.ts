import { Router } from "express";
import authRoutes from "./auth.js";
import caseRoutes from "./cases.js";
import chatRoutes from "./chat.js";
import entityRoutes from "./entities.js";
import lookupRoutes from "./lookups.js";
import analyticsRoutes from "./analytics.js";
import graphRoutes from "./graph.js";
import adminRoutes from "./admin.js";
import etlRoutes from "./etl.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/cases", caseRoutes);
router.use("/chat", chatRoutes);
router.use("/", entityRoutes);
router.use("/lookups", lookupRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/graph", graphRoutes);
router.use("/admin", adminRoutes);
router.use("/etl", etlRoutes);

export default router;

