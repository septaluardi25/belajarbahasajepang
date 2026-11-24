import type {
  CreateQuizInput,
  QuizHistoryQueryInput,
  QuizSessionIdParams,
  SubmitQuizAnswerInput,
} from "@samido/shared";
import type { NextFunction, Request, Response } from "express";

import {
  createQuizSessionService,
  finishQuizSessionService,
  getQuizHistoryService,
  getQuizSessionDetailService,
  submitQuizAnswerService,
} from "./quizzes.service";

export async function createQuizHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const body = req.body as CreateQuizInput;
    const data = await createQuizSessionService(userId, body);
    res.status(201).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function submitQuizAnswerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params as unknown as QuizSessionIdParams;
    const body = req.body as SubmitQuizAnswerInput;
    const data = await submitQuizAnswerService(userId, Number(id), body);
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function finishQuizHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params as unknown as QuizSessionIdParams;
    const data = await finishQuizSessionService(userId, Number(id));
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getQuizDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params as unknown as QuizSessionIdParams;
    const data = await getQuizSessionDetailService(userId, Number(id));
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getQuizHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = req.query as unknown as QuizHistoryQueryInput;
    const data = await getQuizHistoryService(userId, query);
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}
