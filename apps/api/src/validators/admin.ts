import { z } from "zod/v4";

export const auditLogQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  user_id: z.string().optional(),
  action: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const listUsersQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  role: z.enum(["officer", "analyst", "supervisor", "admin"]).optional(),
});

export const updateUserRoleSchema = {
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    role: z.enum(["officer", "analyst", "supervisor", "admin"]),
  }),
};
