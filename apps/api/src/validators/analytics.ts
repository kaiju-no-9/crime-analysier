import { z } from "zod/v4";

export const hotspotsQuery = z.object({
  district_id: z.coerce.number().int().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  crime_major_head_id: z.coerce.number().int().optional(),
});

export const trendsQuery = z.object({
  district_id: z.coerce.number().int().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  granularity: z.enum(["day", "week", "month", "year"]).default("month"),
});

export const patternsQuery = z.object({
  district_id: z.coerce.number().int().optional(),
  min_cluster_size: z.coerce.number().int().min(2).default(3),
});

export const demographicsQuery = z.object({
  district_id: z.coerce.number().int().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const forecastQuery = z.object({
  district_id: z.coerce.number().int().optional(),
  horizon_months: z.coerce.number().int().min(1).max(24).default(6),
});

export const customAnalyticsSchema = {
  body: z.object({
    query: z.string().min(1),
    parameters: z.record(z.string(), z.unknown()).optional(),
  }),
};
