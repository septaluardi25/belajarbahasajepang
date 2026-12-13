import type { KanaScript } from "@samido/shared";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { safeLocalStorage } from "../lib/safe-storage";

export interface ProgressState {
  completedKanaRows: string[];
  completedGrammarChapters: number[];
  completedThematicSlugs: string[];
  toggleKanaRow: (
    script: KanaScript,
    rowKey: string,
    completed: boolean,
  ) => void;
  toggleGrammarChapter: (chapter: number, completed: boolean) => void;
  toggleThematicLesson: (slug: string, completed: boolean) => void;
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      completedKanaRows: [],
      completedGrammarChapters: [],
      completedThematicSlugs: [],
      toggleKanaRow: (script, rowKey, completed) =>
        set((state) => {
          const refKey = `${script}:${rowKey}`;
          const next = new Set(state.completedKanaRows);
          if (completed) {
            next.add(refKey);
          } else {
            next.delete(refKey);
          }
          return { completedKanaRows: Array.from(next) };
        }),
      toggleGrammarChapter: (chapter, completed) =>
        set((state) => {
          if (!Number.isInteger(chapter) || chapter < 1 || chapter > 25) {
            return state;
          }
          const next = new Set(state.completedGrammarChapters);
          if (completed) {
            next.add(chapter);
          } else {
            next.delete(chapter);
          }
          return {
            completedGrammarChapters: Array.from(next).sort((a, b) => a - b),
          };
        }),
      toggleThematicLesson: (slug, completed) =>
        set((state) => {
          if (!/^[a-z0-9-]+$/.test(slug)) {
            return state;
          }
          const next = new Set(state.completedThematicSlugs ?? []);
          if (completed) {
            next.add(slug);
          } else {
            next.delete(slug);
          }
          return {
            completedThematicSlugs: Array.from(next).sort(),
          };
        }),
    }),
    {
      name: "samido_progress_v1",
      version: 1,
      storage: safeLocalStorage,
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<ProgressState> | undefined) ?? {};
        return {
          ...currentState,
          ...persisted,
          completedKanaRows: Array.isArray(persisted.completedKanaRows)
            ? persisted.completedKanaRows
            : currentState.completedKanaRows,
          completedGrammarChapters: Array.isArray(
            persisted.completedGrammarChapters,
          )
            ? persisted.completedGrammarChapters
            : currentState.completedGrammarChapters,
          completedThematicSlugs: Array.isArray(
            persisted.completedThematicSlugs,
          )
            ? persisted.completedThematicSlugs
            : currentState.completedThematicSlugs,
        };
      },
    },
  ),
);
