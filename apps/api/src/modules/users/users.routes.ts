import { Router } from "express";
import { updateSettingsSchema } from "@samido/shared";
import { requireAuth } from "../../middleware/require-auth";
import { validate } from "../../middleware/validate";
import { handleUpdateMySettings } from "./users.controller";

export const usersRouter = Router();

usersRouter.patch(
  "/me/settings",
  requireAuth,
  validate({ body: updateSettingsSchema }),
  handleUpdateMySettings,
);
