import { z } from "zod/v4";

export const idParam = z.object({
  id: z.coerce.number().int(),
});

export const accusedTransactionsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
