import type { NextFunction, Request, Response } from "express";
import type { UpdateProgressInput } from "@samido/shared";
import { AppError } from "../../lib/app-error";
import {
  getUserProgressSummary,
  updateUserProgress,
} from "./progress.service";

export async function handleUpdateProgress(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw AppError.unauthorized();
    }
    const input = req.body as UpdateProgressInput;
    const data = await updateUserProgress(req.user.id, input);
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function handleGetProgressSummary(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw AppError.unauthorized();
    }
    const data = await getUserProgressSummary(req.user.id);
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}
