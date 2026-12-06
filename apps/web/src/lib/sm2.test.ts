import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  type LocalSrsCard,
  selectDueQueueFromCards,
} from "../stores/srs.store";
import {
  calculateSm2Schedule,
  getTodayWibDateKey,
  isSameWibDay,
} from "./sm2";

describe("SM-2 SRS scheduler & WIB quota", () => {
  const fixedNow = new Date("2026-12-06T05:00:00.000Z"); // 12:00 WIB

  it("menghitung ulang jadwal saat again (q=0): reset repetitions=0, interval=1, EF turun", () => {
    const res = calculateSm2Schedule({
      repetitions: 3,
      intervalDays: 15,
      easeFactor: 2.5,
      grade: "again",
      now: fixedNow,
    });
    assert.equal(res.repetitions, 0);
    assert.equal(res.intervalDays, 1);
    assert.equal(res.easeFactor, 1.7);
    assert.equal(
      res.dueAt.toISOString(),
      new Date(fixedNow.getTime() + 86_400_000).toISOString(),
    );
  });

  it("menghitung interval bertahap rep 0 -> 1 -> 6 -> round(interval*EF) untuk hard/good/easy", () => {
    const firstGood = calculateSm2Schedule({
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      grade: "good",
      now: fixedNow,
    });
    assert.equal(firstGood.repetitions, 1);
    assert.equal(firstGood.intervalDays, 1);
    assert.equal(firstGood.easeFactor, 2.5);

    const secondGood = calculateSm2Schedule({
      repetitions: firstGood.repetitions,
      intervalDays: firstGood.intervalDays,
      easeFactor: firstGood.easeFactor,
      grade: "good",
      now: fixedNow,
    });
    assert.equal(secondGood.repetitions, 2);
    assert.equal(secondGood.intervalDays, 6);
    assert.equal(secondGood.easeFactor, 2.5);

    const thirdEasy = calculateSm2Schedule({
      repetitions: secondGood.repetitions,
      intervalDays: secondGood.intervalDays,
      easeFactor: secondGood.easeFactor,
      grade: "easy",
      now: fixedNow,
    });
    assert.equal(thirdEasy.repetitions, 3);
    assert.equal(thirdEasy.intervalDays, 15);
    assert.equal(thirdEasy.easeFactor, 2.6);

    const hardStep = calculateSm2Schedule({
      repetitions: 2,
      intervalDays: 6,
      easeFactor: 2.5,
      grade: "hard",
      now: fixedNow,
    });
    assert.equal(hardStep.repetitions, 3);
    assert.equal(hardStep.intervalDays, 15);
    assert.equal(hardStep.easeFactor, 2.36);
  });

  it("menjaga batas bawah easeFactor >= 1.30 meski terus dinilai again", () => {
    let ef = 1.5;
    for (let i = 0; i < 5; i++) {
      const res = calculateSm2Schedule({
        repetitions: 0,
        intervalDays: 1,
        easeFactor: ef,
        grade: "again",
        now: fixedNow,
      });
      ef = res.easeFactor;
      assert.ok(ef >= 1.3, `EF ${ef} tidak boleh kurang dari 1.30`);
    }
    assert.equal(ef, 1.3);
  });

  it("menghitung tanggal hari ini WIB (UTC+7) dan kuota kartu baru harian dengan akurat", () => {
    // 2026-12-06 17:30 UTC = 2026-12-07 00:30 WIB (sudah hari berikutnya di WIB!)
    const afterWibMidnight = new Date("2026-12-06T17:30:00.000Z");
    const beforeWibMidnight = new Date("2026-12-06T16:30:00.000Z"); // 23:30 WIB

    assert.equal(getTodayWibDateKey(beforeWibMidnight), "2026-12-06");
    assert.equal(getTodayWibDateKey(afterWibMidnight), "2026-12-07");
    assert.equal(
      isSameWibDay(beforeWibMidnight.toISOString(), afterWibMidnight),
      false,
    );

    const cards: Record<string, LocalSrsCard> = {
      // 1 kartu review jatuh tempo
      "vocab:1": {
        cardId: 1,
        cardKey: "vocab:1",
        itemType: "vocab",
        itemRef: "1",
        easeFactor: 2.5,
        intervalDays: 1,
        repetitions: 1,
        dueAt: "2026-12-06T00:00:00.000Z",
        firstReviewedAt: "2026-12-05T03:00:00.000Z",
        lastReviewedAt: "2026-12-05T03:00:00.000Z",
        createdAt: "2026-12-04T00:00:00.000Z",
      },
      // 2 kartu baru sudah direview hari ini (WIB 2026-12-07)
      "vocab:2": {
        cardId: 2,
        cardKey: "vocab:2",
        itemType: "vocab",
        itemRef: "2",
        easeFactor: 2.5,
        intervalDays: 1,
        repetitions: 1,
        dueAt: "2026-12-08T00:00:00.000Z",
        firstReviewedAt: "2026-12-06T17:10:00.000Z",
        lastReviewedAt: "2026-12-06T17:10:00.000Z",
        createdAt: "2026-12-04T00:00:00.000Z",
      },
      "vocab:3": {
        cardId: 3,
        cardKey: "vocab:3",
        itemType: "vocab",
        itemRef: "3",
        easeFactor: 2.5,
        intervalDays: 1,
        repetitions: 1,
        dueAt: "2026-12-08T00:00:00.000Z",
        firstReviewedAt: "2026-12-06T17:15:00.000Z",
        lastReviewedAt: "2026-12-06T17:15:00.000Z",
        createdAt: "2026-12-04T00:00:00.000Z",
      },
    };

    // Tambah 6 kartu baru yang belum pernah direview
    for (let i = 4; i <= 9; i++) {
      cards[`vocab:${i}`] = {
        cardId: i,
        cardKey: `vocab:${i}`,
        itemType: "vocab",
        itemRef: String(i),
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        dueAt: "2026-12-06T00:00:00.000Z",
        firstReviewedAt: null,
        lastReviewedAt: null,
        createdAt: "2026-12-06T00:00:00.000Z",
      };
    }

    // Batas 5 kartu baru/hari - 2 sudah dipakai hari ini = sisa 3 kartu baru + 1 ulangan = 4 kartu
    const queue = selectDueQueueFromCards(cards, 5, afterWibMidnight);
    assert.equal(queue.dueReviewCount, 1);
    assert.equal(queue.newAvailableToday, 3);
    assert.equal(queue.queue.length, 4);
    assert.equal(queue.queue[0]?.cardId, 1);
  });
});
