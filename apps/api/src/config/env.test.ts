import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateEnv } from "./env";

const VALID_SAMPLE_ENV: Record<string, string> = {
  NODE_ENV: "development",
  PORT: "3000",
  DATABASE_URL: "mysql://user:change_me@localhost:3306/samido",
  DB_POOL_LIMIT: "3",
  JWT_ACCESS_SECRET: "access_secret_min_32_characters_long_123",
  JWT_REFRESH_SECRET: "refresh_secret_min_32_characters_long_456",
  JWT_ACCESS_TTL: "15m",
  JWT_REFRESH_TTL: "7d",
  BCRYPT_ROUNDS: "12",
  CORS_ORIGIN: "http://localhost:5173",
  ADMIN_USERNAME: "admin",
  ADMIN_PASSWORD: "change_me_admin_min_8_chars",
  ADMIN_DISPLAY_NAME: "Admin Samido",
};

describe("validateEnv (F2.2 & ISS-01)", () => {
  it("menerima seluruh variabel environment yang valid termasuk ADMIN_USERNAME", () => {
    const result = validateEnv(VALID_SAMPLE_ENV);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.PORT, 3000);
      assert.equal(result.data.DB_POOL_LIMIT, 3);
      assert.equal(result.data.BCRYPT_ROUNDS, 12);
      assert.equal(result.data.ADMIN_USERNAME, "admin");
    }
  });

  it("menolak ADMIN_USERNAME tidak valid (mengandung @, spasi, atau < 3 karakter)", () => {
    for (const badUsername of ["ab", "admin@local", "admin user", "admin-1"]) {
      const result = validateEnv({
        ...VALID_SAMPLE_ENV,
        ADMIN_USERNAME: badUsername,
      });
      assert.equal(result.ok, false);
      if (!result.ok) {
        assert.deepEqual(result.invalidVariables, ["ADMIN_USERNAME"]);
      }
    }
  });

  it("menolak variabel wajib yang kosong dan hanya melaporkan nama variabel tanpa membocorkan nilai secret", () => {
    const secretMarker = "SECRET_VAL_999";
    const brokenEnv: Record<string, string | undefined> = {
      ...VALID_SAMPLE_ENV,
      DATABASE_URL: "",
      JWT_ACCESS_SECRET: "short_" + secretMarker,
    };

    const result = validateEnv(brokenEnv);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.deepEqual(result.invalidVariables, [
        "DATABASE_URL",
        "JWT_ACCESS_SECRET",
      ]);
      assert.equal(result.errorMessage.includes("DATABASE_URL"), true);
      assert.equal(result.errorMessage.includes("JWT_ACCESS_SECRET"), true);
      assert.equal(result.errorMessage.includes(secretMarker), false);
    }
  });
});
