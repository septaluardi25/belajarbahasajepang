import type {
  GrammarQuestionPromptData,
  GrammarQuizConfigInput,
  KanaQuizConfigInput,
  QuizKind,
  QuizQuestionClientDto,
  QuizSessionResultData,
  QuizTopicBreakdownDto,
  QuizWrongItemDto,
  StoredQuizQuestion,
  ThematicLessonSeed,
  VocabQuizConfigInput,
} from "@samido/shared";

import {
  isRomajiAnswerCorrect,
  normalizeToCanonicalHiragana,
} from "./romaji-normalize";
import type {
  StaticGrammarQuestionItem,
  StaticKanaWordItem,
  StaticVocabularyItem,
} from "./static-data";

export interface LocalQuizAnswerRecord {
  questionIndex: number;
  userAnswer: string;
  isCorrect: boolean;
  answeredAt: string;
}

export interface LocalQuizSession {
  sessionId: number;
  kind: QuizKind;
  config: Record<string, unknown>;
  total: number;
  correct: number;
  startedAt: string;
  finishedAt: string | null;
  durationSeconds: number | null;
  questions: StoredQuizQuestion[];
  answers: Record<number, LocalQuizAnswerRecord>;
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

export function shuffleArray<T>(
  items: readonly T[],
  rng: () => number = Math.random,
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = temp;
  }
  return copy;
}

export function stripQuizQuestionSecrets(
  q: StoredQuizQuestion,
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
  candidatePool: readonly StaticKanaWordItem[],
  rng: () => number,
): string[] {
  const distinctDistractors = Array.from(
    new Set(
      candidatePool
        .map((w) => w.romaji)
        .filter((r) => r.toLowerCase() !== targetRomaji.toLowerCase()),
    ),
  );
  const pickedDistractors = shuffleArray(distinctDistractors, rng).slice(0, 3);
  return shuffleArray([targetRomaji, ...pickedDistractors], rng);
}

