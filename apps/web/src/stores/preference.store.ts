import { create } from "zustand";
import { persist } from "zustand/middleware";
import { safeLocalStorage } from "../lib/safe-storage";
import type { ThemeMode } from "../lib/theme";

export interface PreferenceState {
  showFurigana: boolean;
  showRomaji: boolean;
  dailyNewCards: number;
  theme: ThemeMode;
  setShowFurigana: (show: boolean) => void;
  setShowRomaji: (show: boolean) => void;
  setDailyNewCards: (count: number) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

function clampDailyNewCards(count: number): number {
  if (!Number.isFinite(count)) return 10;
  return Math.min(30, Math.max(5, Math.round(count)));
}

/**
 * Menyimpan preferensi tampilan, tema (light/dark), & target belajar lokal di browser.
 */
export const usePreferenceStore = create<PreferenceState>()(
  persist(
    (set) => ({
      showFurigana: true,
      showRomaji: true,
      dailyNewCards: 10,
      theme: "light",
      setShowFurigana: (showFurigana) => set({ showFurigana }),
      setShowRomaji: (showRomaji) => set({ showRomaji }),
      setDailyNewCards: (dailyNewCards) =>
        set({ dailyNewCards: clampDailyNewCards(dailyNewCards) }),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({
          theme: state.theme === "dark" ? "light" : "dark",
        })),
    }),
    {
      name: "samido_ui_preferences",
      version: 1,
      storage: safeLocalStorage,
      merge: (persistedState, currentState) => {
        const persisted =
          (persistedState as Partial<PreferenceState> | undefined) ?? {};
        return {
          ...currentState,
          ...persisted,
          theme: persisted.theme === "dark" ? "dark" : "light",
        };
      },
    },
  ),
);
