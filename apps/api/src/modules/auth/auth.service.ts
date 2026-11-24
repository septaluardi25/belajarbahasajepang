import bcrypt from "bcrypt";
import {
  ERROR_CODES,
  type LoginInput,
  type RegisterInput,
  type UserProfile,
} from "@samido/shared";
import { env } from "../../config/env";
import { withTransaction } from "../../db/tx";
import { AppError } from "../../lib/app-error";
import {
  hashRefreshToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../../lib/tokens";
import {
  createStudentUser,
  findRefreshTokenByHash,
  findUserById,
  findUserByUsername,
  insertRefreshToken,
  mapUserRowToProfile,
  revokeRefreshTokenByHash,
  revokeRefreshTokenById,
  revokeRefreshTokenFamily,
} from "./auth.repo";

// Hash dummy konstan untuk mencegah timing attack saat username tidak ditemukan
const DUMMY_BCRYPT_HASH =
  "$2b$12$KIX3K7c8p9T7v1O3X7k9Ve8z3W6Z9l1M4n7P0q3R6s9T2v5W8y1Z2";

export interface AuthSessionResult {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

export async function registerUser(
  input: RegisterInput,
): Promise<AuthSessionResult> {
  const existing = await findUserByUsername(input.username);
  if (existing) {
    throw AppError.conflict(
      ERROR_CODES.USERNAME_TAKEN,
      "Username sudah digunakan. Silakan pilih username lain.",
    );
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);

  const userId = await withTransaction(async (conn) => {
    const newUserId = await createStudentUser(conn, {
      username: input.username,
      passwordHash,
      displayName: input.displayName,
    });

    const refresh = signRefreshToken({ sub: newUserId });
    await insertRefreshToken(conn, {
      userId: newUserId,
      tokenHash: refresh.tokenHash,
      familyId: refresh.familyId,
      expiresAt: refresh.expiresAt,
    });

    return { newUserId, refreshToken: refresh.token };
  });

  const userRow = await findUserById(userId.newUserId);
  if (!userRow) {
    throw AppError.notFound("Akun pengguna gagal dimuat setelah registrasi.");
  }

  const user = mapUserRowToProfile(userRow);
  const accessToken = signAccessToken({ sub: user.id, role: user.role });

  return {
    accessToken,
    refreshToken: userId.refreshToken,
    user,
  };
}

export async function loginUser(
  input: LoginInput,
): Promise<AuthSessionResult> {
  const userRow = await findUserByUsername(input.username);

  if (!userRow) {
    await bcrypt.compare(input.password, DUMMY_BCRYPT_HASH);
    throw AppError.unauthorized(
      "Username atau password salah",
      ERROR_CODES.INVALID_CREDENTIALS,
    );
  }

  const passwordValid = await bcrypt.compare(
    input.password,
    userRow.password_hash,
  );
  if (!passwordValid) {
    throw AppError.unauthorized(
      "Username atau password salah",
      ERROR_CODES.INVALID_CREDENTIALS,
    );
  }

  const user = mapUserRowToProfile(userRow);
  const refresh = signRefreshToken({ sub: user.id });

  await withTransaction(async (conn) => {
    await insertRefreshToken(conn, {
      userId: user.id,
      tokenHash: refresh.tokenHash,
      familyId: refresh.familyId,
      expiresAt: refresh.expiresAt,
    });
  });

  const accessToken = signAccessToken({ sub: user.id, role: user.role });

  return {
    accessToken,
    refreshToken: refresh.token,
    user,
  };
}

export async function refreshUserSession(
  rawRefreshToken: string | undefined,
): Promise<AuthSessionResult> {
  if (!rawRefreshToken) {
    throw AppError.unauthorized();
  }

  const tokenHash = hashRefreshToken(rawRefreshToken);
  const storedToken = await findRefreshTokenByHash(tokenHash);

  if (!storedToken) {
    throw AppError.unauthorized();
  }

  // Deteksi pemakaian ulang refresh token yang sudah dicabut (token reuse detection)
  if (storedToken.revoked_at !== null) {
    await revokeRefreshTokenFamily(storedToken.family_id);
    throw AppError.unauthorized(
      "Sesi dicabut karena terdeteksi penggunaan ulang token lama.",
    );
  }

  // Verifikasi tanda tangan dan masa berlaku JWT
  const payload = verifyRefreshToken(rawRefreshToken);
  const expiresAtMs =
    storedToken.expires_at instanceof Date
      ? storedToken.expires_at.getTime()
      : new Date(String(storedToken.expires_at)).getTime();
  if (Number.isNaN(expiresAtMs) || expiresAtMs <= Date.now()) {
    await revokeRefreshTokenByHash(tokenHash);
    throw AppError.unauthorized();
  }

  const userRow = await findUserById(payload.sub);
  if (!userRow) {
    await revokeRefreshTokenFamily(storedToken.family_id);
    throw AppError.unauthorized();
  }

  const user = mapUserRowToProfile(userRow);
  const nextRefresh = signRefreshToken({
    sub: user.id,
    familyId: storedToken.family_id,
  });

  await withTransaction(async (conn) => {
    await revokeRefreshTokenById(conn, Number(storedToken.id));
    await insertRefreshToken(conn, {
      userId: user.id,
      tokenHash: nextRefresh.tokenHash,
      familyId: nextRefresh.familyId,
      expiresAt: nextRefresh.expiresAt,
    });
  });

  const accessToken = signAccessToken({ sub: user.id, role: user.role });

  return {
    accessToken,
    refreshToken: nextRefresh.token,
    user,
  };
}

export async function logoutUserSession(
  rawRefreshToken: string | undefined,
): Promise<void> {
  if (!rawRefreshToken) {
    return;
  }
  const tokenHash = hashRefreshToken(rawRefreshToken);
  await revokeRefreshTokenByHash(tokenHash);
}

export async function getCurrentUserProfile(
  userId: number,
): Promise<UserProfile> {
  const userRow = await findUserById(userId);
  if (!userRow) {
    throw AppError.unauthorized();
  }
  return mapUserRowToProfile(userRow);
}
