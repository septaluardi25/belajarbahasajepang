import type { UpdateSettingsInput, UserProfile } from "@samido/shared";
import { AppError } from "../../lib/app-error";
import { mapUserRowToProfile } from "../auth/auth.repo";
import { updateUserSettingsById } from "./users.repo";

export async function updateCurrentUserSettings(
  userId: number,
  input: UpdateSettingsInput,
): Promise<UserProfile> {
  const updatedRow = await updateUserSettingsById(userId, input);
  if (!updatedRow) {
    throw AppError.unauthorized();
  }
  return mapUserRowToProfile(updatedRow);
}
