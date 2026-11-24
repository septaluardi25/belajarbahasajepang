import { create } from "zustand";

export interface ActiveQuizState {
  sessionId: number | null;
  currentIndex: number;
  setSessionId: (sessionId: number | null) => void;
  setCurrentIndex: (index: number) => void;
  resetQuiz: () => void;
}

export const useQuizStore = create<ActiveQuizState>((set) => ({
  sessionId: null,
  currentIndex: 0,
  setSessionId: (sessionId) => set({ sessionId, currentIndex: 0 }),
  setCurrentIndex: (currentIndex) => set({ currentIndex }),
  resetQuiz: () => set({ sessionId: null, currentIndex: 0 }),
}));
