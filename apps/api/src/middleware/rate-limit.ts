import rateLimit, {
  type ClientRateLimitInfo,
  type Store,
} from "express-rate-limit";
import type { Request } from "express";
import type { RowDataPacket } from "mysql2/promise";
import { ERROR_CODES } from "@samido/shared";
import { pool } from "../db/pool";
import { AppError } from "../lib/app-error";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;

export class MySqlRateLimitStore implements Store {
  private readonly windowMs: number;

  constructor(windowMs: number) {
    this.windowMs = windowMs;
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const windowSeconds = Math.ceil(this.windowMs / 1000);

    await pool.execute(
      `INSERT INTO rate_limits (\`key\`, hits, reset_at)
       VALUES (?, 1, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND))
       ON DUPLICATE KEY UPDATE
         hits = IF(reset_at <= UTC_TIMESTAMP(), 1, hits + 1),
         reset_at = IF(reset_at <= UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND), reset_at)`,
      [key, windowSeconds, windowSeconds],
    );

    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT hits, reset_at FROM rate_limits WHERE `key` = ? LIMIT 1",
      [key],
    );

    const row = rows[0];
    const totalHits = row ? Number(row.hits) : 1;
    const resetTime =
      row && row.reset_at
        ? row.reset_at instanceof Date
          ? row.reset_at
          : new Date(String(row.reset_at))
        : new Date(Date.now() + this.windowMs);

    return {
      totalHits,
      resetTime,
    };
  }

  async decrement(key: string): Promise<void> {
    await pool.execute(
      "UPDATE rate_limits SET hits = GREATEST(0, hits - 1) WHERE `key` = ?",
      [key],
    );
  }

  async resetKey(key: string): Promise<void> {
    await pool.execute("DELETE FROM rate_limits WHERE `key` = ?", [key]);
  }
}

export function buildLoginRateLimitKey(req: Request): string {
  const ip = req.ip || "unknown";
  const rawUsername =
    typeof req.body === "object" &&
    req.body !== null &&
    "username" in req.body &&
    typeof (req.body as { username?: unknown }).username === "string"
      ? (req.body as { username: string }).username.trim().toLowerCase()
      : "anonymous";
  return `login:${ip}:${rawUsername}`;
}

export const loginRateLimitStore = new MySqlRateLimitStore(LOGIN_WINDOW_MS);

export const loginRateLimiter = rateLimit({
  windowMs: LOGIN_WINDOW_MS,
  limit: LOGIN_MAX_ATTEMPTS,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  store: loginRateLimitStore,
  keyGenerator: (req) => buildLoginRateLimitKey(req),
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        ERROR_CODES.RATE_LIMITED,
        "Terlalu banyak percobaan login. Silakan coba kembali dalam 15 menit.",
      ),
    );
  },
});
