import { z } from "zod";
import { USER_ROLES } from "../constants/index";

export const USERNAME_REGEX = /^[a-z0-9_]+$/;

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username minimal 3 karakter")
  .max(30, "Username maksimal 30 karakter")
  .regex(
    USERNAME_REGEX,
    "Username hanya boleh huruf kecil, angka, dan underscore (_)",
  );

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Nama tampilan minimal 2 karakter")
    .max(100, "Nama tampilan maksimal 100 karakter"),
  username: usernameSchema,
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(72, "Password maksimal 72 karakter"),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Username wajib diisi")
    .max(30, "Username maksimal 30 karakter"),
  password: z
    .string()
    .min(1, "Password wajib diisi")
    .max(72),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const updateSettingsSchema = z
  .object({
    dailyNewCards: z
      .number()
      .int("Harus berupa bilangan bulat")
      .min(5, "Minimal 5 kartu baru per hari")
      .max(30, "Maksimal 30 kartu baru per hari")
      .optional(),
    showFurigana: z.boolean().optional(),
    showRomaji: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.dailyNewCards !== undefined ||
      data.showFurigana !== undefined ||
      data.showRomaji !== undefined,
    {
      message: "Minimal satu pengaturan harus dikirim",
    },
  );

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

export const userProfileSchema = z.object({
  id: z.number().int().positive(),
  username: usernameSchema,
  displayName: z.string(),
  role: z.enum(USER_ROLES),
  dailyNewCards: z.number().int().min(5).max(30),
  showFurigana: z.boolean(),
  showRomaji: z.boolean(),
});

export type UserProfile = z.infer<typeof userProfileSchema>;

export const authSuccessResponseSchema = z.object({
  data: z.object({
    accessToken: z.string().min(1),
    user: userProfileSchema,
  }),
});

export type AuthSuccessResponse = z.infer<typeof authSuccessResponseSchema>;
