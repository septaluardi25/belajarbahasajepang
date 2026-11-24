import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import type { StoredQuizQuestion } from "@samido/shared";
import type { RowDataPacket } from "mysql2/promise";

import { app } from "../../app";
import { pool } from "../../db/pool";
import { evaluateGrammarQuestionAnswer } from "./quizzes.service";

describe("Grammar Quiz Engine & Question Bank Chapters 1-5 (F8.1, F8.2, F8.7)", () => {
  let server: Server;
  let baseUrl = "";
  const testUsername = `f8_gq_${Date.now().toString().slice(-8)}`;
  const testPassword = "PasswordKuat123!";
  let accessToken = "";

  before(async () => {
    server = app.listen(0);
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const regRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: testUsername,
        password: testPassword,
        displayName: "F8 Grammar Quiz Tester",
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = (await regRes.json()) as { data: { accessToken: string } };
    accessToken = regBody.data.accessToken;
  });

  after(async () => {
    await pool.query("DELETE FROM users WHERE username = ?", [testUsername]);
    server.close();
    await pool.end();
  });

  it("F8.2: evaluateGrammarQuestionAnswer grades all 4 question types accurately", () => {
    const particleQ: StoredQuizQuestion = {
      index: 0,
      sourceId: 1,
      questionType: "particle",
      topic: "particle",
      prompt: "{私|わたし} ＿ {学生|がくせい}です。",
      options: ["は", "を", "に", "で"],
      correctAnswer: "は",
      acceptedAnswers: ["は"],
      explanation: "Partikel topik.",
      lessonChapter: 1,
    };
    assert.equal(evaluateGrammarQuestionAnswer(particleQ, "は"), true);
    assert.equal(evaluateGrammarQuestionAnswer(particleQ, "を"), false);

    const conjugationQ: StoredQuizQuestion = {
      index: 1,
      sourceId: 2,
      questionType: "conjugation",
      topic: "verb",
      prompt: "{起|お}きます → Lampau",
      options: null,
      correctAnswer: "おきました",
      acceptedAnswers: ["おきました", "起きました"],
      explanation: "Lampau positif.",
      lessonChapter: 4,
    };
    assert.equal(evaluateGrammarQuestionAnswer(conjugationQ, "おきました"), true);
    assert.equal(evaluateGrammarQuestionAnswer(conjugationQ, "起きました"), true);
    assert.equal(evaluateGrammarQuestionAnswer(conjugationQ, "okimashita"), true);
    assert.equal(evaluateGrammarQuestionAnswer(conjugationQ, "おきません"), false);

    const reorderQ: StoredQuizQuestion = {
      index: 2,
      sourceId: 3,
      questionType: "reorder",
      topic: "particle",
      prompt: "Susun kalimat",
      options: ["{私|わたし}は", "{京都|きょうと}へ", "{行|い}きます"],
      correctAnswer: "{私|わたし}は {京都|きょうと}へ {行|い}きます",
      acceptedAnswers: ["{私|わたし}は {京都|きょうと}へ {行|い}きます"],
      explanation: "S-O-P.",
      lessonChapter: 5,
    };
    assert.equal(
      evaluateGrammarQuestionAnswer(
        reorderQ,
        "{私|わたし}は {京都|きょうと}へ {行|い}きます"
      ),
      true
    );
    assert.equal(
      evaluateGrammarQuestionAnswer(reorderQ, "私は京都へ行きます"),
      true
    );
    assert.equal(
      evaluateGrammarQuestionAnswer(
        reorderQ,
        "{京都|きょうと}へ {私|わたし}は {行|い}きます"
      ),
      false
    );

    const mcqQ: StoredQuizQuestion = {
      index: 3,
      sourceId: 4,
      questionType: "mcq",
      topic: "other",
      prompt: "Pilih kalimat benar",
      options: ["あるいて えきへ いきます。", "あるいてで えきへ いきます。"],
      correctAnswer: "あるいて えきへ いきます。",
      acceptedAnswers: ["あるいて えきへ いきます。"],
      explanation: "Tanpa で.",
      lessonChapter: 5,
    };
    assert.equal(
      evaluateGrammarQuestionAnswer(mcqQ, "あるいて えきへ いきます。"),
      true
    );
    assert.equal(
      evaluateGrammarQuestionAnswer(mcqQ, "あるいてで えきへ いきます。"),
      false
    );
  });

  it("F8.7 & F9.5: grammar_questions has >= 15 questions per chapter for ALL 25 chapters (total >= 375) covering all 4 types", async () => {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT gl.chapter, COUNT(*) AS cnt, COUNT(DISTINCT gq.type) AS type_cnt
       FROM grammar_questions gq
       INNER JOIN grammar_lessons gl ON gl.id = gq.lesson_id
       WHERE gl.chapter BETWEEN 1 AND 25
       GROUP BY gl.chapter
       ORDER BY gl.chapter ASC`
    );

    assert.equal(rows.length, 25);
    let total = 0;
    for (const r of rows) {
      const cnt = Number(r.cnt);
      const typeCnt = Number(r.type_cnt);
      assert.ok(cnt >= 15, `Bab ${String(r.chapter)} hanya punya ${cnt} soal`);
      assert.equal(
        typeCnt,
        4,
        `Bab ${String(r.chapter)} harus mencakup keempat tipe soal`
      );
      total += cnt;
    }
    assert.ok(total >= 375, `Total soal (${total}) kurang dari 375`);
  });

  it("F8.2: POST /quizzes kind='grammar' supports chapters & topic filters, computes topicBreakdown & recommendedChapters (<60%), and records in GET /quizzes?kind=grammar", async () => {
    // 1. Buat sesi grammar berdasarkan Bab 1 & 4 (10 soal)
    const createRes = await fetch(`${baseUrl}/api/v1/quizzes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        kind: "grammar",
        config: {
          scope: "chapters",
          chapters: [1, 4],
          topic: null,
          count: 10,
        },
      }),
    });
    assert.equal(createRes.status, 201);
    const createBody = (await createRes.json()) as {
      data: {
        sessionId: number;
        kind: string;
        total: number;
        questions: Array<Record<string, unknown>>;
      };
    };

    assert.equal(createBody.data.kind, "grammar");
    assert.equal(createBody.data.total, 10);
    for (const q of createBody.data.questions) {
      assert.equal("correctAnswer" in q, false);
      assert.equal("explanation" in q, false);
      assert.equal("acceptedAnswers" in q, false);
    }

    const sessionId = createBody.data.sessionId;

    // Jawab soal 0 dengan jawaban salah agar akurasi bab < 60%
    const ansRes = await fetch(
      `${baseUrl}/api/v1/quizzes/${sessionId}/answers`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          index: 0,
          answer: "jawaban_salah_total",
        }),
      }
    );
    assert.equal(ansRes.status, 200);
    const ansBody = (await ansRes.json()) as {
      data: { isCorrect: boolean; explanation: string; lessonChapter: number };
    };
    assert.equal(ansBody.data.isCorrect, false);
    assert.ok(ansBody.data.explanation.length > 0);
    assert.ok(ansBody.data.lessonChapter === 1 || ansBody.data.lessonChapter === 4);

    // Finish sesi -> topicBreakdown terisi dan recommendedChapters memuat bab yg < 60%
    const finishRes = await fetch(
      `${baseUrl}/api/v1/quizzes/${sessionId}/finish`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    assert.equal(finishRes.status, 200);
    const finishBody = (await finishRes.json()) as {
      data: {
        topicBreakdown: Array<{ topic: string; total: number; accuracyPercent: number }>;
        recommendedChapters: number[];
        wrongItems: unknown[];
      };
    };
    assert.ok(finishBody.data.topicBreakdown.length >= 1);
    assert.ok(finishBody.data.recommendedChapters.length >= 1);
    assert.equal(finishBody.data.wrongItems.length, 10);

    // Filter per topic (particle)
    const topicRes = await fetch(`${baseUrl}/api/v1/quizzes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        kind: "grammar",
        config: {
          scope: "topic",
          topic: "particle",
          count: 10,
        },
      }),
    });
    assert.equal(topicRes.status, 201);
    const topicBody = (await topicRes.json()) as {
      data: { questions: Array<{ topic: string }> };
    };
    assert.ok(topicBody.data.questions.every((q) => q.topic === "particle"));

    // Cek history GET /quizzes?kind=grammar
    const histRes = await fetch(`${baseUrl}/api/v1/quizzes?kind=grammar`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(histRes.status, 200);
    const histBody = (await histRes.json()) as {
      data: { items: Array<{ sessionId: number; kind: string }> };
    };
    assert.equal(histBody.data.items.length, 1);
    assert.equal(histBody.data.items[0]?.sessionId, sessionId);
    assert.equal(histBody.data.items[0]?.kind, "grammar");
  });
});
