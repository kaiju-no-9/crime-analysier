import { z } from "zod/v4";

export const chatQuerySchema = {
  body: z.object({
    message: z.string().min(1),
    session_id: z.string().optional(),
    language: z.enum(["en", "kn"]).default("en"),
  }),
};

export const chatSessionsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const chatSessionIdParam = z.object({
  id: z.string().min(1),
});
