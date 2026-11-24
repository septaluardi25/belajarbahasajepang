import {
  grammarChapterParamsSchema,
  grammarLessonsQuerySchema,
} from "@samido/shared";
import { Router } from "express";

import { optionalAuth } from "../../middleware/optional-auth";
import { validate } from "../../middleware/validate";
import {
  getGrammarLessonDetailHandler,
  listGrammarLessonsHandler,
} from "./grammar.controller";

export const grammarRouter = Router();

grammarRouter.use(optionalAuth);

grammarRouter.get(
  "/lessons",
  validate({ query: grammarLessonsQuerySchema }),
  listGrammarLessonsHandler
);

grammarRouter.get(
  "/lessons/:chapter",
  validate({ params: grammarChapterParamsSchema }),
  getGrammarLessonDetailHandler
);
