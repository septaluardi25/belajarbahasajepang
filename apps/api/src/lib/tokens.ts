import crypto from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import type { Response } from "express";
import type { UserRole } from "@samido/shared";
import { env } from "../config/env";
import {
  getRefreshCookieOptions,
  REFRESH_COOKIE_NAME,
} from "../config/cookie";
import { AppError } from "./app-error";

export interface AccessTokenPayload {
  sub: number;
  role: UserRole;
}

export interface RefreshTokenPayload {
  sub: number;
  familyId: string;
  jti: string;
}

function parseTtlToMs(ttl: string, fallbackMs: number): number {
  const match = /^(\d+)\s*([smhd])$/i.exec(ttl.trim());
  if (!match) {
    return fallbackMs;
  }
  const amount = Number(match[1]);
  const unit = (match[2] ?? "d").toLowerCase();
  switch (unit) {
    case "s":
      return amount * 1000;
    case "m":
      return amount * 60 * 1000;
    case "h":
      return amount * 60 * 60 * 1000;
    case "d":
      return amount * 24 * 60 * 60 * 1000;
    default:
      return fallbackMs;
  }
}

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function signAccessToken(payload: AccessTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_TTL as SignOptions["expiresIn"],
  };
  return jwt.sign(
    { sub: payload.sub, role: payload.role },
    env.JWT_ACCESS_SECRET,
    options,
  );
}

export function verifyAccessToken(rawToken: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(rawToken, env.JWT_ACCESS_SECRET);
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.sub !== "number" ||
      (decoded.role !== "student" && decoded.role !== "admin")
    ) {
      throw AppError.unauthorized();
    }
    return {
      sub: decoded.sub,
      role: decoded.role,
    };
  } catch {
    throw AppError.unauthorized();
  }
}

export function signRefreshToken(params: {
  sub: number;
  familyId?: string;
}): {
  token: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
} {
  const familyId = params.familyId ?? crypto.randomUUID();
  const jti = crypto.randomUUID();
  const ttlMs = parseTtlToMs(env.JWT_REFRESH_TTL, 7 * 24 * 60 * 60 * 1000);
  const expiresAt = new Date(Date.now() + ttlMs);

  const options: SignOptions = {
    expiresIn: env.JWT_REFRESH_TTL as SignOptions["expiresIn"],
  };

  const token = jwt.sign(
    { sub: params.sub, familyId, jti },
    env.JWT_REFRESH_SECRET,
    options,
  );

  return {
    token,
    tokenHash: hashRefreshToken(token),
    familyId,
    expiresAt,
  };
}

export function verifyRefreshToken(rawToken: string): RefreshTokenPayload {
  try {
    const decoded = jwt.verify(rawToken, env.JWT_REFRESH_SECRET);
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.sub !== "number" ||
      typeof decoded.familyId !== "string" ||
      typeof decoded.jti !== "string"
    ) {
      throw AppError.unauthorized();
    }
    return {
      sub: decoded.sub,
      familyId: decoded.familyId,
      jti: decoded.jti,
    };
  } catch {
    throw AppError.unauthorized();
  }
}

export function setRefreshTokenCookie(res: Response, rawToken: string): void {
  res.cookie(REFRESH_COOKIE_NAME, rawToken, getRefreshCookieOptions());
}

export function clearRefreshTokenCookie(res: Response): void {
  const opts = getRefreshCookieOptions();
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: opts.httpOnly,
    secure: opts.secure,
    sameSite: opts.sameSite,
    path: opts.path,
  });
}
