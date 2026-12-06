import type { QuizKind, StoredQuizQuestion } from "@samido/shared";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { LocalQuizSession } from "../lib/quiz-engine";
import { safeLocalStorage } from "../lib/safe-storage";

const MAX_STORED_SESSIONS = 200;

export interface QuizHistoryState {
  nextSessionId: number;
  sessions: LocalQuizSession[];
  createSession: (
    kind: QuizKind,
    config: Record<string, unknown>,
    questions: StoredQuizQuestion[],
  ) => number;
  recordAnswer: (
    sessionId: number,
    questionIndex: number,
    userAnswer: string,
    isCorrect: boolean,
  ) => { alreadyAnswered: boolean; isCorrect: boolean } | null;
  finishSession: (sessionId: number) => LocalQuizSession | null;
  getSessionById: (sessionId: number) => LocalQuizSession | undefined;
}

export const useQuizHistoryStore = create<QuizHistoryState>()(
  persist(
    (set, get) => ({
      nextSessionId: 1,
      sessions: [],
      createSession: (kind, config, questions) => {
        const sessionId = get().nextSessionId;
        const newSession: LocalQuizSession = {
          sessionId,
          kind,
          config,
          total: questions.length,
          correct: 0,
          startedAt: new Date().toISOString(),
          finishedAt: null,
          durationSeconds: null,
          questions,
          answers: {},
        };

        const nextSessions = [newSession, ...get().sessions].slice(
          0,
          MAX_STORED_SESSIONS,
        );

        set({
          nextSessionId: sessionId + 1,
          sessions: nextSessions,
        });

        return sessionId;
      },
      recordAnswer: (sessionId, questionIndex, userAnswer, isCorrect) => {
        const sessions = get().sessions;
        const idx = sessions.findIndex((s) => s.sessionId === sessionId);
        if (idx === -1) return null;

        const target = sessions[idx]!;
        const existing = target.answers[questionIndex];
        if (existing) {
          return {
            alreadyAnswered: true,
            isCorrect: existing.isCorrect,
          };
        }

        const nextAnswers = {
          ...target.answers,
          [questionIndex]: {
            questionIndex,
            userAnswer: userAnswer.trim(),
            isCorrect,
            answeredAt: new Date().toISOString(),
          },
        };

        const nextCorrect = Object.values(nextAnswers).filter(
          (a) => a.isCorrect,
        ).length;

        const updated: LocalQuizSession = {
          ...target,
          answers: nextAnswers,
          correct: nextCorrect,
        };

        const nextSessions = [...sessions];
        nextSessions[idx] = updated;
        set({ sessions: nextSessions });

        return {
          alreadyAnswered: false,
          isCorrect,
        };
      },
      finishSession: (sessionId) => {
        const sessions = get().sessions;
        const idx = sessions.findIndex((s) => s.sessionId === sessionId);
        if (idx === -1) return null;

        const target = sessions[idx]!;
        if (target.finishedAt !== null) {
          return target;
        }

        const now = new Date();
        const startedMs = new Date(target.startedAt).getTime();
        const durationSeconds = Number.isNaN(startedMs)
          ? 0
          : Math.max(0, Math.round((now.getTime() - startedMs) / 1000));
        const correct = Object.values(target.answers).filter(
          (a) => a.isCorrect,
        ).length;

        const updated: LocalQuizSession = {
          ...target,
          correct,
          durationSeconds,
          finishedAt: now.toISOString(),
        };

        const nextSessions = [...sessions];
        nextSessions[idx] = updated;
        set({ sessions: nextSessions });

        return updated;
      },
      getSessionById: (sessionId) =>
        get().sessions.find((s) => s.sessionId === sessionId),
    }),
    {
      name: "samido_quiz_history_v1",
      version: 1,
      storage: safeLocalStorage,
    },
  ),
);
