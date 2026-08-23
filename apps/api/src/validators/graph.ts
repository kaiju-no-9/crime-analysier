import { z } from "zod/v4";

export const graphQuerySchema = {
  body: z.object({
    query: z.string().optional(),
    cypher: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
    parameters: z.record(z.string(), z.unknown()).optional(),
  }),
};

export const centralityQuery = z.object({
  type: z.enum(["betweenness", "degree"]).default("betweenness"),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const shortestPathQuery = z.object({
  from: z.coerce.number().int(),
  to: z.coerce.number().int(),
});
