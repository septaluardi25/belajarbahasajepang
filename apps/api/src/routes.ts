import { Router } from "express";
import { healthRouter } from "./modules/health/health.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { usersRouter } from "./modules/users/users.routes";
import { kanaRouter } from "./modules/kana/kana.routes";
import { progressRouter } from "./modules/progress/progress.routes";
import { quizzesRouter } from "./modules/quizzes/quizzes.routes";
import { grammarRouter } from "./modules/grammar/grammar.routes";
import { vocabularyRouter } from "./modules/vocabulary/vocabulary.routes";
import { kanjiRouter } from "./modules/kanji/kanji.routes";
import { srsRouter } from "./modules/srs/srs.routes";

export const apiV1Router = Router();

apiV1Router.use("/health", healthRouter);
apiV1Router.use("/auth", authRouter);
apiV1Router.use("/users", usersRouter);
apiV1Router.use("/kana", kanaRouter);
apiV1Router.use("/progress", progressRouter);
apiV1Router.use("/quizzes", quizzesRouter);
apiV1Router.use("/grammar", grammarRouter);
apiV1Router.use("/vocabulary", vocabularyRouter);
apiV1Router.use("/kanji", kanjiRouter);
apiV1Router.use("/srs", srsRouter);
