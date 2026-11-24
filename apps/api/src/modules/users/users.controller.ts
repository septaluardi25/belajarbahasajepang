import type { NextFunction, Request, Response } from "express";
import type { UpdateSettingsInput } from "@samido/shared";
import { AppError } from "../../lib/app-error";
import { updateCurrentUserSettings } from "./users.service";

export async function handleUpdateMySettings(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw AppError.unauthorized();
    }
    const input = req.body as UpdateSettingsInput;
    const updatedProfile = await updateCurrentUserSettings(req.user.id, input);
    res.status(200).json({
      data: updatedProfile,
    });
  } catch (err) {
    next(err);
  }
}
