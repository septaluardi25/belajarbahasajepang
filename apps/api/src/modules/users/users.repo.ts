import type { UpdateSettingsInput } from "@samido/shared";
import { pool } from "../../db/pool";
import { findUserById, type UserRow } from "../auth/auth.repo";

export async function updateUserSettingsById(
  userId: number,
  input: UpdateSettingsInput,
): Promise<UserRow | null> {
  const fields: string[] = [];
  const values: Array<number> = [];

  if (input.dailyNewCards !== undefined) {
    fields.push("daily_new_cards = ?");
    values.push(input.dailyNewCards);
  }

  if (input.showFurigana !== undefined) {
    fields.push("show_furigana = ?");
    values.push(input.showFurigana ? 1 : 0);
  }

  if (input.showRomaji !== undefined) {
    fields.push("show_romaji = ?");
    values.push(input.showRomaji ? 1 : 0);
  }

  if (fields.length > 0) {
    values.push(userId);
    await pool.execute(
      `UPDATE users SET ${fields.join(", ")} WHERE id = ?`,
      values,
    );
  }

  return findUserById(userId);
}