export function generateKanaQuizQuestions(
  words: readonly StaticKanaWordItem[],
  config: KanaQuizConfigInput,
  rng: () => number = Math.random,
): StoredQuizQuestion[] {
  let selectedWords: StaticKanaWordItem[];
  let distractorPool: StaticKanaWordItem[];

  if (config.mode === "mixed") {
    const hiraganaPool = words.filter(
      (w) => w.script === "hiragana" && w.level <= config.level,
    );
    const katakanaPool = words.filter(
      (w) => w.script === "katakana" && w.level <= config.level,
    );

    const hCount = Math.ceil(config.count / 2);
    const kCount = Math.floor(config.count / 2);

    const hPicked = shuffleArray(hiraganaPool, rng).slice(0, hCount);
    const kPicked = shuffleArray(katakanaPool, rng).slice(0, kCount);

    selectedWords = shuffleArray([...hPicked, ...kPicked], rng);
    distractorPool = [...hiraganaPool, ...katakanaPool];
  } else {
    const pool = words.filter(
      (w) => w.script === config.mode && w.level <= config.level,
    );
    selectedWords = shuffleArray(pool, rng).slice(0, config.count);
    distractorPool = pool;
  }

  if (selectedWords.length === 0) {
    throw new Error("Bank kata kana belum tersedia untuk level ini.");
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
        ? buildMcqOptions(word.romaji, distractorPool, rng)
        : null;

    return {
      index,
      sourceId: word.id,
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
  type: StaticGrammarQuestionItem["type"],
  promptData: GrammarQuestionPromptData,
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

export function generateGrammarQuizQuestions(
  questions: readonly StaticGrammarQuestionItem[],
  config: GrammarQuizConfigInput,
  rng: () => number = Math.random,
): StoredQuizQuestion[] {
  let pool: StaticGrammarQuestionItem[];

  if (config.scope === "chapters") {
    const chapterSet = new Set(config.chapters ?? []);
    pool = questions.filter((q) => chapterSet.has(q.chapter));
  } else if (config.topic) {
    pool = questions.filter((q) => q.topic === config.topic);
  } else {
    pool = [];
  }

  if (pool.length === 0) {
    throw new Error(
      "Bank soal tata bahasa belum tersedia untuk cakupan yang dipilih.",
    );
  }

  const picked = shuffleArray(pool, rng).slice(0, config.count);

  return picked.map((row, index) => {
    const acceptedAnswers = row.answer_json;
    const primaryAnswer = acceptedAnswers[0] ?? "";
    const options =
      Array.isArray(row.options_json) && row.options_json.length > 0
        ? shuffleArray(row.options_json, rng)
        : null;

    return {
      index,
      sourceId: row.id,
      questionType: row.type,
      topic: row.topic,
      prompt: buildGrammarSummaryPrompt(row.type, row.prompt_json),
      promptData: row.prompt_json,
      options,
      correctAnswer: primaryAnswer,
      acceptedAnswers,
      explanation: row.explanation,
      lessonChapter: row.chapter,
    };
  });
}

export function generateRetryQuizQuestions(
  prevSession: LocalQuizSession,
): StoredQuizQuestion[] {
  const wrongQuestions = prevSession.questions
    .filter((q) => {
      const ans = prevSession.answers[q.index];
      return !ans || !ans.isCorrect;
    })
    .map((q, newIdx) => ({
      ...q,
      index: newIdx,
    }));

  if (wrongQuestions.length === 0) {
    throw new Error("Tidak ada soal yang salah untuk diulangi.");
  }

  return wrongQuestions;
}

export function evaluateKanaAnswer(
  question: StoredQuizQuestion,
  userAnswer: string,
): boolean {
  if (question.questionType === "mcq") {
    return (
      userAnswer.trim().toLowerCase() ===
        question.correctAnswer.trim().toLowerCase() ||
      isRomajiAnswerCorrect(userAnswer, question.prompt)
    );
  }
  return (
    isRomajiAnswerCorrect(userAnswer, question.prompt) ||
    isRomajiAnswerCorrect(userAnswer, question.correctAnswer)
  );
}

export function evaluateGrammarAnswer(
  question: StoredQuizQuestion,
  userAnswer: string,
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
        userCompact ===
          normalizeGrammarCompact(stripFuriganaToBase(expected)) ||
        userCompact === normalizeGrammarCompact(stripFuriganaToKana(expected))
      );
    });
  }

  if (question.questionType === "conjugation") {
    const userCanonical = normalizeToCanonicalHiragana(userAnswer);
    return acceptedList.some((expected) => {
      if (
        userCompact === normalizeGrammarCompact(expected) ||
        userCompact ===
          normalizeGrammarCompact(stripFuriganaToBase(expected)) ||
        userCompact === normalizeGrammarCompact(stripFuriganaToKana(expected))
      ) {
        return true;
      }
      const expKana = stripFuriganaToKana(expected);
      const expCanonical = normalizeToCanonicalHiragana(expKana);
      return Boolean(
        userCanonical && expCanonical && userCanonical === expCanonical,
      );
    });
  }

  if (question.questionType === "reorder") {
    const userBaseCompact = normalizeGrammarCompact(
      stripFuriganaToBase(userAnswer),
    );
    const userKanaCompact = normalizeGrammarCompact(
      stripFuriganaToKana(userAnswer),
    );
    return acceptedList.some((expected) => {
      const expCompact = normalizeGrammarCompact(expected);
      const expBaseCompact = normalizeGrammarCompact(
        stripFuriganaToBase(expected),
      );
      const expKanaCompact = normalizeGrammarCompact(
        stripFuriganaToKana(expected),
      );
      return (
        userCompact === expCompact ||
        userBaseCompact === expBaseCompact ||
        userKanaCompact === expKanaCompact
      );
    });
  }

  return (
    userNorm.toLowerCase() === question.correctAnswer.trim().toLowerCase()
  );
}

export interface VocabQuizEntry {
  sourceId: number;
  jpDisplay: string;
  kana: string;
  romaji: string;
  meaningId: string;
  topic: string;
  lessonChapter: number | null;
}

