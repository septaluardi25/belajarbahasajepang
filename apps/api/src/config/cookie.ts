import type { CookieOptions } from "express";
import { env } from "./env";

export const REFRESH_COOKIE_NAME = "samido_rt";

export function getRefreshCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/v1/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}
