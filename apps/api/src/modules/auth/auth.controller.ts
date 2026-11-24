import type { NextFunction, Request, Response } from "express";
import type { LoginInput, RegisterInput } from "@samido/shared";
import { REFRESH_COOKIE_NAME } from "../../config/cookie";
import { AppError } from "../../lib/app-error";
import {
  clearRefreshTokenCookie,
  setRefreshTokenCookie,
} from "../../lib/tokens";
import {
  buildLoginRateLimitKey,
  loginRateLimitStore,
} from "../../middleware/rate-limit";
import {
  getCurrentUserProfile,
  loginUser,
  logoutUserSession,
  refreshUserSession,
  registerUser,
} from "./auth.service";

function getRefreshTokenFromCookie(req: Request): string | undefined {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const val = cookies?.[REFRESH_COOKIE_NAME];
  return typeof val === "string" && val.length > 0 ? val : undefined;
}

export async function handleRegister(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = req.body as RegisterInput;
    const session = await registerUser(input);
    setRefreshTokenCookie(res, session.refreshToken);

    res.status(201).json({
      data: {
        accessToken: session.accessToken,
        user: session.user,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function handleLogin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = req.body as LoginInput;
    const session = await loginUser(input);

    // Reset hitungan gagal login setelah berhasil masuk
    await loginRateLimitStore.resetKey(buildLoginRateLimitKey(req));
    setRefreshTokenCookie(res, session.refreshToken);

    res.status(200).json({
      data: {
        accessToken: session.accessToken,
        user: session.user,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function handleRefresh(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawCookie = getRefreshTokenFromCookie(req);
    const session = await refreshUserSession(rawCookie);
    setRefreshTokenCookie(res, session.refreshToken);

    res.status(200).json({
      data: {
        accessToken: session.accessToken,
        user: session.user,
      },
    });
  } catch (err) {
    clearRefreshTokenCookie(res);
    next(err);
  }
}

export async function handleLogout(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawCookie = getRefreshTokenFromCookie(req);
    await logoutUserSession(rawCookie);
    clearRefreshTokenCookie(res);

    res.status(200).json({
      data: {
        loggedOut: true,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function handleGetMe(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw AppError.unauthorized();
    }
    const profile = await getCurrentUserProfile(req.user.id);
    res.status(200).json({
      data: profile,
    });
  } catch (err) {
    next(err);
  }
}