export function generateVocabularyQuizQuestions(
  vocabItems: readonly StaticVocabularyItem[],
  thematicLessons: readonly ThematicLessonSeed[],
  config: VocabQuizConfigInput,
  rng: () => number = Math.random,
): StoredQuizQuestion[] {
  const pool: VocabQuizEntry[] = [];
  const allDistractorPool: VocabQuizEntry[] = [];

  if (config.scope === "chapters") {
    const selectedChapters = new Set(config.chapters ?? []);
    for (const v of vocabItems) {
      const entry: VocabQuizEntry = {
        sourceId: v.id,
        jpDisplay: v.kanji ? `${v.kanji} (${v.kana})` : v.kana,
        kana: v.kana,
        romaji: v.romaji,
        meaningId: v.meaning_id,
        topic: `Bab ${v.chapter}`,
        lessonChapter: v.chapter,
      };
      allDistractorPool.push(entry);
      if (selectedChapters.has(v.chapter)) {
        pool.push(entry);
      }
    }
  } else {
    const selectedSlugs = new Set(config.thematicSlugs ?? []);
    let seq = 1;
    for (const lesson of thematicLessons) {
      for (const item of lesson.items) {
        const entry: VocabQuizEntry = {
          sourceId: 100000 + seq++,
          jpDisplay: item.kanji ? `${item.kanji} (${item.kana})` : item.kana,
          kana: item.kana,
          romaji: item.romaji,
          meaningId: item.meaning_id,
          topic: lesson.title,
          lessonChapter: lesson.grammar_ref_chapter,
        };
        allDistractorPool.push(entry);
        if (selectedSlugs.has(lesson.slug)) {
          pool.push(entry);
        }
      }
    }
  }

  if (pool.length < 4) {
    throw new Error(
      "Kosakata pada cakupan yang dipilih terlalu sedikit (minimal 4 kata).",
    );
  }

  const picked = shuffleArray(pool, rng).slice(
    0,
    Math.min(config.count, pool.length),
  );
  const distractorSource = pool.length >= 12 ? pool : allDistractorPool;

  return picked.map((entry, idx) => {
    const isJpToId = config.direction === "jp_to_id";
    const prompt = isJpToId ? entry.jpDisplay : entry.meaningId;
    const correctAnswer = isJpToId ? entry.meaningId : entry.jpDisplay;

    const targetMeaningNorm = entry.meaningId.trim().toLowerCase();
    const targetKanaNorm = entry.kana.trim();

    const filteredCandidates = distractorSource.filter((d) => {
      if (isJpToId) {
        return (
          d.kana.trim() !== targetKanaNorm &&
          d.meaningId.trim().toLowerCase() !== targetMeaningNorm
        );
      }
      return (
        d.meaningId.trim().toLowerCase() !== targetMeaningNorm &&
        d.jpDisplay.toLowerCase() !== correctAnswer.toLowerCase()
      );
    });

    const distractors = Array.from(
      new Set(
        filteredCandidates.map((d) => (isJpToId ? d.meaningId : d.jpDisplay)),
      ),
    );
    const options = shuffleArray(
      [correctAnswer, ...shuffleArray(distractors, rng).slice(0, 3)],
      rng,
    );

    return {
      index: idx,
      sourceId: entry.sourceId,
      questionType: "mcq",
      topic: entry.topic,
      prompt,
      options,
      correctAnswer,
      acceptedAnswers: [correctAnswer],
      explanation: `${entry.jpDisplay} (${entry.romaji}) berarti "${entry.meaningId}" (${entry.topic}).`,
      lessonChapter: entry.lessonChapter,
    };
  });
}

export function evaluateQuizAnswer(
  kind: QuizKind,
  question: StoredQuizQuestion,
  userAnswer: string,
): boolean {
  if (kind === "kana") {
    return evaluateKanaAnswer(question, userAnswer);
  }
  if (kind === "vocabulary") {
    return (
      userAnswer.trim().toLowerCase() ===
      question.correctAnswer.trim().toLowerCase()
    );
  }
  return evaluateGrammarAnswer(question, userAnswer);
}

export function computeQuizSessionResult(
  session: LocalQuizSession,
): QuizSessionResultData {
  const topicStats = new Map<string, { total: number; correct: number }>();
  const chapterStats = new Map<number, { total: number; correct: number }>();
  const wrongItems: QuizWrongItemDto[] = [];
  const answeredIndexes: number[] = [];

  let calculatedCorrect = 0;

  for (const q of session.questions) {
    const ans = session.answers[q.index];
    if (ans) {
      answeredIndexes.push(q.index);
    }
    const isCorrect = ans ? ans.isCorrect : false;

    if (isCorrect) {
      calculatedCorrect++;
    } else if (ans || session.finishedAt !== null) {
      wrongItems.push({
        index: q.index,
        prompt: q.prompt,
        userAnswer: ans ? ans.userAnswer : "(tidak dijawab)",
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
    topicStats.entries(),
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

  const total = session.total;
  const correct = calculatedCorrect;
  const scorePercent = total > 0 ? Math.round((correct / total) * 100) : 0;

  return {
    sessionId: session.sessionId,
    kind: session.kind,
    config: session.config,
    total,
    correct,
    scorePercent,
    durationSeconds: session.durationSeconds,
    startedAt: session.startedAt,
    finishedAt: session.finishedAt,
    topicBreakdown,
    recommendedChapters,
    wrongItems,
    questions: session.questions.map(stripQuizQuestionSecrets),
    answeredIndexes,
  };
}
