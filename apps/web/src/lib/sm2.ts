import type { SrsGrade } from "@samido/shared";

export const SRS_GRADE_QUALITY: Record<SrsGrade, number> = {
  again: 0,
  hard: 3,
  good: 4,
  easy: 5,
};

export interface Sm2Input {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  grade: SrsGrade;
  now?: Date;
}

export interface Sm2Result {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: Date;
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Mengembalikan kunci tanggal zona WIB (UTC+7) berformat YYYY-MM-DD
 * agar batas kuota kartu baru harian konsisten di seluruh browser pengguna.
 */
export function getTodayWibDateKey(now: Date = new Date()): string {
  const wibDate = new Date(now.getTime() + WIB_OFFSET_MS);
  const year = wibDate.getUTCFullYear();
  const month = String(wibDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(wibDate.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Memeriksa apakah suatu timestamp ISO berada pada tanggal WIB (UTC+7)
 * yang sama dengan waktu acuan `now`.
 */
export function isSameWibDay(
  isoTimestamp: string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!isoTimestamp) return false;
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return false;
  return getTodayWibDateKey(parsed) === getTodayWibDateKey(now);
}

/**
 * Menghitung jadwal review SM-2 sesuai spesifikasi:
 * - again (q=0): repetitions=0, interval=1
 * - hard (q=3), good (q=4), easy (q=5):
 *   rep=0 -> interval=1; rep=1 -> interval=6; rep>=2 -> ROUND(interval * EF); rep=rep+1
 * - EF = MAX(1.30, ROUND(EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)), 2))
 */
export function calculateSm2Schedule(input: Sm2Input): Sm2Result {
  const q = SRS_GRADE_QUALITY[input.grade];
  const prevRep = Math.max(0, Math.floor(input.repetitions));
  const prevInterval = Math.max(0, Math.floor(input.intervalDays));
  const prevEf = Number(input.easeFactor);

  let repetitions: number;
  let intervalDays: number;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (prevRep === 0) {
      intervalDays = 1;
    } else if (prevRep === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(prevInterval * prevEf);
    }
    repetitions = prevRep + 1;
  }

  const efDelta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
  const rawEf = Math.round((prevEf + efDelta) * 100) / 100;
  const easeFactor = Math.max(1.3, rawEf);

  const now = input.now ?? new Date();
  const dueAt = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);

  return {
    repetitions,
    intervalDays,
    easeFactor,
    dueAt,
  };
}

export const calculateSm2 = calculateSm2Schedule;
