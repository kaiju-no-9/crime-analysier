import { Router } from "express";
import { login, refresh, logout, me } from "../controllers/auth.js";
import { authenticate } from "../middleware/authenticate.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { loginSchema } from "../validators/auth.js";

const router = Router();

router.post("/login", validateRequest(loginSchema), asyncHandler(login));
router.post("/refresh", authenticate, asyncHandler(refresh));
router.post("/logout", authenticate, asyncHandler(logout));
router.get("/me", authenticate, asyncHandler(me));

export default router;
