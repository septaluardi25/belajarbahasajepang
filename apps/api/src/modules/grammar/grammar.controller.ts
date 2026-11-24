import type {
  GrammarChapterParams,
  GrammarLessonsQueryInput,
} from "@samido/shared";
import type { NextFunction, Request, Response } from "express";

import {
  getGrammarLessonDetailService,
  listGrammarLessonsService,
} from "./grammar.service";

export async function listGrammarLessonsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as GrammarLessonsQueryInput;
    const data = await listGrammarLessonsService({
      userId: req.user?.id,
      topic: query.topic,
    });
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getGrammarLessonDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { chapter } = req.params as unknown as GrammarChapterParams;
    const data = await getGrammarLessonDetailService({
      chapter: Number(chapter),
      userId: req.user?.id,
    });
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}
