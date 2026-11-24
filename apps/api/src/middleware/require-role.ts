import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { UserRole } from "@samido/shared";
import { AppError } from "../lib/app-error";

export function requireRole(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(AppError.unauthorized());
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(AppError.forbidden());
      return;
    }

    next();
  };
}
