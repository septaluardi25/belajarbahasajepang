import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { calculateSm2 } from "./sm2";

describe("Algoritma SRS SM-2 (F10.7 — DEVELOPMENT_PLAN.md §3.3.B)", () => {
  const fixedNow = new Date("2026-11-24T08:00:00.000Z");

  it("grade='good' (q=4): rep 0→1 (1 hari), rep 1→2 (6 hari), rep 2→3 (ROUND(6*EF)), EF tetap 2.50", () => {
    const r1 = calculateSm2({
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      grade: "good",
      now: fixedNow,
    });
    assert.equal(r1.repetitions, 1);
    assert.equal(r1.intervalDays, 1);
    assert.equal(r1.easeFactor, 2.5);
    assert.equal(r1.dueAt.toISOString(), "2026-11-25T08:00:00.000Z");

    const r2 = calculateSm2({
      repetitions: r1.repetitions,
      intervalDays: r1.intervalDays,
      easeFactor: r1.easeFactor,
      grade: "good",
      now: fixedNow,
    });
    assert.equal(r2.repetitions, 2);
    assert.equal(r2.intervalDays, 6);
    assert.equal(r2.easeFactor, 2.5);

    const r3 = calculateSm2({
      repetitions: r2.repetitions,
      intervalDays: r2.intervalDays,
      easeFactor: r2.easeFactor,
      grade: "good",
      now: fixedNow,
    });
    assert.equal(r3.repetitions, 3);
    assert.equal(r3.intervalDays, 15); // ROUND(6 * 2.5)
    assert.equal(r3.easeFactor, 2.5);
  });

  it("grade='easy' (q=5): menaikkan easeFactor sebesar +0.10", () => {
    const r = calculateSm2({
      repetitions: 2,
      intervalDays: 6,
      easeFactor: 2.5,
      grade: "easy",
      now: fixedNow,
    });
    assert.equal(r.repetitions, 3);
    assert.equal(r.intervalDays, 15);
    assert.equal(r.easeFactor, 2.6);
  });

  it("grade='hard' (q=3): melanjutkan repetisi namun menurunkan easeFactor sebesar -0.14", () => {
    const r = calculateSm2({
      repetitions: 1,
      intervalDays: 1,
      easeFactor: 2.5,
      grade: "hard",
      now: fixedNow,
    });
    assert.equal(r.repetitions, 2);
    assert.equal(r.intervalDays, 6);
    assert.equal(r.easeFactor, 2.36);
  });

  it("grade='again' (q=0): mereset repetitions ke 0, interval ke 1 hari, dan menjaga floor EF minimal 1.30", () => {
    const r = calculateSm2({
      repetitions: 4,
      intervalDays: 30,
      easeFactor: 1.5,
      grade: "again",
      now: fixedNow,
    });
    assert.equal(r.repetitions, 0);
    assert.equal(r.intervalDays, 1);
    // 1.5 + (0.1 - 5*(0.08 + 5*0.02)) = 1.5 + (0.1 - 0.9) = 0.7 -> clamped to 1.30
    assert.equal(r.easeFactor, 1.3);
  });
});
