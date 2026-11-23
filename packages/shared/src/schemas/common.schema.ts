import { z } from "zod";

export const healthResponseSchema = z.object({
  data: z.object({
    ok: z.boolean(),
    db: z.boolean().optional(),
  }),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
