import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import type { RowDataPacket } from "mysql2/promise";
import { ERROR_CODES } from "@samido/shared";
import { app } from "../../app";
import { env } from "../../config/env";
import { pool } from "../../db/pool";
import { requireAuth } from "../../middleware/require-auth";
import { requireRole } from "../../middleware/require-role";
import { authRouter } from "./auth.routes";

let server: http.Server;
let baseUrl = "";
const testUsername = `test_f3_${Date.now().toString().slice(-8)}`;
const testPassword = "PasswordValid123!";

function extractCookieValue(
  setCookieHeader: string | string[] | null,
  cookieName: string,
): string | null {
  if (!setCookieHeader) return null;
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : [setCookieHeader];
  for (const item of list) {
    const match = new RegExp(`${cookieName}=([^;]+)`).exec(item);
    if (match && match[1]) {
      return match[1];
    }
  }
  return null;
}

describe("Phase F3 & ISS-01 Username Auth & Session Security Integration", () => {
  before(async () => {
    // Route uji khusus pada authRouter untuk memverifikasi middleware requireRole('admin')
    authRouter.get(
      "/_test-admin-only",
      requireAuth,
      requireRole("admin"),
      (_req, res) => {
        res.status(200).json({ data: { adminAccess: true } });
      },
    );

    await pool.execute("DELETE FROM users WHERE username = ?", [testUsername]);
    await pool.execute("DELETE FROM rate_limits WHERE `key` LIKE ?", [
      `%${testUsername}%`,
    ]);

    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await pool.execute("DELETE FROM users WHERE username = ?", [testUsername]);
    await pool.execute("DELETE FROM rate_limits WHERE `key` LIKE ?", [
      `%${testUsername}%`,
    ]);
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    await pool.end();
  });

  it("Register student dengan username, cek hash bcrypt, duplikat case-insensitive 409 USERNAME_TAKEN, GET /auth/me, PATCH settings, & requireRole('admin') 403", async () => {
    // 1. Register user baru
    const regRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: "Rina Tester",
        username: testUsername,
        password: testPassword,
      }),
    });
    assert.equal(regRes.status, 201);

    const setCookie = regRes.headers.get("set-cookie") ?? "";
    assert.equal(setCookie.includes("samido_rt="), true);
    assert.equal(setCookie.includes("HttpOnly"), true);
    assert.equal(setCookie.includes("SameSite=Strict"), true);
    assert.equal(setCookie.includes("Path=/api/v1/auth"), true);

    const regBody = (await regRes.json()) as {
      data: {
        accessToken: string;
        user: {
          id: number;
          username: string;
          role: string;
          dailyNewCards: number;
          password_hash?: string;
        };
      };
    };
    assert.equal(regBody.data.user.username, testUsername);
    assert.equal(regBody.data.user.role, "student");
    assert.equal("password_hash" in regBody.data.user, false);

    // Verifikasi hash bcrypt di DB diawali $2
    const [dbRows] = await pool.execute<RowDataPacket[]>(
      "SELECT password_hash, role FROM users WHERE username = ?",
      [testUsername],
    );
    assert.equal(dbRows.length, 1);
    assert.equal(String(dbRows[0]?.password_hash).startsWith("$2"), true);
    assert.equal(dbRows[0]?.role, "student");

    // 2. Username duplikat (termasuk beda huruf besar) -> 409 USERNAME_TAKEN
    const dupRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: "Rina Duplikat",
        username: testUsername.toUpperCase(),
        password: testPassword,
      }),
    });
    assert.equal(dupRes.status, 409);
    const dupBody = (await dupRes.json()) as { error: { code: string } };
    assert.equal(dupBody.error.code, ERROR_CODES.USERNAME_TAKEN);

    // 3. GET /auth/me tanpa token -> 401; dengan token -> 200
    const meUnauth = await fetch(`${baseUrl}/api/v1/auth/me`);
    assert.equal(meUnauth.status, 401);

    const meAuth = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${regBody.data.accessToken}` },
    });
    assert.equal(meAuth.status, 200);

    // 4. PATCH /users/me/settings valid (200) & invalid (400)
    const patchInvalid = await fetch(`${baseUrl}/api/v1/users/me/settings`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${regBody.data.accessToken}`,
      },
      body: JSON.stringify({ dailyNewCards: 100 }),
    });
    assert.equal(patchInvalid.status, 400);

    const patchValid = await fetch(`${baseUrl}/api/v1/users/me/settings`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${regBody.data.accessToken}`,
      },
      body: JSON.stringify({ dailyNewCards: 20, showRomaji: false }),
    });
    assert.equal(patchValid.status, 200);
    const patchBody = (await patchValid.json()) as {
      data: { dailyNewCards: number; showRomaji: boolean; role: string };
    };
    assert.equal(patchBody.data.dailyNewCards, 20);
    assert.equal(patchBody.data.showRomaji, false);
    assert.equal(patchBody.data.role, "student");

    // 5. requireRole('admin') menolak student dengan 403 FORBIDDEN
    const adminCheckStudent = await fetch(
      `${baseUrl}/api/v1/auth/_test-admin-only`,
      {
        headers: { Authorization: `Bearer ${regBody.data.accessToken}` },
      },
    );
    assert.equal(adminCheckStudent.status, 403);
  });

  it("Rotasi refresh token, deteksi reuse token lama (mencabut seluruh family), dan logout", async () => {
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: testUsername, password: testPassword }),
    });
    assert.equal(loginRes.status, 200);
    const cookie1 = extractCookieValue(
      loginRes.headers.get("set-cookie"),
      "samido_rt",
    );
    assert.ok(cookie1);

    // Rotasi ke-1 dengan cookie1 -> sukses & menerbitkan cookie2
    const refresh1 = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { Cookie: `samido_rt=${cookie1}` },
    });
    assert.equal(refresh1.status, 200);
    const cookie2 = extractCookieValue(
      refresh1.headers.get("set-cookie"),
      "samido_rt",
    );
    assert.ok(cookie2);
    assert.notEqual(cookie1, cookie2);

    // Pemakaian ulang cookie1 yang sudah dirotasi -> 401 & mencabut seluruh family (termasuk cookie2!)
    const reuseAttempt = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { Cookie: `samido_rt=${cookie1}` },
    });
    assert.equal(reuseAttempt.status, 401);

    // Karena family dicabut, cookie2 juga harus ditolak dengan 401
    const familyRevokedCheck = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { Cookie: `samido_rt=${cookie2}` },
    });
    assert.equal(familyRevokedCheck.status, 401);

    // Login baru lalu logout -> cookie dicabut
    const loginAgain = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: testUsername, password: testPassword }),
    });
    const cookie3 = extractCookieValue(
      loginAgain.headers.get("set-cookie"),
      "samido_rt",
    );
    assert.ok(cookie3);

    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: "POST",
      headers: { Cookie: `samido_rt=${cookie3}` },
    });
    assert.equal(logoutRes.status, 200);

    const refreshAfterLogout = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { Cookie: `samido_rt=${cookie3}` },
    });
    assert.equal(refreshAfterLogout.status, 401);
  });

  it("Rate limiter login di MySQL membatasi maksimal 5 gagal per IP+username dan percobaan ke-6 mengembalikan 429 RATE_LIMITED", async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      const failRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: testUsername,
          password: "WrongPassword999!",
        }),
      });
      assert.equal(failRes.status, 401);
      const failBody = (await failRes.json()) as {
        error: { code: string; message: string };
      };
      assert.equal(failBody.error.code, ERROR_CODES.INVALID_CREDENTIALS);
      assert.equal(failBody.error.message, "Username atau password salah");
    }

    // Percobaan ke-6 -> 429 RATE_LIMITED
    const sixthRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: testUsername,
        password: "WrongPassword999!",
      }),
    });
    assert.equal(sixthRes.status, 429);
    const sixthBody = (await sixthRes.json()) as {
      error: { code: string };
    };
    assert.equal(sixthBody.error.code, ERROR_CODES.RATE_LIMITED);
  });

  it("Tepat 1 akun admin hasil db:seed ada di DB, dapat login dengan ADMIN_USERNAME, dan lolos requireRole('admin')", async () => {
    const [adminRows] = await pool.execute<RowDataPacket[]>(
      "SELECT username, role FROM users WHERE role = 'admin'",
    );
    assert.equal(adminRows.length, 1);
    assert.equal(adminRows[0]?.username, env.ADMIN_USERNAME);

    const adminLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: env.ADMIN_USERNAME,
        password: env.ADMIN_PASSWORD,
      }),
    });
    assert.equal(adminLoginRes.status, 200);

    const adminBody = (await adminLoginRes.json()) as {
      data: {
        accessToken: string;
        user: { username: string; role: string };
      };
    };
    assert.equal(adminBody.data.user.username, env.ADMIN_USERNAME);
    assert.equal(adminBody.data.user.role, "admin");

    const adminOnlyRes = await fetch(
      `${baseUrl}/api/v1/auth/_test-admin-only`,
      {
        headers: { Authorization: `Bearer ${adminBody.data.accessToken}` },
      },
    );
    assert.equal(adminOnlyRes.status, 200);
  });
});
