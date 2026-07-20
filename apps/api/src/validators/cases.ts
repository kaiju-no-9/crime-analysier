import { z } from "zod/v4";

const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const listCasesQuery = paginationQuery.extend({
  police_station_id: z.coerce.number().int().optional(),
  case_status_id: z.coerce.number().int().optional(),
  crime_major_head_id: z.coerce.number().int().optional(),
  case_category_id: z.coerce.number().int().optional(),
  gravity_offence_id: z.coerce.number().int().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const caseIdParam = z.object({
  case_id: z.coerce.number().int(),
});

export const similarCasesQuery = z.object({
  top_k: z.coerce.number().int().min(1).max(50).default(5),
});
