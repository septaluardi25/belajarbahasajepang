import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";

import { app } from "../../app";
import { pool } from "../../db/pool";

describe("Kana & Progress endpoints (F5.1 - F5.3)", () => {
  let server: Server;
  let baseUrl = "";
  const testUsername = `f5_kana_${Date.now().toString().slice(-8)}`;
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
        displayName: "F5 Kana Tester",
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

  it("GET /api/v1/kana?script=hiragana returns 46 gojuon + derivatives and empty completedRows for guest", async () => {
    const res = await fetch(`${baseUrl}/api/v1/kana?script=hiragana`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: {
        script: string;
        completedRows: string[];
        items: Array<{
          char: string;
          category: string;
          rowKey: string;
          colKey: string;
          romaji: string;
          counterpartChar: string | null;
        }>;
      };
    };

    assert.equal(body.data.script, "hiragana");
    assert.deepEqual(body.data.completedRows, []);
    const gojuon = body.data.items.filter((i) => i.category === "gojuon");
    assert.equal(gojuon.length, 46);
    const dakuten = body.data.items.filter((i) => i.category === "dakuten");
    assert.equal(dakuten.length, 20);
    const handakuten = body.data.items.filter((i) => i.category === "handakuten");
    assert.equal(handakuten.length, 5);
    const yoon = body.data.items.filter((i) => i.category === "yoon");
    assert.equal(yoon.length, 33);
    const sokuon = body.data.items.filter((i) => i.category === "sokuon");
    assert.equal(sokuon.length, 1);
  });

  it("GET /api/v1/kana?script=abc returns 400 VALIDATION_ERROR", async () => {
    const res = await fetch(`${baseUrl}/api/v1/kana?script=abc`);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, "VALIDATION_ERROR");
  });

  it("GET /api/v1/kana/katakana/%E3%82%B7 returns detail of シ with confusionNote and examples", async () => {
    const res = await fetch(`${baseUrl}/api/v1/kana/katakana/%E3%82%B7`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: {
        char: string;
        script: string;
        romaji: string;
        counterpartChar: string | null;
        confusionNote: string | null;
        examples: Array<{ word: string; romaji: string; meaningId: string }>;
      };
    };

    assert.equal(body.data.char, "シ");
    assert.equal(body.data.script, "katakana");
    assert.equal(body.data.romaji, "shi");
    assert.equal(body.data.counterpartChar, "し");
    assert.ok(body.data.confusionNote && body.data.confusionNote.includes("ツ"));
    assert.ok(body.data.examples.length >= 2);
  });

  it("POST /api/v1/progress persists kana_row and returns it in completedRows", async () => {
    const postRes = await fetch(`${baseUrl}/api/v1/progress`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        area: "kana_row",
        refKey: "hiragana:ka",
        completed: true,
      }),
    });
    assert.equal(postRes.status, 200);
    const postBody = (await postRes.json()) as {
      data: { area: string; refKey: string; completed: boolean };
    };
    assert.equal(postBody.data.area, "kana_row");
    assert.equal(postBody.data.refKey, "hiragana:ka");
    assert.equal(postBody.data.completed, true);

    // Verify GET /api/v1/kana?script=hiragana with auth token includes "ka" in completedRows
    const getRes = await fetch(`${baseUrl}/api/v1/kana?script=hiragana`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    assert.equal(getRes.status, 200);
    const getBody = (await getRes.json()) as {
      data: { completedRows: string[] };
    };
    assert.ok(getBody.data.completedRows.includes("ka"));
  });
});
