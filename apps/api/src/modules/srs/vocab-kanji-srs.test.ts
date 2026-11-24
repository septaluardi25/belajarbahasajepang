import assert from "node:assert/strict";
import fs from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import type { RowDataPacket } from "mysql2/promise";

import { app } from "../../app";
import { pool } from "../../db/pool";

describe("Vocabulary, Kanji, KanjiVG, & SRS Endpoints (F10.1–F10.4, F10.8)", () => {
  let server: Server;
  let baseUrl = "";
  const testUsername = `f10_srs_${Date.now().toString().slice(-8)}`;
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
        displayName: "F10 SRS Tester",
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

  it("F10.2: vocabulary memiliki >= 25 kata untuk setiap bab 1..25 dan GET /vocabulary?lesson=1 bekerja", async () => {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT gl.chapter, COUNT(*) AS cnt
       FROM vocabulary v
       INNER JOIN grammar_lessons gl ON gl.id = v.lesson_id
       GROUP BY gl.chapter`
    );
    assert.equal(rows.length, 25);
    for (const r of rows) {
      assert.ok(Number(r.cnt) >= 25, `Bab ${String(r.chapter)} hanya punya ${String(r.cnt)} kosakata`);
    }

    const res = await fetch(`${baseUrl}/api/v1/vocabulary?lesson=1`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: { lesson: number; inSrsDeck: boolean; items: unknown[] };
    };
    assert.equal(body.data.lesson, 1);
    assert.equal(body.data.inSrsDeck, false);
    assert.ok(body.data.items.length >= 25);
  });

  it("F10.3 & F10.4: 100 kanji N5 tersebar di 7 kelompok, setiap kanjivg_file ada di apps/web/public/kanjivg/, dan GET /kanji/:char bekerja", async () => {
    const res = await fetch(`${baseUrl}/api/v1/kanji`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: {
        items: Array<{
          character: string;
          groupKey: string;
          kanjivgFile: string;
        }>;
      };
    };

    assert.equal(body.data.items.length, 100);
    const groups = new Set(body.data.items.map((i) => i.groupKey));
    assert.equal(groups.size, 7);

    const svgDir = path.resolve(process.cwd(), "../web/public/kanjivg");
    for (const item of body.data.items) {
      const fullPath = path.join(svgDir, item.kanjivgFile);
      assert.ok(
        fs.existsSync(fullPath),
        `File KanjiVG tidak ditemukan: ${fullPath}`
      );
      const svgContent = fs.readFileSync(fullPath, "utf8");
      assert.ok(svgContent.includes("<path"), `SVG tidak memiliki <path>: ${item.kanjivgFile}`);
    }

    // Detail 日 (%E6%97%A5)
    const detailRes = await fetch(`${baseUrl}/api/v1/kanji/%E6%97%A5`);
    assert.equal(detailRes.status, 200);
    const detailBody = (await detailRes.json()) as {
      data: {
        character: string;
        onyomi: string[];
        kunyomi: string[];
        kanjivgFile: string;
        examples: unknown[];
      };
    };
    assert.equal(detailBody.data.character, "日");
    assert.equal(detailBody.data.kanjivgFile, "065e5.svg");
    assert.ok(detailBody.data.onyomi.includes("ニチ"));
    assert.ok(detailBody.data.examples.length >= 3);
  });

  it("F10.8: POST /srs/decks idempoten, GET /srs/due membatasi kuota kartu baru harian WIB, dan POST /srs/reviews memperbarui jadwal SM-2", async () => {
    // Set dailyNewCards = 5
    const patchRes = await fetch(`${baseUrl}/api/v1/users/me/settings`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ dailyNewCards: 5 }),
    });
    assert.equal(patchRes.status, 200);

    // Tambah deck Bab 1 (26 kosakata)
    const add1 = await fetch(`${baseUrl}/api/v1/srs/decks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ source: "lesson", ref: "1" }),
    });
    assert.equal(add1.status, 201);
    const add1Body = (await add1.json()) as { data: { addedCount: number } };
    assert.ok(add1Body.data.addedCount >= 25);

    // Tambah ulang Bab 1 -> harus idempoten (addedCount === 0)
    const add2 = await fetch(`${baseUrl}/api/v1/srs/decks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ source: "lesson", ref: "1" }),
    });
    assert.equal(add2.status, 201);
    const add2Body = (await add2.json()) as { data: { addedCount: number } };
    assert.equal(add2Body.data.addedCount, 0);

    // Cek GET /vocabulary?lesson=1 -> inSrsDeck === true
    const vocabRes = await fetch(`${baseUrl}/api/v1/vocabulary?lesson=1`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const vocabBody = (await vocabRes.json()) as {
      data: { inSrsDeck: boolean };
    };
    assert.equal(vocabBody.data.inSrsDeck, true);

    // Cek GET /srs/due -> dibatasi 5 kartu baru sesuai dailyNewCards
    const due1 = await fetch(`${baseUrl}/api/v1/srs/due`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(due1.status, 200);
    const due1Body = (await due1.json()) as {
      data: {
        dueReviewCount: number;
        newAvailableToday: number;
        cards: Array<{ cardId: number; isNew: boolean }>;
      };
    };
    assert.equal(due1Body.data.dueReviewCount, 0);
    assert.equal(due1Body.data.newAvailableToday, 5);
    assert.equal(due1Body.data.cards.length, 5);

    // Review 1 kartu dengan grade="good"
    const firstCardId = due1Body.data.cards[0]!.cardId;
    const revRes = await fetch(`${baseUrl}/api/v1/srs/reviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ cardId: firstCardId, grade: "good" }),
    });
    assert.equal(revRes.status, 200);
    const revBody = (await revRes.json()) as {
      data: { intervalDays: number; repetitions: number; easeFactor: number };
    };
    assert.equal(revBody.data.intervalDays, 1);
    assert.equal(revBody.data.repetitions, 1);
    assert.equal(revBody.data.easeFactor, 2.5);

    // Setelah mereview 1 kartu baru hari ini (WIB), sisa kuota kartu baru hari ini harus menjadi 4!
    const due2 = await fetch(`${baseUrl}/api/v1/srs/due`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const due2Body = (await due2.json()) as {
      data: { newAvailableToday: number; cards: unknown[] };
    };
    assert.equal(due2Body.data.newAvailableToday, 4);
    assert.equal(due2Body.data.cards.length, 4);
  });
});
