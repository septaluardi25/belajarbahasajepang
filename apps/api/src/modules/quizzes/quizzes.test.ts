import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import type { RowDataPacket } from "mysql2/promise";
import * as wanakana from "wanakana";

import { app } from "../../app";
import { pool } from "../../db/pool";

describe("Kana Quiz & History Endpoints (F6.1, F6.2, F6.4)", () => {
  let server: Server;
  let baseUrl = "";
  const userAUsername = `f6_ua_${Date.now().toString().slice(-8)}`;
  const userBUsername = `f6_ub_${Date.now().toString().slice(-8)}`;
  const testPassword = "PasswordKuat123!";
  let tokenA = "";
  let tokenB = "";

  before(async () => {
    server = app.listen(0);
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const regA = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: userAUsername,
        password: testPassword,
        displayName: "F6 Tester A",
      }),
    });
    assert.equal(regA.status, 201);
    const bodyA = (await regA.json()) as { data: { accessToken: string } };
    tokenA = bodyA.data.accessToken;

    const regB = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: userBUsername,
        password: testPassword,
        displayName: "F6 Tester B",
      }),
    });
    assert.equal(regB.status, 201);
    const bodyB = (await regB.json()) as { data: { accessToken: string } };
    tokenB = bodyB.data.accessToken;
  });

  after(async () => {
    await pool.query("DELETE FROM users WHERE username IN (?, ?)", [
      userAUsername,
      userBUsername,
    ]);
    server.close();
    await pool.end();
  });

  it("F6.2: kana_words memiliki >= 60 kata untuk setiap pasangan (script, level) Level 1-4", async () => {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT script, level, COUNT(*) AS cnt
       FROM kana_words
       GROUP BY script, level`
    );

    assert.equal(rows.length, 8);
    let total = 0;
    for (const r of rows) {
      const cnt = Number(r.cnt);
      assert.ok(
        cnt >= 60,
        `Pasangan (${String(r.script)}, level ${String(r.level)}) hanya memiliki ${cnt} kata (< 60)`
      );
      total += cnt;
    }
    assert.ok(total >= 480);
  });

  it("F6.4: POST /quizzes mode mixed mengambil ±50% Hiragana & ±50% Katakana tanpa membocorkan correctAnswer/explanation, mendukung retryFromSessionId, dan memblokir akses user lain dengan 404", async () => {
    // 1. Buat sesi mixed 10 soal
    const createRes = await fetch(`${baseUrl}/api/v1/quizzes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        kind: "kana",
        config: {
          mode: "mixed",
          level: 2,
          count: 10,
          answerType: "mixed",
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

    const sessionId = createBody.data.sessionId;
    assert.equal(createBody.data.total, 10);
    assert.equal(createBody.data.questions.length, 10);

    let hiraganaCount = 0;
    let katakanaCount = 0;

    for (const q of createBody.data.questions) {
      assert.equal("correctAnswer" in q, false);
      assert.equal("explanation" in q, false);
      const prompt = String(q.prompt);
      if (wanakana.isHiragana(prompt)) {
        hiraganaCount++;
      } else {
        katakanaCount++;
      }
    }

    assert.equal(hiraganaCount, 5);
    assert.equal(katakanaCount, 5);

    // 2. User B mencoba mengakses sesi milik User A -> 404 NOT_FOUND
    const forbiddenGet = await fetch(
      `${baseUrl}/api/v1/quizzes/${sessionId}`,
      {
        headers: { Authorization: `Bearer ${tokenB}` },
      }
    );
    assert.equal(forbiddenGet.status, 404);

    // 3. Jawab soal index 0 dengan benar (konversi prompt ke romaji) dan index 1 dengan salah
    const q0Prompt = String(createBody.data.questions[0]!.prompt);
    const q0Romaji = wanakana.toRomaji(q0Prompt);

    const ans0Res = await fetch(
      `${baseUrl}/api/v1/quizzes/${sessionId}/answers`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          index: 0,
          answer: q0Romaji,
        }),
      }
    );
    assert.equal(ans0Res.status, 200);
    const ans0Body = (await ans0Res.json()) as {
      data: { isCorrect: boolean; correctAnswer: string; explanation: string };
    };
    assert.equal(ans0Body.data.isCorrect, true);

    const ans1Res = await fetch(
      `${baseUrl}/api/v1/quizzes/${sessionId}/answers`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          index: 1,
          answer: "jawabansalahsekali",
        }),
      }
    );
    assert.equal(ans1Res.status, 200);
    const ans1Body = (await ans1Res.json()) as {
      data: { isCorrect: boolean };
    };
    assert.equal(ans1Body.data.isCorrect, false);

    // 4. Finish sesi
    const finishRes = await fetch(
      `${baseUrl}/api/v1/quizzes/${sessionId}/finish`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
      }
    );
    assert.equal(finishRes.status, 200);
    const finishBody = (await finishRes.json()) as {
      data: {
        total: number;
        correct: number;
        scorePercent: number;
        wrongItems: Array<{ index: number }>;
      };
    };
    assert.equal(finishBody.data.total, 10);
    assert.equal(finishBody.data.correct, 1);
    assert.equal(finishBody.data.scorePercent, 10);
    assert.equal(finishBody.data.wrongItems.length, 9);

    // 5. Retry hanya soal yang salah (9 soal)
    const retryRes = await fetch(`${baseUrl}/api/v1/quizzes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        kind: "kana",
        config: {
          retryFromSessionId: sessionId,
        },
      }),
    });
    assert.equal(retryRes.status, 201);
    const retryBody = (await retryRes.json()) as {
      data: { total: number; questions: unknown[] };
    };
    assert.equal(retryBody.data.total, 9);
    assert.equal(retryBody.data.questions.length, 9);

    // 6. GET /api/v1/quizzes (riwayat paginasi & sorting)
    const histRes = await fetch(
      `${baseUrl}/api/v1/quizzes?kind=kana&page=1&pageSize=10&sort=score_desc`,
      {
        headers: { Authorization: `Bearer ${tokenA}` },
      }
    );
    assert.equal(histRes.status, 200);
    const histBody = (await histRes.json()) as {
      data: {
        items: Array<{ sessionId: number; scorePercent: number }>;
        pagination: { totalItems: number };
      };
    };
    assert.equal(histBody.data.pagination.totalItems, 1);
    assert.equal(histBody.data.items[0]?.sessionId, sessionId);
  });
});
