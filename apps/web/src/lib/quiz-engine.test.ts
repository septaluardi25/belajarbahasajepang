import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  type GrammarQuestionSeedItem,
  type KanaWordSeedItem,
  type StoredQuizQuestion,
  type ThematicLessonSeed,
  type VocabularySeedItem,
  grammarQuizConfigSchema,
  vocabQuizConfigSchema,
} from "@samido/shared";

import {
  type LocalQuizSession,
  computeQuizSessionResult,
  evaluateGrammarAnswer,
  evaluateKanaAnswer,
  evaluateQuizAnswer,
  generateGrammarQuizQuestions,
  generateKanaQuizQuestions,
  generateRetryQuizQuestions,
  generateVocabularyQuizQuestions,
} from "./quiz-engine";

const dataDir = path.resolve(import.meta.dirname, "../../public/data");

const kanaWords = (
  JSON.parse(
    fs.readFileSync(path.join(dataDir, "kana_words.json"), "utf8"),
  ) as KanaWordSeedItem[]
).map((w, idx) => ({ ...w, id: idx + 1 }));

const grammarQuestions = (
  JSON.parse(
    fs.readFileSync(path.join(dataDir, "grammar_questions.json"), "utf8"),
  ) as GrammarQuestionSeedItem[]
).map((q, idx) => ({ ...q, id: idx + 1 }));

const vocabItems = (
  JSON.parse(
    fs.readFileSync(path.join(dataDir, "vocabulary.json"), "utf8"),
  ) as VocabularySeedItem[]
).map((v, idx) => ({ ...v, id: typeof v.id === "number" ? v.id : idx + 1 }));

const thematicLessons = JSON.parse(
  fs.readFileSync(path.join(dataDir, "thematic_lessons.json"), "utf8"),
) as ThematicLessonSeed[];

describe("quiz-engine — Tes Kana", () => {
  it("mode mixed membagi 50% Hiragana dan 50% Katakana dengan 4 opsi MCQ unik", () => {
    const questions = generateKanaQuizQuestions(kanaWords, {
      mode: "mixed",
      level: 2,
      count: 20,
      answerType: "mcq",
    });

    assert.equal(questions.length, 20);
    let hiraganaCount = 0;
    let katakanaCount = 0;

    for (const q of questions) {
      assert.equal(q.questionType, "mcq");
      assert.ok(q.options && q.options.length === 4);
      assert.equal(new Set(q.options).size, 4, "4 opsi MCQ harus unik");
      assert.ok(q.options.includes(q.correctAnswer));
      if (/[\u3040-\u309F]/.test(q.prompt)) hiraganaCount++;
      else katakanaCount++;
    }

    assert.equal(hiraganaCount, 10);
    assert.equal(katakanaCount, 10);
  });

  it("retryFromSessionId hanya mengambil soal yang salah dari sesi sebelumnya", () => {
    const generated = generateKanaQuizQuestions(kanaWords, {
      mode: "hiragana",
      level: 1,
      count: 10,
      answerType: "typing",
    });

    const prevSession: LocalQuizSession = {
      sessionId: 1,
      kind: "kana",
      config: { mode: "hiragana", level: 1, count: 10, answerType: "typing" },
      total: 10,
      correct: 7,
      startedAt: "2026-12-06T00:00:00.000Z",
      finishedAt: "2026-12-06T00:02:00.000Z",
      durationSeconds: 120,
      questions: generated,
      answers: Object.fromEntries(
        generated.map((q, idx) => [
          idx,
          {
            questionIndex: idx,
            userAnswer: idx < 7 ? q.correctAnswer : "salah",
            isCorrect: idx < 7,
            answeredAt: "2026-12-06T00:01:00.000Z",
          },
        ]),
      ),
    };

    const retryQuestions = generateRetryQuizQuestions(prevSession);
    assert.equal(retryQuestions.length, 3);
    assert.deepEqual(
      retryQuestions.map((q) => q.index),
      [0, 1, 2],
    );
    assert.deepEqual(
      retryQuestions.map((q) => q.prompt),
      generated.slice(7).map((q) => q.prompt),
    );
  });

  it("evaluateKanaAnswer menerima jawaban romaji setara pada soal ketik", () => {
    const q: StoredQuizQuestion = {
      index: 0,
      sourceId: 1,
      questionType: "typing",
      topic: "kana",
      prompt: "しんぶん",
      options: null,
      correctAnswer: "shinbun",
      explanation: "しんぶん (shinbun) = koran",
      lessonChapter: null,
    };

    assert.equal(evaluateKanaAnswer(q, "shimbun"), true);
    assert.equal(evaluateKanaAnswer(q, "sinbun"), true);
    assert.equal(evaluateKanaAnswer(q, "shibun"), false);
  });
});

