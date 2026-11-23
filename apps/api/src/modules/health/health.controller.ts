import type { Request, Response } from "express";
import { healthResponseSchema, type HealthResponse } from "@samido/shared";

export function getHealth(_req: Request, res: Response): void {
  const payload: HealthResponse = healthResponseSchema.parse({
    data: {
      ok: true,
    },
  });

  res.status(200).json(payload);
}
