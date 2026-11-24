import type {
  CreateQuizInput,
  CreateQuizResponseData,
  GrammarQuestionPromptData,
  GrammarQuizConfigInput,
  KanaQuizConfigInput,
  QuizHistoryQueryInput,
  QuizHistoryResponseData,
  QuizQuestionClientDto,
  QuizSessionResultData,
  QuizTopicBreakdownDto,
  QuizWrongItemDto,
  StoredQuizQuestion,
  SubmitQuizAnswerInput,
  SubmitQuizAnswerResponseData,
} from "@samido/shared";

import { withTransaction } from "../../db/tx";
import { AppError } from "../../lib/app-error";
import {
  isRomajiAnswerCorrect,
  normalizeToCanonicalHiragana,
} from "../../lib/romaji-normalize";
import {
  type GrammarQuestionRow,
  type KanaWordRow,
  type QuizSessionRow,
  createQuizSession,
  findFinishedQuizHistory,
  findGrammarQuestionsByChapters,
  findGrammarQuestionsByTopic,
  findKanaWordsByScriptAndLevel,
  findQuizAnswer,
  findQuizAnswersBySession,
  findQuizSessionByIdAndUser,
  insertQuizAnswerAndIncrementScore,
  markQuizSessionFinished,
} from "./quizzes.repo";

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = temp;
  }
  return copy;
}

function parseJsonColumn<T>(raw: unknown, fallback: T): T {
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  if (raw !== null && typeof raw === "object") {
    return raw as T;
  }
  return fallback;
}

function toIsoString(val: Date | string | null): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? String(val) : d.toISOString();
}

const FURIGANA_REGEX = /\{([^|{}]+)\|([^|{}]+)\}/g;

function stripFuriganaToKana(input: string): string {
  return input.replace(FURIGANA_REGEX, "$2");
}

function stripFuriganaToBase(input: string): string {
  return input.replace(FURIGANA_REGEX, "$1");
}

function normalizeGrammarString(input: string): string {
  return input.trim().replace(/\s+/g, " ");
}

function normalizeGrammarCompact(input: string): string {
  return input.trim().replace(/\s+/g, "").replace(/[。．.、,]/g, "");
}

export function stripQuizQuestionSecrets(
  q: StoredQuizQuestion
): QuizQuestionClientDto {
  return {
    index: q.index,
    questionType: q.questionType,
    topic: q.topic,
    prompt: q.prompt,
    ...(q.promptData ? { promptData: q.promptData } : {}),
    options: q.options,
    ...(q.lessonChapter !== null ? { lessonChapter: q.lessonChapter } : {}),
  };
}

function buildMcqOptions(
  targetRomaji: string,
  candidatePool: readonly KanaWordRow[]
): string[] {
  const distinctDistractors = Array.from(
    new Set(
      candidatePool
        .map((w) => w.romaji)
        .filter((r) => r.toLowerCase() !== targetRomaji.toLowerCase())
    )
  );
  const pickedDistractors = shuffleArray(distinctDistractors).slice(0, 3);
  return shuffleArray([targetRomaji, ...pickedDistractors]);
}

