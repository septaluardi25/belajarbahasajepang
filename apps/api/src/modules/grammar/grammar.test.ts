import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { grammarContentBlockSchema } from "@samido/shared";

import { app } from "../../app";
import { pool } from "../../db/pool";

describe("Grammar Engine & Chapters 1-5 Endpoints (F7.1, F7.2, F7.3, F7.7)", () => {
  let server: Server;
  let baseUrl = "";
  const testUsername = `f7_gram_${Date.now().toString().slice(-8)}`;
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
        displayName: "F7 Grammar Tester",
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

  it("F7.2: grammarContentBlockSchema validates text, pattern, example (S-O-P), comparison, and conjugation-table blocks", () => {
    const blocks = [
      { type: "text", md: "Partikel **を** menandai objek langsung." },
      { type: "pattern", value: "KB (Objek) を KV (ます)" },
      {
        type: "example",
        jp: [
          { t: "{私|わたし}", role: "S" },
          { t: "は", role: "particle" },
          { t: "パン", role: "O" },
          { t: "を", role: "particle" },
          { t: "{食|た}べます", role: "P" },
        ],
        romaji: "watashi wa pan o tabemasu",
        id: [
          { t: "Saya", role: "S" },
          { t: "makan", role: "P" },
          { t: "roti", role: "O" },
        ],
      },
      {
        type: "comparison",
        title: "Perbedaan に vs で",
        leftLabel: "に",
        rightLabel: "で",
        rows: [{ left: "きょうとに います", right: "きょうとで はたらきます" }],
      },
      {
        type: "conjugation-table",
        word: "{食|た}べる",
        group: "Grup II",
        meaning_id: "makan",
        forms: {
          dictionary: "{食|た}べる",
          masu: "{食|た}べます",
          masen: "{食|た}べません",
          mashita: "{食|た}べました",
          masendeshita: "{食|た}べませんでした",
          te: "{食|た}べて",
          ta: "{食|た}べた",
        },
      },
    ];

    for (const block of blocks) {
      const parsed = grammarContentBlockSchema.safeParse(block);
      assert.equal(parsed.success, true);
    }
  });

  it("F7.3 & F7.7: GET /api/v1/grammar/lessons returns Chapters 1-5 and supports ?topic=particle", async () => {
    const res = await fetch(
      `${baseUrl}/api/v1/grammar/lessons?topic=particle`
    );
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: {
        lessons: Array<{
          chapter: number;
          slug: string;
          title: string;
          isCompleted: boolean;
        }>;
        points: Array<{
          id: number;
          chapter: number;
          topic: string;
          title: string;
        }>;
      };
    };

    assert.ok(body.data.lessons.length >= 5);
    assert.equal(body.data.lessons[0]?.chapter, 1);
    assert.equal(body.data.lessons[0]?.isCompleted, false);
    assert.ok(body.data.points.length >= 4);
    assert.ok(body.data.points.every((p) => p.topic === "particle"));
  });

  it("F7.3 & F7.7: GET /api/v1/grammar/lessons/1 returns full chapter with >= 3 S-O-P examples per point, and chapter 99 returns 404", async () => {
    const res = await fetch(`${baseUrl}/api/v1/grammar/lessons/1`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: {
        chapter: number;
        isCompleted: boolean;
        points: Array<{
          title: string;
          content: Array<{ type: string }>;
        }>;
      };
    };

    assert.equal(body.data.chapter, 1);
    assert.ok(body.data.points.length >= 2);
    for (const pt of body.data.points) {
      const examples = pt.content.filter((b) => b.type === "example");
      assert.ok(
        examples.length >= 3,
        `Poin "${pt.title}" harus memiliki >= 3 contoh kalimat S-O-P`
      );
    }

    const res404 = await fetch(`${baseUrl}/api/v1/grammar/lessons/99`);
    assert.equal(res404.status, 404);
  });

  it("F7.3 & F7.6: POST /api/v1/progress marks grammar_chapter completed and reflects in GET /grammar/lessons/1", async () => {
    const postRes = await fetch(`${baseUrl}/api/v1/progress`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        area: "grammar_chapter",
        refKey: "chapter:1",
        completed: true,
      }),
    });
    assert.equal(postRes.status, 200);

    const detailRes = await fetch(`${baseUrl}/api/v1/grammar/lessons/1`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(detailRes.status, 200);
    const detailBody = (await detailRes.json()) as {
      data: { isCompleted: boolean };
    };
    assert.equal(detailBody.data.isCompleted, true);
  });
});
