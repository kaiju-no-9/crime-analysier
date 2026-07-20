import { z } from "zod/v4";

export const loginSchema = {
  body: z.object({
    email: z.email(),
    password: z.string().min(1),
  }),
};
