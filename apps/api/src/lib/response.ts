import type { Response } from "express";

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
  meta?: { page?: number; total?: number; audit_id: string };
}

export function sendSuccess<T>(res: Response, data: T, meta?: Partial<ApiResponse["meta"]>, status = 200): void {
  const body: ApiResponse<T> = {
    success: true,
    data,
    meta: {
      audit_id: crypto.randomUUID(),
      ...meta,
    },
  };
  res.status(status).json(body);
}

export function sendError(res: Response, statusCode: number, code: string, message: string): void {
  const body: ApiResponse = {
    success: false,
    error: { code, message },
    meta: { audit_id: crypto.randomUUID() },
  };
  res.status(statusCode).json(body);
}
