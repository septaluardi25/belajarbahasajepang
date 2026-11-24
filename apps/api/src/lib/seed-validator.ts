import type { ZodType } from "zod";
import { AppError } from "./app-error";

export function validateSeedPayload<T>(
  seedName: string,
  schema: ZodType<T>,
  rawPayload: unknown,
): T {
  const parsed = schema.safeParse(rawPayload);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      path: `${seedName}.${issue.path.join(".")}`,
      message: issue.message,
    }));
    throw AppError.validation(
      details,
      `Validasi seed '${seedName}' gagal pada ${details.length} field.`,
    );
  }
  return parsed.data;
}
