import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { ERROR_CODES } from "@samido/shared";
import { buildErrorResponse } from "./error-handler";
import { validateSeedPayload } from "../lib/seed-validator";
import { AppError } from "../lib/app-error";

describe("errorHandler & seedValidator (F2.6 & F2.8)", () => {
  it("mengembalikan format 400 VALIDATION_ERROR beserta details untuk AppError.validation", () => {
    const err = AppError.validation([
      { path: "username", message: "Format username tidak valid" },
    ]);
    const response = buildErrorResponse(err, "development");

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.error.code, ERROR_CODES.VALIDATION_ERROR);
    assert.deepEqual(response.body.error.details, [
      { path: "username", message: "Format username tidak valid" },
    ]);
  });

  it("menyembunyikan pesan internal & stack trace untuk error 500 saat NODE_ENV=production", () => {
    const internalSqlError = new Error(
      "ER_ACCESS_DENIED_ERROR: sensitif stack atau query internal",
    );
    const prodResponse = buildErrorResponse(internalSqlError, "production");

    assert.equal(prodResponse.statusCode, 500);
    assert.equal(prodResponse.body.error.code, ERROR_CODES.INTERNAL_ERROR);
    assert.equal(
      prodResponse.body.error.message,
      "Terjadi kesalahan pada server.",
    );
    assert.equal("stack" in prodResponse.body.error, false);
  });

  it("validateSeedPayload menolak data seed yang tidak sesuai skema Zod sebelum menyentuh database", () => {
    const sampleSeedSchema = z.array(
      z.object({
        char: z.string().min(1),
        romaji: z.string().min(1),
      }),
    );

    const valid = validateSeedPayload("kana", sampleSeedSchema, [
      { char: "あ", romaji: "a" },
    ]);
    assert.equal(valid.length, 1);

    assert.throws(
      () =>
        validateSeedPayload("kana", sampleSeedSchema, [
          { char: "あ", romaji: "" },
        ]),
      (err: unknown) =>
        err instanceof AppError &&
        err.statusCode === 400 &&
        err.code === ERROR_CODES.VALIDATION_ERROR,
    );
  });
});
