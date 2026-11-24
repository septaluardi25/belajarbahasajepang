import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  loginSchema,
  registerSchema,
  updateSettingsSchema,
  usernameSchema,
} from "@samido/shared";
import {
  hashRefreshToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "./tokens";

describe("auth schemas & JWT tokens (F3.2, F3.3 & ISS-01)", () => {
  it("usernameSchema menerima huruf kecil/angka/underscore (3..30) dengan lowercase otomatis dan menolak format ilegal", () => {
    const normalized = usernameSchema.safeParse("  Budi_N5 ");
    assert.equal(normalized.success, true);
    if (normalized.success) {
      assert.equal(normalized.data, "budi_n5");
    }

    assert.equal(usernameSchema.safeParse("admin").success, true);
    assert.equal(usernameSchema.safeParse("ab").success, false);
    assert.equal(usernameSchema.safeParse("rina@mail.com").success, false);
    assert.equal(usernameSchema.safeParse("rina n5").success, false);
    assert.equal(usernameSchema.safeParse("a".repeat(31)).success, false);

    const loginParsed = loginSchema.safeParse({
      username: "  Admin ",
      password: "password_valid",
    });
    assert.equal(loginParsed.success, true);
    if (loginParsed.success) {
      assert.equal(loginParsed.data.username, "admin");
    }
  });

  it("registerSchema menolak password < 8 karakter dan updateSettingsSchema menolak dailyNewCards di luar 5..30", () => {
    const shortPass = registerSchema.safeParse({
      displayName: "Rina",
      username: "rina_n5",
      password: "1234567",
    });
    assert.equal(shortPass.success, false);

    const outOfRangeHigh = updateSettingsSchema.safeParse({
      dailyNewCards: 100,
    });
    assert.equal(outOfRangeHigh.success, false);

    const outOfRangeLow = updateSettingsSchema.safeParse({
      dailyNewCards: 2,
    });
    assert.equal(outOfRangeLow.success, false);

    const emptySettings = updateSettingsSchema.safeParse({});
    assert.equal(emptySettings.success, false);

    const validSettings = updateSettingsSchema.safeParse({
      dailyNewCards: 15,
      showFurigana: true,
    });
    assert.equal(validSettings.success, true);
  });

  it("sign/verify JWT access & refresh token menggunakan secret terpisah dan menghasilkan SHA-256 64 karakter hex", () => {
    const accessToken = signAccessToken({ sub: 42, role: "student" });
    const verifiedAccess = verifyAccessToken(accessToken);
    assert.equal(verifiedAccess.sub, 42);
    assert.equal(verifiedAccess.role, "student");

    const refresh = signRefreshToken({ sub: 42 });
    assert.equal(refresh.tokenHash.length, 64);
    assert.match(refresh.tokenHash, /^[0-9a-f]{64}$/);
    assert.equal(hashRefreshToken(refresh.token), refresh.tokenHash);

    const verifiedRefresh = verifyRefreshToken(refresh.token);
    assert.equal(verifiedRefresh.sub, 42);
    assert.equal(verifiedRefresh.familyId, refresh.familyId);

    // Access token tidak boleh bisa diverifikasi sebagai refresh token
    assert.throws(() => verifyRefreshToken(accessToken));
  });
});
