import {
  type KanjiCharParams,
  type KanjiListQueryInput,
  kanjiCharParamsSchema,
  kanjiListQuerySchema,
} from "@samido/shared";
import type { NextFunction, Request, Response } from "express";
import { Router } from "express";

import { AppError } from "../../lib/app-error";
import { validate } from "../../middleware/validate";
import { findKanjiDetailByChar, findKanjiList } from "./kanji.repo";

export async function listKanjiHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as KanjiListQueryInput;
    const items = await findKanjiList(query.group);
    res.status(200).json({ data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function getKanjiDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { char } = req.params as unknown as KanjiCharParams;
    const decoded = decodeURIComponent(char);
    const data = await findKanjiDetailByChar(decoded);
    if (!data) {
      throw AppError.notFound("Karakter kanji tidak ditemukan.");
    }
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export const kanjiRouter = Router();

kanjiRouter.get(
  "/",
  validate({ query: kanjiListQuerySchema }),
  listKanjiHandler
);

kanjiRouter.get(
  "/:char",
  validate({ params: kanjiCharParamsSchema }),
  getKanjiDetailHandler
);
