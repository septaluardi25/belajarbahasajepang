import { Router } from "express";
import { updateProgressSchema } from "@samido/shared";
import { requireAuth } from "../../middleware/require-auth";
import { validate } from "../../middleware/validate";
import {
  handleGetProgressSummary,
  handleUpdateProgress,
} from "./progress.controller";

export const progressRouter = Router();

progressRouter.post(
  "/",
  requireAuth,
  validate({ body: updateProgressSchema }),
  handleUpdateProgress,
);

progressRouter.get("/summary", requireAuth, handleGetProgressSummary);