async function generateKanaQuizQuestions(
  config: KanaQuizConfigInput
): Promise<StoredQuizQuestion[]> {
  let selectedWords: KanaWordRow[];
  let distractorPool: KanaWordRow[];

  if (config.mode === "mixed") {
    const [hiraganaPool, katakanaPool] = await Promise.all([
      findKanaWordsByScriptAndLevel("hiragana", config.level),
      findKanaWordsByScriptAndLevel("katakana", config.level),
    ]);

    const hCount = Math.ceil(config.count / 2);
    const kCount = Math.floor(config.count / 2);

    const hPicked = shuffleArray(hiraganaPool).slice(0, hCount);
    const kPicked = shuffleArray(katakanaPool).slice(0, kCount);

    selectedWords = shuffleArray([...hPicked, ...kPicked]);
    distractorPool = [...hiraganaPool, ...katakanaPool];
  } else {
    const pool = await findKanaWordsByScriptAndLevel(config.mode, config.level);
    selectedWords = shuffleArray(pool).slice(0, config.count);
    distractorPool = pool;
  }

  if (selectedWords.length === 0) {
    throw AppError.notFound("Bank kata kana belum tersedia untuk level ini.");
  }

  return selectedWords.map((word, index) => {
    const questionType =
      config.answerType === "mcq"
        ? "mcq"
        : config.answerType === "typing"
          ? "typing"
          : index % 2 === 0
            ? "mcq"
            : "typing";

    const options =
      questionType === "mcq"
        ? buildMcqOptions(word.romaji, distractorPool)
        : null;

    return {
      index,
      sourceId: Number(word.id),
      questionType,
      topic: "kana",
      prompt: word.word,
      options,
      correctAnswer: word.romaji,
      explanation: `${word.word} (${word.romaji}) = ${word.meaning_id}`,
      lessonChapter: null,
    };
  });
}

function buildGrammarSummaryPrompt(
  type: GrammarQuestionRow["type"],
  promptData: GrammarQuestionPromptData
): string {
  if (type === "particle" && "sentence" in promptData) {
    return promptData.sentence;
  }
  if (type === "mcq" && "question" in promptData) {
    return promptData.question;
  }
  if (type === "conjugation" && "baseWord" in promptData) {
    return `${promptData.baseWord} → ${promptData.targetForm} (${promptData.hint_id})`;
  }
  if (type === "reorder" && "instruction_id" in promptData) {
    return `${promptData.instruction_id} "${promptData.translation_id}"`;
  }
  return "";
}

async function generateGrammarQuizQuestions(
  config: GrammarQuizConfigInput
): Promise<StoredQuizQuestion[]> {
  let pool: GrammarQuestionRow[];

  if (config.scope === "chapters") {
    pool = await findGrammarQuestionsByChapters(config.chapters ?? []);
  } else if (config.topic) {
    pool = await findGrammarQuestionsByTopic(config.topic);
  } else {
    pool = [];
  }

  if (pool.length === 0) {
    throw AppError.notFound(
      "Bank soal tata bahasa belum tersedia untuk cakupan yang dipilih."
    );
  }

  const picked = shuffleArray(pool).slice(0, config.count);

  return picked.map((row, index) => {
    const promptData = parseJsonColumn<GrammarQuestionPromptData>(
      row.prompt_json,
      { question: "" }
    );
    const rawOptions = parseJsonColumn<string[] | null>(row.options_json, null);
    const rawAnswer = parseJsonColumn<string[] | string>(row.answer_json, []);
    const acceptedAnswers = Array.isArray(rawAnswer) ? rawAnswer : [rawAnswer];
    const primaryAnswer = acceptedAnswers[0] ?? "";

    // Shuffle options for particle, mcq, and reorder
    const options =
      Array.isArray(rawOptions) && rawOptions.length > 0
        ? shuffleArray(rawOptions)
        : null;

    return {
      index,
      sourceId: Number(row.id),
      questionType: row.type,
      topic: row.topic,
      prompt: buildGrammarSummaryPrompt(row.type, promptData),
      promptData,
      options,
      correctAnswer: primaryAnswer,
      acceptedAnswers,
      explanation: row.explanation,
      lessonChapter: Number(row.chapter),
    };
  });
}

