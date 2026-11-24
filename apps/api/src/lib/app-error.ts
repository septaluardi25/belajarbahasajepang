import {
  ERROR_CODES,
  type ErrorCode,
  type ValidationIssueDetail,
} from "@samido/shared";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: ValidationIssueDetail[];

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: ValidationIssueDetail[],
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  static validation(
    details: ValidationIssueDetail[],
    message = "Input tidak valid.",
  ): AppError {
    return new AppError(400, ERROR_CODES.VALIDATION_ERROR, message, details);
  }

  static unauthorized(
    message = "Sesi tidak valid atau telah berakhir.",
    code: ErrorCode = ERROR_CODES.UNAUTHORIZED,
  ): AppError {
    return new AppError(401, code, message);
  }

  static forbidden(
    message = "Anda tidak memiliki akses ke sumber daya ini.",
  ): AppError {
    return new AppError(403, ERROR_CODES.FORBIDDEN, message);
  }

  static notFound(message = "Sumber daya tidak ditemukan."): AppError {
    return new AppError(404, ERROR_CODES.NOT_FOUND, message);
  }

  static conflict(code: ErrorCode, message: string): AppError {
    return new AppError(409, code, message);
  }
}