describe("quiz-engine — Tes Tata Bahasa (4 Tipe & Rekomendasi Bab)", () => {
  it("menilai keempat tipe soal (particle, conjugation, reorder, mcq) secara akurat", () => {
    const particleQ: StoredQuizQuestion = {
      index: 0,
      sourceId: 1,
      questionType: "particle",
      topic: "particle",
      prompt: "わたし（　）がくせいです。",
      options: ["は", "を", "で", "に"],
      correctAnswer: "は",
      acceptedAnswers: ["は"],
      explanation: "Partikel topik は.",
      lessonChapter: 1,
    };
    assert.equal(evaluateGrammarAnswer(particleQ, "は"), true);
    assert.equal(evaluateGrammarAnswer(particleQ, "を"), false);

    const conjugationQ: StoredQuizQuestion = {
      index: 1,
      sourceId: 2,
      questionType: "conjugation",
      topic: "verb",
      prompt: "いきます → Bentuk て",
      options: null,
      correctAnswer: "いって",
      acceptedAnswers: ["いって", "行って"],
      explanation: "Pengecualian 行きます → 行って.",
      lessonChapter: 14,
    };
    assert.equal(evaluateGrammarAnswer(conjugationQ, "いって"), true);
    assert.equal(evaluateGrammarAnswer(conjugationQ, "itte"), true);
    assert.equal(evaluateGrammarAnswer(conjugationQ, "行って"), true);
    assert.equal(evaluateGrammarAnswer(conjugationQ, "いいて"), false);

    const reorderQ: StoredQuizQuestion = {
      index: 2,
      sourceId: 3,
      questionType: "reorder",
      topic: "other",
      prompt: "Susun kalimat",
      options: ["わたしは", "にほんごを", "べんきょうします"],
      correctAnswer: "わたしは にほんごを べんきょうします",
      acceptedAnswers: ["わたしは にほんごを べんきょうします"],
      explanation: "Urutan S-O-P.",
      lessonChapter: 6,
    };
    assert.equal(
      evaluateGrammarAnswer(reorderQ, "わたしはにほんごをべんきょうします。"),
      true,
    );
    assert.equal(
      evaluateGrammarAnswer(reorderQ, "にほんごを わたしは べんきょうします"),
      false,
    );

    const mcqQ: StoredQuizQuestion = {
      index: 3,
      sourceId: 4,
      questionType: "mcq",
      topic: "adjective",
      prompt: "Bentuk negatif sopan dari いい adalah...",
      options: ["よくないです", "いくないです", "いいじゃないです", "よかったです"],
      correctAnswer: "よくないです",
      acceptedAnswers: ["よくないです"],
      explanation: "Akar kata いい adalah よい.",
      lessonChapter: 8,
    };
    assert.equal(evaluateGrammarAnswer(mcqQ, "よくないです"), true);
    assert.equal(evaluateGrammarAnswer(mcqQ, "いくないです"), false);
  });

  it("menghitung topicBreakdown dan recommendedChapters untuk bab dengan akurasi < 60%", () => {
    const generated = generateGrammarQuizQuestions(grammarQuestions, {
      scope: "chapters",
      chapters: [1, 8, 14],
      count: 15,
    });
    assert.equal(generated.length, 15);

    const customQuestions: StoredQuizQuestion[] = [
      {
        index: 0,
        sourceId: 1,
        questionType: "particle",
        topic: "particle",
        prompt: "P1",
        options: ["は", "が", "を", "に"],
        correctAnswer: "は",
        acceptedAnswers: ["は"],
        explanation: "exp",
        lessonChapter: 1,
      },
      {
        index: 1,
        sourceId: 2,
        questionType: "particle",
        topic: "particle",
        prompt: "P2",
        options: ["は", "が", "を", "に"],
        correctAnswer: "が",
        acceptedAnswers: ["が"],
        explanation: "exp",
        lessonChapter: 1,
      },
      {
        index: 2,
        sourceId: 3,
        questionType: "conjugation",
        topic: "verb",
        prompt: "V1",
        options: null,
        correctAnswer: "いって",
        acceptedAnswers: ["いって"],
        explanation: "exp",
        lessonChapter: 14,
      },
      {
        index: 3,
        sourceId: 4,
        questionType: "conjugation",
        topic: "verb",
        prompt: "V2",
        options: null,
        correctAnswer: "たべて",
        acceptedAnswers: ["たべて"],
        explanation: "exp",
        lessonChapter: 14,
      },
    ];

    const session: LocalQuizSession = {
      sessionId: 9,
      kind: "grammar",
      config: { scope: "chapters", chapters: [1, 14], count: 10 },
      total: 4,
      correct: 2,
      startedAt: "2026-12-06T00:00:00.000Z",
      finishedAt: "2026-12-06T00:01:00.000Z",
      durationSeconds: 60,
      questions: customQuestions,
      answers: {
        // Bab 1: 2/2 benar (100% -> tidak direkomendasikan)
        0: { questionIndex: 0, userAnswer: "は", isCorrect: true, answeredAt: "2026-12-06T00:00:10.000Z" },
        1: { questionIndex: 1, userAnswer: "が", isCorrect: true, answeredAt: "2026-12-06T00:00:20.000Z" },
        // Bab 14: 0/2 benar (0% < 60% -> direkomendasikan!)
        2: { questionIndex: 2, userAnswer: "いいて", isCorrect: false, answeredAt: "2026-12-06T00:00:30.000Z" },
        3: { questionIndex: 3, userAnswer: "たべって", isCorrect: false, answeredAt: "2026-12-06T00:00:40.000Z" },
      },
    };

    const result = computeQuizSessionResult(session);
    assert.equal(result.scorePercent, 50);
    assert.deepEqual(result.recommendedChapters, [14]);

    const particleStat = result.topicBreakdown.find((t) => t.topic === "particle");
    const verbStat = result.topicBreakdown.find((t) => t.topic === "verb");
    assert.equal(particleStat?.accuracyPercent, 100);
    assert.equal(verbStat?.accuracyPercent, 0);
    assert.equal(result.wrongItems.length, 2);
  });
});