export function evaluateGrammarQuestionAnswer(
  question: StoredQuizQuestion,
  userAnswer: string
): boolean {
  const acceptedList =
    question.acceptedAnswers && question.acceptedAnswers.length > 0
      ? question.acceptedAnswers
      : [question.correctAnswer];

  const userNorm = normalizeGrammarString(userAnswer);
  const userCompact = normalizeGrammarCompact(userAnswer);

  if (question.questionType === "particle" || question.questionType === "mcq") {
    return acceptedList.some((expected) => {
      const expNorm = normalizeGrammarString(expected);
      const expCompact = normalizeGrammarCompact(expected);
      return (
        userNorm === expNorm ||
        userCompact === expCompact ||
        userCompact === normalizeGrammarCompact(stripFuriganaToBase(expected)) ||
        userCompact === normalizeGrammarCompact(stripFuriganaToKana(expected))
      );
    });
  }

  if (question.questionType === "conjugation") {
    const userCanonical = normalizeToCanonicalHiragana(userAnswer);
    return acceptedList.some((expected) => {
      if (
        userCompact === normalizeGrammarCompact(expected) ||
        userCompact === normalizeGrammarCompact(stripFuriganaToBase(expected)) ||
        userCompact === normalizeGrammarCompact(stripFuriganaToKana(expected))
      ) {
        return true;
      }
      const expKana = stripFuriganaToKana(expected);
      const expCanonical = normalizeToCanonicalHiragana(expKana);
      return Boolean(userCanonical && expCanonical && userCanonical === expCanonical);
    });
  }

  if (question.questionType === "reorder") {
    const userBaseCompact = normalizeGrammarCompact(
      stripFuriganaToBase(userAnswer)
    );
    const userKanaCompact = normalizeGrammarCompact(
      stripFuriganaToKana(userAnswer)
    );
    return acceptedList.some((expected) => {
      const expCompact = normalizeGrammarCompact(expected);
      const expBaseCompact = normalizeGrammarCompact(
        stripFuriganaToBase(expected)
      );
      const expKanaCompact = normalizeGrammarCompact(
        stripFuriganaToKana(expected)
      );
      return (
        userCompact === expCompact ||
        userBaseCompact === expBaseCompact ||
        userKanaCompact === expKanaCompact
      );
    });
  }

  return userNorm.toLowerCase() === question.correctAnswer.trim().toLowerCase();
}

export async function createQuizSessionService(
  userId: number,
  input: CreateQuizInput
): Promise<CreateQuizResponseData> {
  // Handle retryFromSessionId
  if ("retryFromSessionId" in input.config) {
    const prevSessionId = input.config.retryFromSessionId;
    const prevSession = await findQuizSessionByIdAndUser(prevSessionId, userId);

    if (!prevSession) {
      throw AppError.notFound("Sesi tes sebelumnya tidak ditemukan.");
    }

    const prevQuestions = parseJsonColumn<StoredQuizQuestion[]>(
      prevSession.questions_json,
      []
    );
    const prevAnswers = await findQuizAnswersBySession(prevSessionId);
    const correctIndexes = new Set(
      prevAnswers
        .filter((a) => Number(a.is_correct) === 1)
        .map((a) => Number(a.question_index))
    );

    const wrongQuestions = prevQuestions
      .filter((q) => !correctIndexes.has(q.index))
      .map((q, newIdx) => ({
        ...q,
        index: newIdx,
      }));

    if (wrongQuestions.length === 0) {
      throw AppError.validation(
        [
          {
            path: "config.retryFromSessionId",
            message: "Tidak ada soal yang salah pada sesi tersebut.",
          },
        ],
        "Tidak ada soal yang salah untuk diulangi."
      );
    }

    const prevConfig = parseJsonColumn<Record<string, unknown>>(
      prevSession.config_json,
      {}
    );
    const newConfig = {
      ...prevConfig,
      retryFromSessionId: prevSessionId,
    };

    const newSessionId = await createQuizSession({
      userId,
      kind: prevSession.kind,
      config: newConfig,
      questions: wrongQuestions,
    });

    return {
      sessionId: newSessionId,
      kind: prevSession.kind,
      total: wrongQuestions.length,
      questions: wrongQuestions.map(stripQuizQuestionSecrets),
    };
  }

  if (input.kind === "kana") {
    const questions = await generateKanaQuizQuestions(input.config);
    const sessionId = await createQuizSession({
      userId,
      kind: "kana",
      config: input.config,
      questions,
    });

    return {
      sessionId,
      kind: "kana",
      total: questions.length,
      questions: questions.map(stripQuizQuestionSecrets),
    };
  }

  if (input.kind === "grammar") {
    const questions = await generateGrammarQuizQuestions(input.config);
    const sessionId = await createQuizSession({
      userId,
      kind: "grammar",
      config: input.config,
      questions,
    });

    return {
      sessionId,
      kind: "grammar",
      total: questions.length,
      questions: questions.map(stripQuizQuestionSecrets),
    };
  }

  throw AppError.validation(
    [{ path: "kind", message: "Tipe kuis tidak didukung." }],
    "Tipe kuis tidak didukung."
  );
}

