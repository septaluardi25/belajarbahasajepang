import {
  createQuizSchema,
  quizHistoryQuerySchema,
  quizSessionIdParamsSchema,
  submitQuizAnswerSchema,
} from "@samido/shared";
import { Router } from "express";

import { requireAuth } from "../../middleware/require-auth";
import { validate } from "../../middleware/validate";
import {
  createQuizHandler,
  finishQuizHandler,
  getQuizDetailHandler,
  getQuizHistoryHandler,
  submitQuizAnswerHandler,
} from "./quizzes.controller";

export const quizzesRouter = Router();

quizzesRouter.use(requireAuth);

quizzesRouter.get(
  "/",
  validate({ query: quizHistoryQuerySchema }),
  getQuizHistoryHandler
);

quizzesRouter.post(
  "/",
  validate({ body: createQuizSchema }),
  createQuizHandler
);

quizzesRouter.get(
  "/:id",
  validate({ params: quizSessionIdParamsSchema }),
  getQuizDetailHandler
);

quizzesRouter.post(
  "/:id/answers",
  validate({
    params: quizSessionIdParamsSchema,
    body: submitQuizAnswerSchema,
  }),
  submitQuizAnswerHandler
);

quizzesRouter.post(
  "/:id/finish",
  validate({ params: quizSessionIdParamsSchema }),
  finishQuizHandler
);
