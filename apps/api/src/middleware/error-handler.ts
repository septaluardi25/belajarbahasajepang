import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { ERROR_CODES, type ApiErrorResponse } from "@samido/shared";
import { AppError } from "../lib/app-error";
import { logger } from "../lib/logger";
import { env } from "../config/env";

export function buildErrorResponse(
  err: unknown,
  nodeEnv: string = env.NODE_ENV,
): { statusCode: number; body: ApiErrorResponse } {
  if (err instanceof AppError) {
    const body: ApiErrorResponse = {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details && err.details.length > 0
          ? { details: err.details }
          : {}),
      },
    };
    return { statusCode: err.statusCode, body };
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join(".") || "input",
      message: issue.message,
    }));
    return {
      statusCode: 400,
      body: {
        error: {
          code: ERROR_CODES.VALIDATION_ERROR,
          message: "Input tidak valid.",
          details,
        },
      },
    };
  }

  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: unknown }).status === 400
  ) {
    return {
      statusCode: 400,
      body: {
        error: {
          code: ERROR_CODES.VALIDATION_ERROR,
          message: "Format JSON pada body request tidak valid.",
        },
      },
    };
  }

  const isProduction = nodeEnv === "production";
  const fallbackMessage =
    !isProduction && err instanceof Error
      ? err.message
      : "Terjadi kesalahan pada server.";

  return {
    statusCode: 500,
    body: {
      error: {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: fallbackMessage,
      },
    },
  };
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const { statusCode, body } = buildErrorResponse(err, env.NODE_ENV);

  if (statusCode >= 500) {
    logger.error("Unhandled server error", {
      method: req.method,
      path: req.originalUrl,
      error: err,
    });
  }

  res.status(statusCode).json(body);
}
