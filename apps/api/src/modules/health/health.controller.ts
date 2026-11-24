import type { Request, Response } from "express";
import { healthResponseSchema, type HealthResponse } from "@samido/shared";
import { checkDatabaseHealth } from "../../db/pool";

export async function getHealth(_req: Request, res: Response): Promise<void> {
  const dbHealthy = await checkDatabaseHealth();

  const payload: HealthResponse = healthResponseSchema.parse({
    data: {
      ok: dbHealthy,
      db: dbHealthy,
    },
  });

  res.status(dbHealthy ? 200 : 503).json(payload);
}
