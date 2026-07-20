import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod/v4";
import { sendError } from "../lib/response.js";

// Wraps async route handlers so rejected promises forward to Express error handler
export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  console.error(`[Error] ${err.message}`, err.stack);

  if (err instanceof ZodError) {
    const messages = err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    sendError(res, 422, "VALIDATION_ERROR", messages);
    return;
  }

  sendError(res, 500, "INTERNAL_ERROR", "Internal server error");
}
