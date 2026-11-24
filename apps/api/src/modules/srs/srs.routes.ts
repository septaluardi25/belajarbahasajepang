import {
  type AddSrsDeckInput,
  type AddSrsDeckResponseData,
  type SrsDueResponseData,
  type SubmitSrsReviewInput,
  type SubmitSrsReviewResponseData,
  addSrsDeckSchema,
  submitSrsReviewSchema,
} from "@samido/shared";
import type { NextFunction, Request, Response } from "express";
import { Router } from "express";

import { AppError } from "../../lib/app-error";
import { calculateSm2 } from "../../lib/sm2";
import { requireAuth } from "../../middleware/require-auth";
import { validate } from "../../middleware/validate";
import {
  addSrsDeckCards,
  countNewCardsReviewedTodayWib,
  findDueReviewCards,
  findNewCardsUpToLimit,
  findSrsCardByIdAndUser,
  getUserDailyNewCardLimit,
  hydrateSrsCards,
  updateSrsCardSchedule,
} from "./srs.repo";

export async function addSrsDeckHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const body = req.body as AddSrsDeckInput;
    const addedCount = await addSrsDeckCards({
      userId,
      source: body.source,
      ref: body.ref,
    });
    const data: AddSrsDeckResponseData = { addedCount };
    res.status(201).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getSrsDueHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;

    const [dailyLimit, newReviewedToday, dueReviews] = await Promise.all([
      getUserDailyNewCardLimit(userId),
      countNewCardsReviewedTodayWib(userId),
      findDueReviewCards(userId),
    ]);

    const remainingNewQuota = Math.max(0, dailyLimit - newReviewedToday);
    const newCards = await findNewCardsUpToLimit(userId, remainingNewQuota);

    const cards = await hydrateSrsCards([...dueReviews, ...newCards]);

    const data: SrsDueResponseData = {
      dueReviewCount: dueReviews.length,
      newAvailableToday: newCards.length,
      cards,
    };

    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function submitSrsReviewHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const body = req.body as SubmitSrsReviewInput;

    const card = await findSrsCardByIdAndUser(body.cardId, userId);
    if (!card) {
      throw AppError.notFound("Kartu hafalan SRS tidak ditemukan.");
    }

    const nextSchedule = calculateSm2({
      repetitions: Number(card.repetitions),
      intervalDays: Number(card.interval_days),
      easeFactor: Number(card.ease_factor),
      grade: body.grade,
    });

    await updateSrsCardSchedule({
      cardId: Number(card.id),
      easeFactor: nextSchedule.easeFactor,
      intervalDays: nextSchedule.intervalDays,
      repetitions: nextSchedule.repetitions,
      dueAt: nextSchedule.dueAt,
    });

    const data: SubmitSrsReviewResponseData = {
      cardId: Number(card.id),
      intervalDays: nextSchedule.intervalDays,
      easeFactor: nextSchedule.easeFactor,
      repetitions: nextSchedule.repetitions,
      dueAt: nextSchedule.dueAt.toISOString(),
    };

    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export const srsRouter = Router();

srsRouter.use(requireAuth);
srsRouter.post("/decks", validate({ body: addSrsDeckSchema }), addSrsDeckHandler);
srsRouter.get("/due", getSrsDueHandler);
srsRouter.post(
  "/reviews",
  validate({ body: submitSrsReviewSchema }),
  submitSrsReviewHandler
);
