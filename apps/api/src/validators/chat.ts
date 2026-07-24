import { z } from "zod/v4";

export const chatQuerySchema = {
  body: z.object({
    message: z.string().min(1).optional(),
    question: z.string().min(1).optional(),
    query: z.string().min(1).optional(),
    session_id: z.string().optional(),
    sessionId: z.string().optional(),
    language: z.enum(["en", "kn"]).optional(),
    lang: z.enum(["en", "kn"]).optional(),
  }).refine((data) => !!(data.message || data.question || data.query), {
    message: "Must provide message, question, or query",
  }),
};

export const chatSessionsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const chatSessionIdParam = z.object({
  id: z.string().min(1),
});
