import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";
import type { UserProfile, UserRole } from "@samido/shared";
import { pool } from "../../db/pool";

export interface UserRow extends RowDataPacket {
  id: number;
  username: string;
  password_hash: string;
  display_name: string;
  role: UserRole;
  daily_new_cards: number;
  show_furigana: number;
  show_romaji: number;
}

export interface RefreshTokenRow extends RowDataPacket {
  id: number;
  user_id: number;
  token_hash: string;
  family_id: string;
  expires_at: Date | string;
  revoked_at: Date | string | null;
}

export function mapUserRowToProfile(row: UserRow): UserProfile {
  return {
    id: Number(row.id),
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    dailyNewCards: Number(row.daily_new_cards),
    showFurigana: Boolean(row.show_furigana),
    showRomaji: Boolean(row.show_romaji),
  };
}

export async function findUserByUsername(
  username: string,
): Promise<UserRow | null> {
  const [rows] = await pool.execute<UserRow[]>(
    `SELECT id, username, password_hash, display_name, role, daily_new_cards, show_furigana, show_romaji
     FROM users
     WHERE username = ?
     LIMIT 1`,
    [username],
  );
  return rows[0] ?? null;
}

export async function findUserById(id: number): Promise<UserRow | null> {
  const [rows] = await pool.execute<UserRow[]>(
    `SELECT id, username, password_hash, display_name, role, daily_new_cards, show_furigana, show_romaji
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function createStudentUser(
  conn: PoolConnection,
  params: {
    username: string;
    passwordHash: string;
    displayName: string;
  },
): Promise<number> {
  const [result] = await conn.execute<ResultSetHeader>(
    `INSERT INTO users (username, password_hash, display_name, role)
     VALUES (?, ?, ?, 'student')`,
    [params.username, params.passwordHash, params.displayName],
  );
  return Number(result.insertId);
}

export async function insertRefreshToken(
  conn: PoolConnection,
  params: {
    userId: number;
    tokenHash: string;
    familyId: string;
    expiresAt: Date;
  },
): Promise<void> {
  await conn.execute(
    `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
     VALUES (?, ?, ?, ?)`,
    [params.userId, params.tokenHash, params.familyId, params.expiresAt],
  );
}

export async function findRefreshTokenByHash(
  tokenHash: string,
): Promise<RefreshTokenRow | null> {
  const [rows] = await pool.execute<RefreshTokenRow[]>(
    `SELECT id, user_id, token_hash, family_id, expires_at, revoked_at
     FROM refresh_tokens
     WHERE token_hash = ?
     LIMIT 1`,
    [tokenHash],
  );
  return rows[0] ?? null;
}

export async function revokeRefreshTokenById(
  conn: PoolConnection,
  id: number,
): Promise<void> {
  await conn.execute(
    `UPDATE refresh_tokens
     SET revoked_at = UTC_TIMESTAMP()
     WHERE id = ? AND revoked_at IS NULL`,
    [id],
  );
}

export async function revokeRefreshTokenByHash(
  tokenHash: string,
): Promise<void> {
  await pool.execute(
    `UPDATE refresh_tokens
     SET revoked_at = UTC_TIMESTAMP()
     WHERE token_hash = ? AND revoked_at IS NULL`,
    [tokenHash],
  );
}

export async function revokeRefreshTokenFamily(
  familyId: string,
): Promise<void> {
  await pool.execute(
    `UPDATE refresh_tokens
     SET revoked_at = UTC_TIMESTAMP()
     WHERE family_id = ? AND revoked_at IS NULL`,
    [familyId],
  );
}