export async function submitQuizAnswerService(
  userId: number,
  sessionId: number,
  input: SubmitQuizAnswerInput
): Promise<SubmitQuizAnswerResponseData> {
  const session = await findQuizSessionByIdAndUser(sessionId, userId);
  if (!session) {
    throw AppError.notFound("Sesi tes tidak ditemukan.");
  }

  if (session.finished_at !== null) {
    throw new AppError(
      409,
      "QUIZ_ALREADY_FINISHED",
      "Sesi tes ini sudah selesai."
    );
  }

  const questions = parseJsonColumn<StoredQuizQuestion[]>(
    session.questions_json,
    []
  );
  const question = questions.find((q) => q.index === input.index);

  if (!question) {
    throw AppError.validation(
      [{ path: "index", message: "Indeks soal tidak ditemukan dalam sesi ini." }],
      "Indeks soal tidak valid."
    );
  }

  let isCorrect = false;
  if (session.kind === "kana") {
    if (question.questionType === "mcq") {
      isCorrect =
        input.answer.trim().toLowerCase() ===
          question.correctAnswer.trim().toLowerCase() ||
        isRomajiAnswerCorrect(input.answer, question.prompt);
    } else {
      isCorrect =
        isRomajiAnswerCorrect(input.answer, question.prompt) ||
        isRomajiAnswerCorrect(input.answer, question.correctAnswer);
    }
  } else {
    isCorrect = evaluateGrammarQuestionAnswer(question, input.answer);
  }

  return withTransaction(async (conn) => {
    const existing = await findQuizAnswer(conn, sessionId, input.index);
    if (existing) {
      return {
        index: input.index,
        isCorrect: Number(existing.is_correct) === 1,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        lessonChapter: question.lessonChapter,
      };
    }

    await insertQuizAnswerAndIncrementScore(conn, {
      sessionId,
      questionIndex: input.index,
      userAnswer: input.answer.trim(),
      isCorrect,
    });

    return {
      index: input.index,
      isCorrect,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
      lessonChapter: question.lessonChapter,
    };
  });
}

