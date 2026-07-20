import { Router } from "express";
import {
  chatQuery,
  chatVoice,
  listSessions,
  getSession,
  exportSession,
  deleteSession,
} from "../controllers/chat.js";
import { authenticate } from "../middleware/authenticate.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { chatQuerySchema, chatSessionsQuery, chatSessionIdParam } from "../validators/chat.js";

const router = Router();

router.use(authenticate);

router.post("/query", validateRequest(chatQuerySchema), asyncHandler(chatQuery));
router.post("/voice", asyncHandler(chatVoice));
router.get("/sessions", validateRequest({ query: chatSessionsQuery }), asyncHandler(listSessions));
router.get("/sessions/:id/export", validateRequest({ params: chatSessionIdParam }), asyncHandler(exportSession));
router.get("/sessions/:id", validateRequest({ params: chatSessionIdParam }), asyncHandler(getSession));
router.delete("/sessions/:id", validateRequest({ params: chatSessionIdParam }), asyncHandler(deleteSession));

export default router;
