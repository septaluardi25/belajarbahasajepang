import type { SrsGrade } from "@samido/shared";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { calculateSm2Schedule, isSameWibDay } from "../lib/sm2";
import { safeLocalStorage } from "../lib/safe-storage";

export type LocalSrsItemType = "vocab" | "kanji" | "thematic";

export interface LocalSrsCard {
  cardId: number;
  cardKey: string;
  itemType: LocalSrsItemType;
  itemRef: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: string;
  firstReviewedAt: string | null;
  lastReviewedAt: string | null;
  createdAt: string;
}

export interface AddSrsCardEntry {
  cardKey: string;
  itemType: LocalSrsItemType;
  itemRef: string;
}

export interface SrsDueQueueResult {
  dueReviewCount: number;
  newAvailableToday: number;
  queue: LocalSrsCard[];
}

export interface SrsState {
  nextCardId: number;
  cards: Record<string, LocalSrsCard>;
  addDeckCards: (entries: readonly AddSrsCardEntry[]) => {
    addedCount: number;
    totalDeckCards: number;
  };
  reviewCard: (
    cardKeyOrId: string | number,
    grade: SrsGrade,
    now?: Date,
  ) => LocalSrsCard | null;
  getDueQueue: (dailyNewLimit: number, now?: Date) => SrsDueQueueResult;
}

export function selectDueQueueFromCards(
  cardsMap: Record<string, LocalSrsCard>,
  dailyNewLimit: number,
  now: Date = new Date(),
): SrsDueQueueResult {
  const nowMs = now.getTime();
  const allCards = Object.values(cardsMap);

  const dueReviewCards: LocalSrsCard[] = [];
  const newCards: LocalSrsCard[] = [];
  let reviewedNewToday = 0;

  for (const card of allCards) {
    if (card.firstReviewedAt === null) {
      newCards.push(card);
    } else {
      if (isSameWibDay(card.firstReviewedAt, now)) {
        reviewedNewToday++;
      }
      const dueMs = new Date(card.dueAt).getTime();
      if (!Number.isNaN(dueMs) && dueMs <= nowMs) {
        dueReviewCards.push(card);
      }
    }
  }

  dueReviewCards.sort(
    (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
  );
  newCards.sort((a, b) => a.cardId - b.cardId);

  const clampedLimit = Math.min(30, Math.max(5, Math.round(dailyNewLimit)));
  const remainingNewQuota = Math.max(0, clampedLimit - reviewedNewToday);
  const selectedNewCards = newCards.slice(0, remainingNewQuota);

  return {
    dueReviewCount: dueReviewCards.length,
    newAvailableToday: selectedNewCards.length,
    queue: [...dueReviewCards, ...selectedNewCards],
  };
}

export const useSrsStore = create<SrsState>()(
  persist(
    (set, get) => ({
      nextCardId: 1,
      cards: {},
      addDeckCards: (entries) => {
        const nowIso = new Date().toISOString();
        let addedCount = 0;
        let nextId = get().nextCardId;
        const nextCards = { ...get().cards };

        for (const entry of entries) {
          if (nextCards[entry.cardKey]) {
            continue;
          }
          nextCards[entry.cardKey] = {
            cardId: nextId,
            cardKey: entry.cardKey,
            itemType: entry.itemType,
            itemRef: entry.itemRef,
            easeFactor: 2.5,
            intervalDays: 0,
            repetitions: 0,
            dueAt: nowIso,
            firstReviewedAt: null,
            lastReviewedAt: null,
            createdAt: nowIso,
          };
          nextId++;
          addedCount++;
        }

        if (addedCount > 0) {
          set({
            nextCardId: nextId,
            cards: nextCards,
          });
        }

        return {
          addedCount,
          totalDeckCards: Object.keys(nextCards).length,
        };
      },
      reviewCard: (cardKeyOrId, grade, now = new Date()) => {
        const currentCards = get().cards;
        let target: LocalSrsCard | undefined;

        if (typeof cardKeyOrId === "string") {
          target = currentCards[cardKeyOrId];
        } else {
          target = Object.values(currentCards).find(
            (c) => c.cardId === cardKeyOrId,
          );
        }

        if (!target) {
          return null;
        }

        const schedule = calculateSm2Schedule({
          repetitions: target.repetitions,
          intervalDays: target.intervalDays,
          easeFactor: target.easeFactor,
          grade,
          now,
        });

        const nowIso = now.toISOString();
        const updated: LocalSrsCard = {
          ...target,
          repetitions: schedule.repetitions,
          intervalDays: schedule.intervalDays,
          easeFactor: schedule.easeFactor,
          dueAt: schedule.dueAt.toISOString(),
          firstReviewedAt: target.firstReviewedAt ?? nowIso,
          lastReviewedAt: nowIso,
        };

        set({
          cards: {
            ...currentCards,
            [target.cardKey]: updated,
          },
        });

        return updated;
      },
      getDueQueue: (dailyNewLimit, now = new Date()) =>
        selectDueQueueFromCards(get().cards, dailyNewLimit, now),
    }),
    {
      name: "samido_srs_v1",
      version: 1,
      storage: safeLocalStorage,
    },
  ),
);
