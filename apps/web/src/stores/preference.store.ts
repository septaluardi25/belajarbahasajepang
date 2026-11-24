import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface PreferenceState {
  showFurigana: boolean;
  showRomaji: boolean;
  dailyNewCards: number;
  setShowFurigana: (show: boolean) => void;
  setShowRomaji: (show: boolean) => void;
  setDailyNewCards: (count: number) => void;
}

/**
 * Hanya menyimpan preferensi tampilan non-sensitif (furigana/romaji).
 * Tidak pernah menyimpan token atau data akun sensitif.
 */
export const usePreferenceStore = create<PreferenceState>()(
  persist(
    (set) => ({
      showFurigana: true,
      showRomaji: true,
      dailyNewCards: 10,
      setShowFurigana: (showFurigana) => set({ showFurigana }),
      setShowRomaji: (showRomaji) => set({ showRomaji }),
      setDailyNewCards: (dailyNewCards) => set({ dailyNewCards }),
    }),
    {
      name: "samido_ui_preferences",
    },
  ),
);
