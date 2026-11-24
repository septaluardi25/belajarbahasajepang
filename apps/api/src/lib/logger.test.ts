import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatLogEntry,
  redactSensitive,
  REDACTED_PLACEHOLDER,
} from "./logger";

describe("logger credential redaction (F2.4)", () => {
  it("menyensor seluruh key sensitif pada level atas maupun objek bersarang", () => {
    const rawPayload = {
      username: "rina_n5",
      password: "plain_password_123",
      password_hash: "$2b$12$hashvalue",
      ADMIN_PASSWORD: "admin_secret_password",
      nested: {
        token: "raw_jwt_token",
        accessToken: "access_jwt_123",
        refreshToken: "refresh_jwt_456",
        headers: {
          authorization: "Bearer secret_token",
          cookie: "samido_rt=secret_cookie",
        },
        envDump: {
          DATABASE_URL: "mysql://root:my_secret_db_pass@localhost:3306/samido",
        },
      },
      items: [{ password: "array_item_password" }],
    };

    const redacted = redactSensitive(rawPayload) as Record<string, unknown>;
    assert.equal(redacted.username, "rina_n5");
    assert.equal(redacted.password, REDACTED_PLACEHOLDER);
    assert.equal(redacted.password_hash, REDACTED_PLACEHOLDER);
    assert.equal(redacted.ADMIN_PASSWORD, REDACTED_PLACEHOLDER);

    const nested = redacted.nested as Record<string, unknown>;
    assert.equal(nested.token, REDACTED_PLACEHOLDER);
    assert.equal(nested.accessToken, REDACTED_PLACEHOLDER);
    assert.equal(nested.refreshToken, REDACTED_PLACEHOLDER);

    const headers = nested.headers as Record<string, unknown>;
    assert.equal(headers.authorization, REDACTED_PLACEHOLDER);
    assert.equal(headers.cookie, REDACTED_PLACEHOLDER);

    const envDump = nested.envDump as Record<string, unknown>;
    assert.equal(envDump.DATABASE_URL, REDACTED_PLACEHOLDER);

    const serialized = formatLogEntry("info", "User login payload", rawPayload);
    assert.equal(serialized.includes("plain_password_123"), false);
    assert.equal(serialized.includes("$2b$12$hashvalue"), false);
    assert.equal(serialized.includes("admin_secret_password"), false);
    assert.equal(serialized.includes("raw_jwt_token"), false);
    assert.equal(serialized.includes("access_jwt_123"), false);
    assert.equal(serialized.includes("refresh_jwt_456"), false);
    assert.equal(serialized.includes("secret_token"), false);
    assert.equal(serialized.includes("secret_cookie"), false);
    assert.equal(serialized.includes("my_secret_db_pass"), false);
    assert.equal(serialized.includes("array_item_password"), false);
  });
});
