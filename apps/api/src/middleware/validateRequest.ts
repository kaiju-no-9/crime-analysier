import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod/v4";

export function validateRequest(schema: {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (schema.body) {
      req.body = schema.body.parse(req.body);
    }
    if (schema.query) {
      const parsed = schema.query.parse(req.query);
      Object.assign(req.query, parsed);
    }
    if (schema.params) {
      req.params = schema.params.parse(req.params) as typeof req.params;
    }
    next();
  };
}
