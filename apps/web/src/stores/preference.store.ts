import { create } from "zustand";
import { persist } from "zustand/middleware";
import { safeLocalStorage } from "../lib/safe-storage";

export interface PreferenceState {
  showFurigana: boolean;
  showRomaji: boolean;
  dailyNewCards: number;
  setShowFurigana: (show: boolean) => void;
  setShowRomaji: (show: boolean) => void;
  setDailyNewCards: (count: number) => void;
}

function clampDailyNewCards(count: number): number {
  if (!Number.isFinite(count)) return 10;
  return Math.min(30, Math.max(5, Math.round(count)));
}

/**
 * Menyimpan preferensi tampilan & target belajar lokal di browser.
 */
export const usePreferenceStore = create<PreferenceState>()(
  persist(
    (set) => ({
      showFurigana: true,
      showRomaji: true,
      dailyNewCards: 10,
      setShowFurigana: (showFurigana) => set({ showFurigana }),
      setShowRomaji: (showRomaji) => set({ showRomaji }),
      setDailyNewCards: (dailyNewCards) =>
        set({ dailyNewCards: clampDailyNewCards(dailyNewCards) }),
    }),
    {
      name: "samido_ui_preferences",
      version: 1,
      storage: safeLocalStorage,
    },
  ),
);