function buildQuizSessionResult(
  session: QuizSessionRow,
  answers: Awaited<ReturnType<typeof findQuizAnswersBySession>>
): QuizSessionResultData {
  const questions = parseJsonColumn<StoredQuizQuestion[]>(
    session.questions_json,
    []
  );
  const config = parseJsonColumn<Record<string, unknown>>(
    session.config_json,
    {}
  );

  const answerMap = new Map(
    answers.map((a) => [Number(a.question_index), a])
  );

  const topicStats = new Map<string, { total: number; correct: number }>();
  const chapterStats = new Map<number, { total: number; correct: number }>();
  const wrongItems: QuizWrongItemDto[] = [];

  let calculatedCorrect = 0;

  for (const q of questions) {
    const ans = answerMap.get(q.index);
    const isCorrect = ans ? Number(ans.is_correct) === 1 : false;

    if (isCorrect) {
      calculatedCorrect++;
    } else if (ans || session.finished_at !== null) {
      wrongItems.push({
        index: q.index,
        prompt: q.prompt,
        userAnswer: ans ? ans.user_answer : "(tidak dijawab)",
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        lessonChapter: q.lessonChapter,
      });
    }

    const tStat = topicStats.get(q.topic) ?? { total: 0, correct: 0 };
    tStat.total++;
    if (isCorrect) tStat.correct++;
    topicStats.set(q.topic, tStat);

    if (q.lessonChapter !== null) {
      const cStat = chapterStats.get(q.lessonChapter) ?? {
        total: 0,
        correct: 0,
      };
      cStat.total++;
      if (isCorrect) cStat.correct++;
      chapterStats.set(q.lessonChapter, cStat);
    }
  }

  const topicBreakdown: QuizTopicBreakdownDto[] = Array.from(
    topicStats.entries()
  ).map(([topic, stat]) => ({
    topic,
    total: stat.total,
    correct: stat.correct,
    accuracyPercent:
      stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0,
  }));

  const recommendedChapters: number[] = Array.from(chapterStats.entries())
    .filter(([, stat]) => stat.total > 0 && stat.correct / stat.total < 0.6)
    .map(([chapter]) => chapter)
    .sort((a, b) => a - b);

  const total = Number(session.total);
  const correct = calculatedCorrect;
  const scorePercent = total > 0 ? Math.round((correct / total) * 100) : 0;

  return {
    sessionId: Number(session.id),
    kind: session.kind,
    config,
    total,
    correct,
    scorePercent,
    durationSeconds:
      session.duration_seconds !== null
        ? Number(session.duration_seconds)
        : null,
    startedAt: toIsoString(session.started_at) ?? new Date().toISOString(),
    finishedAt: toIsoString(session.finished_at),
    topicBreakdown,
    recommendedChapters,
    wrongItems,
    questions: questions.map(stripQuizQuestionSecrets),
    answeredIndexes: Array.from(answerMap.keys()),
  };
}

export async function finishQuizSessionService(
  userId: number,
  sessionId: number
): Promise<QuizSessionResultData> {
  const existing = await findQuizSessionByIdAndUser(sessionId, userId);
  if (!existing) {
    throw AppError.notFound("Sesi tes tidak ditemukan.");
  }

  await markQuizSessionFinished(sessionId, userId);

  const updated = await findQuizSessionByIdAndUser(sessionId, userId);
  if (!updated) {
    throw AppError.notFound("Sesi tes tidak ditemukan.");
  }
  const answers = await findQuizAnswersBySession(sessionId);
  return buildQuizSessionResult(updated, answers);
}

export async function getQuizSessionDetailService(
  userId: number,
  sessionId: number
): Promise<QuizSessionResultData> {
  const session = await findQuizSessionByIdAndUser(sessionId, userId);
  if (!session) {
    throw AppError.notFound("Sesi tes tidak ditemukan.");
  }
  const answers = await findQuizAnswersBySession(sessionId);
  return buildQuizSessionResult(session, answers);
}

export async function getQuizHistoryService(
  userId: number,
  query: QuizHistoryQueryInput
): Promise<QuizHistoryResponseData> {
  const page = Number(query.page) || 1;
  const pageSize = Number(query.pageSize) || 10;
  const sort = query.sort ?? "date_desc";

  const { rows, totalItems } = await findFinishedQuizHistory({
    userId,
    kind: query.kind,
    page,
    pageSize,
    sort,
  });

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  return {
    items: rows.map((row) => {
      const total = Number(row.total);
      const correct = Number(row.correct);
      return {
        sessionId: Number(row.id),
        kind: row.kind,
        config: parseJsonColumn<Record<string, unknown>>(row.config_json, {}),
        total,
        correct,
        scorePercent: total > 0 ? Math.round((correct / total) * 100) : 0,
        durationSeconds:
          row.duration_seconds !== null ? Number(row.duration_seconds) : null,
        finishedAt:
          toIsoString(row.finished_at) ?? new Date().toISOString(),
      };
    }),
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
    },
  };
}