describe("quiz-engine — Tes Kosakata (Bab & Tematik)", () => {
  it("menghasilkan soal MCQ kosakata per bab dan per modul tematik dengan 4 opsi unik", () => {
    const byChapters = generateVocabularyQuizQuestions(
      vocabItems,
      thematicLessons,
      {
        scope: "chapters",
        chapters: [1, 2],
        direction: "jp_to_id",
        count: 10,
      },
    );
    assert.equal(byChapters.length, 10);
    for (const q of byChapters) {
      assert.equal(q.options?.length, 4);
      assert.equal(new Set(q.options).size, 4);
      assert.ok(q.options?.includes(q.correctAnswer));
      assert.equal(evaluateQuizAnswer("vocabulary", q, q.correctAnswer), true);
      assert.equal(evaluateQuizAnswer("vocabulary", q, "jawaban_salah"), false);
    }

    const byThematic = generateVocabularyQuizQuestions(
      vocabItems,
      thematicLessons,
      {
        scope: "thematic",
        thematicSlugs: ["nama-hari", "warna"],
        direction: "id_to_jp",
        count: 10,
      },
    );
    assert.equal(byThematic.length, 10);
    for (const q of byThematic) {
      assert.equal(q.options?.length, 4);
      assert.ok(q.options?.includes(q.correctAnswer));
    }
  });

  it("B1: skema validasi menempatkan error pada path field spesifik (chapters/topic/thematicSlugs)", () => {
    const emptyGrammarChapters = grammarQuizConfigSchema.safeParse({
      scope: "chapters",
      chapters: [],
      count: 10,
    });
    assert.equal(emptyGrammarChapters.success, false);
    assert.equal(emptyGrammarChapters.error.issues[0]?.path[0], "chapters");

    const emptyGrammarTopic = grammarQuizConfigSchema.safeParse({
      scope: "topic",
      topic: null,
      count: 10,
    });
    assert.equal(emptyGrammarTopic.success, false);
    assert.equal(emptyGrammarTopic.error.issues[0]?.path[0], "topic");

    const emptyVocabThematic = vocabQuizConfigSchema.safeParse({
      scope: "thematic",
      thematicSlugs: [],
      direction: "jp_to_id",
      count: 10,
    });
    assert.equal(emptyVocabThematic.success, false);
    assert.equal(emptyVocabThematic.error.issues[0]?.path[0], "thematicSlugs");
  });

  it("B2: distraktor Tes Kosakata (id_to_jp) tidak pernah memiliki arti yang sama dengan soal", () => {
    const meaningByJpDisplay = new Map<string, Set<string>>();
    for (const v of vocabItems) {
      const jpDisplay = v.kanji ? `${v.kanji} (${v.kana})` : v.kana;
      const set = meaningByJpDisplay.get(jpDisplay) ?? new Set<string>();
      set.add(v.meaning_id.trim().toLowerCase());
      meaningByJpDisplay.set(jpDisplay, set);
    }

    const allChapters = Array.from({ length: 25 }, (_, i) => i + 1);
    for (let run = 0; run < 20; run++) {
      const qs = generateVocabularyQuizQuestions(vocabItems, thematicLessons, {
        scope: "chapters",
        chapters: allChapters,
        direction: "id_to_jp",
        count: 20,
      });
      for (const q of qs) {
        const promptMeaning = q.prompt.trim().toLowerCase();
        for (const opt of q.options ?? []) {
          if (opt === q.correctAnswer) continue;
          const optMeanings = meaningByJpDisplay.get(opt);
          assert.equal(
            optMeanings?.has(promptMeaning) ?? false,
            false,
            `Distraktor ambigu ditemukan: soal "${q.prompt}" memiliki distraktor "${opt}" dengan arti yang sama`,
          );
        }
      }
    }
  });
});
