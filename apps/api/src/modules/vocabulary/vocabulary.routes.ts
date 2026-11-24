import type {
  VocabularyLessonData,
  VocabularyQueryInput,
} from "@samido/shared";
import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import { vocabularyQuerySchema } from "@samido/shared";

import { AppError } from "../../lib/app-error";
import { optionalAuth } from "../../middleware/optional-auth";
import { validate } from "../../middleware/validate";
import {
  findVocabularyByChapter,
  isVocabLessonInSrsDeck,
} from "./vocabulary.repo";

export async function getVocabularyHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as VocabularyQueryInput;
    const chapter = Number(query.lesson);
    const result = await findVocabularyByChapter(chapter);
    if (!result) {
      throw AppError.notFound("Daftar kosakata untuk bab tersebut tidak ditemukan.");
    }

    const inSrsDeck = req.user?.id
      ? await isVocabLessonInSrsDeck(req.user.id, result.lessonId)
      : false;

    const data: VocabularyLessonData = {
      lesson: chapter,
      inSrsDeck,
      items: result.items,
    };

    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export const vocabularyRouter = Router();
vocabularyRouter.use(optionalAuth);
vocabularyRouter.get(
  "/",
  validate({ query: vocabularyQuerySchema }),
  getVocabularyHandler
);
