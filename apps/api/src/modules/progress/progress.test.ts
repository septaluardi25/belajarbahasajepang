import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { GOJUON_ROW_KEYS, type ProgressSummaryData } from "@samido/shared";

import { app } from "../../app";
import { pool } from "../../db/pool";
import { computeNextAction } from "./progress.next-action";

describe("Progress Summary & nextAction Priority (F11.1 — API_DOCUMENTATION.md §8.2)", () => {
  it("computeNextAction mengikuti urutan prioritas 1→5 sesuai API_DOCUMENTATION.md §8.2", () => {
    // 1. Hiragana belum selesai -> /kana/hiragana
    const step1 = computeNextAction({
      hiraganaRowsCompleted: 3,
      hiraganaRowsTotal: 11,
      katakanaRowsCompleted: 0,
      katakanaRowsTotal: 11,
      srsDueCount: 10,
      grammarChaptersCompleted: 0,
      grammarChaptersTotal: 25,
      nextGrammarChapter: 1,
    });
    assert.equal(step1.href, "/kana/hiragana");

    // 2. Hiragana selesai, Katakana belum selesai -> /kana/katakana
    const step2 = computeNextAction({
      hiraganaRowsCompleted: 11,
      hiraganaRowsTotal: 11,
      katakanaRowsCompleted: 4,
      katakanaRowsTotal: 11,
      srsDueCount: 8,
      grammarChaptersCompleted: 2,
      grammarChaptersTotal: 25,
      nextGrammarChapter: 3,
    });
    assert.equal(step2.href, "/kana/katakana");

    // 3. Kana selesai, ada kartu SRS jatuh tempo -> /hafalan
    const step3 = computeNextAction({
      hiraganaRowsCompleted: 11,
      hiraganaRowsTotal: 11,
      katakanaRowsCompleted: 11,
      katakanaRowsTotal: 11,
      srsDueCount: 6,
      grammarChaptersCompleted: 2,
      grammarChaptersTotal: 25,
      nextGrammarChapter: 3,
    });
    assert.equal(step3.href, "/hafalan");

    // 4. Kana selesai, SRS 0, tata bahasa belum selesai -> /tata-bahasa/<bab_berikutnya>
    const step4 = computeNextAction({
      hiraganaRowsCompleted: 11,
      hiraganaRowsTotal: 11,
      katakanaRowsCompleted: 11,
      katakanaRowsTotal: 11,
      srsDueCount: 0,
      grammarChaptersCompleted: 2,
      grammarChaptersTotal: 25,
      nextGrammarChapter: 3,
    });
    assert.equal(step4.href, "/tata-bahasa/3");

    // 5. Semua selesai -> /tes/tata-bahasa
    const step5 = computeNextAction({
      hiraganaRowsCompleted: 11,
      hiraganaRowsTotal: 11,
      katakanaRowsCompleted: 11,
      katakanaRowsTotal: 11,
      srsDueCount: 0,
      grammarChaptersCompleted: 25,
      grammarChaptersTotal: 25,
      nextGrammarChapter: 25,
    });
    assert.equal(step5.href, "/tes/tata-bahasa");
  });

  let server: Server;
  let baseUrl = "";
  const testUsername = `f11_dash_${Date.now().toString().slice(-8)}`;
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
        displayName: "F11 Dashboard Tester",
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

  it("GET /api/v1/progress/summary menolak tamu (401) dan mengembalikan 0% akurat untuk pengguna baru", async () => {
    const guestRes = await fetch(`${baseUrl}/api/v1/progress/summary`);
    assert.equal(guestRes.status, 401);

    const res = await fetch(`${baseUrl}/api/v1/progress/summary`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as { data: ProgressSummaryData };
    const d = body.data;

    assert.equal(d.hiraganaRowsCompleted, 0);
    assert.equal(d.hiraganaRowsTotal, 11);
    assert.equal(d.katakanaRowsCompleted, 0);
    assert.equal(d.katakanaRowsTotal, 11);
    assert.equal(d.grammarChaptersCompleted, 0);
    assert.equal(d.grammarChaptersTotal, 25);
    assert.equal(d.srsDueCount, 0);
    assert.equal(d.srsTotalCards, 0);
    assert.deepEqual(d.recentQuizzes, []);
    assert.equal(d.nextAction.href, "/kana/hiragana");
  });

  it("GET /api/v1/progress/summary memperbarui progres Kana, Tata Bahasa, SRS, 5 riwayat tes, & nextAction secara real-time", async () => {
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    };

    // Tandai seluruh 11 baris Gojūon Hiragana + 1 baris dakuten (ga)
    for (const rowKey of [...GOJUON_ROW_KEYS, "ga"]) {
      const r = await fetch(`${baseUrl}/api/v1/progress`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          area: "kana_row",
          refKey: `hiragana:${rowKey}`,
          completed: true,
        }),
      });
      assert.equal(r.status, 200);
    }

    // Setelah Hiragana tuntas -> prioritas 2 (/kana/katakana), total tidak melebihi 11
    const afterHiraRes = await fetch(`${baseUrl}/api/v1/progress/summary`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const afterHira = (
      (await afterHiraRes.json()) as { data: ProgressSummaryData }
    ).data;
    assert.equal(afterHira.hiraganaRowsCompleted, 11);
    assert.equal(afterHira.hiraganaRowsTotal, 11);
    assert.equal(afterHira.nextAction.href, "/kana/katakana");

    // Tandai seluruh 11 baris Gojūon Katakana + Bab 1 tata bahasa
    for (const rowKey of GOJUON_ROW_KEYS) {
      await fetch(`${baseUrl}/api/v1/progress`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          area: "kana_row",
          refKey: `katakana:${rowKey}`,
          completed: true,
        }),
      });
    }
    await fetch(`${baseUrl}/api/v1/progress`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        area: "grammar_chapter",
        refKey: "chapter:1",
        completed: true,
      }),
    });

    // Tanpa kartu SRS -> prioritas 4 (/tata-bahasa/2)
    const afterKataRes = await fetch(`${baseUrl}/api/v1/progress/summary`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const afterKata = (
      (await afterKataRes.json()) as { data: ProgressSummaryData }
    ).data;
    assert.equal(afterKata.katakanaRowsCompleted, 11);
    assert.equal(afterKata.grammarChaptersCompleted, 1);
    assert.equal(afterKata.nextAction.href, "/tata-bahasa/2");

    // Tambah dek SRS Bab 1 (26 kosakata, limit harian default 10) -> prioritas 3 (/hafalan)
    const addDeckRes = await fetch(`${baseUrl}/api/v1/srs/decks`, {
      method: "POST",
      headers,
      body: JSON.stringify({ source: "lesson", ref: "1" }),
    });
    assert.equal(addDeckRes.status, 201);

    // Selesaikan 1 tes kana agar muncul di recentQuizzes
    const createQuizRes = await fetch(`${baseUrl}/api/v1/quizzes`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        kind: "kana",
        config: {
          mode: "hiragana",
          level: 1,
          count: 10,
          answerType: "mcq",
        },
      }),
    });
    assert.equal(createQuizRes.status, 201);
    const quizData = (await createQuizRes.json()) as {
      data: { sessionId: number };
    };
    const finishRes = await fetch(
      `${baseUrl}/api/v1/quizzes/${quizData.data.sessionId}/finish`,
      { method: "POST", headers: { Authorization: `Bearer ${accessToken}` } },
    );
    assert.equal(finishRes.status, 200);

    const finalRes = await fetch(`${baseUrl}/api/v1/progress/summary`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const finalSummary = (
      (await finalRes.json()) as { data: ProgressSummaryData }
    ).data;

    assert.equal(finalSummary.srsTotalCards, 26);
    assert.equal(finalSummary.srsDueCount, 10);
    assert.equal(finalSummary.nextAction.href, "/hafalan");
    assert.equal(finalSummary.recentQuizzes.length, 1);
    assert.equal(finalSummary.recentQuizzes[0]?.sessionId, quizData.data.sessionId);
    assert.equal(finalSummary.recentQuizzes[0]?.kind, "kana");
  });
});
