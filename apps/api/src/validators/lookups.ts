import { z } from "zod/v4";

export const sectionsQuery = z.object({
  act_code: z.string().optional(),
});

export const crimeSubHeadsQuery = z.object({
  crime_head_id: z.coerce.number().int().optional(),
});
