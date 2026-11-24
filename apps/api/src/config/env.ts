import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: z
      .string()
      .trim()
      .min(1)
      .refine((val) => val.startsWith("mysql://"), {
        message: "Format DATABASE_URL harus diawali mysql://",
      }),
    DB_POOL_LIMIT: z.coerce.number().int().min(1).max(20).default(3),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    JWT_ACCESS_TTL: z.string().trim().min(2).default("15m"),
    JWT_REFRESH_TTL: z.string().trim().min(2).default("7d"),
    BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
    CORS_ORIGIN: z.string().trim().min(1).default("http://localhost:5173"),
    ADMIN_USERNAME: z
      .string()
      .trim()
      .toLowerCase()
      .min(3)
      .max(30)
      .regex(/^[a-z0-9_]+$/),
    ADMIN_PASSWORD: z.string().min(8),
    ADMIN_DISPLAY_NAME: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .default("Admin Samido"),
  })
  .refine((data) => data.JWT_ACCESS_SECRET !== data.JWT_REFRESH_SECRET, {
    path: ["JWT_REFRESH_SECRET"],
    message: "JWT_REFRESH_SECRET harus berbeda dari JWT_ACCESS_SECRET",
  });

export type AppEnv = z.infer<typeof envSchema>;

export interface EnvValidationFailure {
  ok: false;
  invalidVariables: string[];
  errorMessage: string;
}

export interface EnvValidationSuccess {
  ok: true;
  data: AppEnv;
}

export type EnvValidationResult = EnvValidationSuccess | EnvValidationFailure;

/**
 * Memvalidasi objek environment menggunakan Zod.
 * Jika gagal, HANYA mengembalikan daftar nama variabel yang bermasalah tanpa nilai secret.
 */
export function validateEnv(
  source: Record<string, string | undefined>,
): EnvValidationResult {
  const parsed = envSchema.safeParse(source);

  if (parsed.success) {
    return {
      ok: true,
      data: parsed.data,
    };
  }

  const invalidVariables = Array.from(
    new Set(
      parsed.error.issues.map((issue) =>
        issue.path.length > 0 ? issue.path.join(".") : "UNKNOWN_ENV",
      ),
    ),
  );

  return {
    ok: false,
    invalidVariables,
    errorMessage: `[samido-api] Konfigurasi environment tidak valid atau belum lengkap pada variabel: ${invalidVariables.join(", ")}`,
  };
}

export function loadEnv(
  source: Record<string, string | undefined> = process.env,
): AppEnv {
  const result = validateEnv(source);

  if (!result.ok) {
    console.error(result.errorMessage);
    process.exit(1);
  }

  return result.data;
}

export const env: AppEnv = loadEnv();
