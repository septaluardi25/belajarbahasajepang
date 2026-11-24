import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType } from "zod";
import type { ValidationIssueDetail } from "@samido/shared";
import { AppError } from "../lib/app-error";

export interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const details: ValidationIssueDetail[] = [];

    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          details.push({
            path: issue.path.join(".") || "params",
            message: issue.message,
          });
        }
      } else {
        req.params = parsed.data as Request["params"];
      }
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          details.push({
            path: issue.path.join(".") || "query",
            message: issue.message,
          });
        }
      }
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          details.push({
            path: issue.path.join(".") || "body",
            message: issue.message,
          });
        }
      } else {
        req.body = parsed.data;
      }
    }

    if (details.length > 0) {
      next(AppError.validation(details));
      return;
    }

    next();
  };
}
