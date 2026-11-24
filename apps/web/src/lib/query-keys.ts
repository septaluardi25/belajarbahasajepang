import type { KanaScript, GrammarTopic, KanjiGroup } from "@samido/shared";

export const queryKeys = {
  health: ["health"] as const,
  me: ["auth", "me"] as const,
  kana: {
    list: (script: KanaScript) => ["kana", script] as const,
    detail: (script: KanaScript, char: string) =>
      ["kana", script, char] as const,
  },
  grammar: {
    lessons: (topic?: GrammarTopic) =>
      ["grammar", "lessons", topic ?? "all"] as const,
    detail: (chapter: number) => ["grammar", "lessons", chapter] as const,
  },
  vocabulary: {
    chapter: (lesson: number) => ["vocabulary", lesson] as const,
  },
  kanji: {
    list: (group?: KanjiGroup) => ["kanji", group ?? "all"] as const,
    detail: (char: string) => ["kanji", "detail", char] as const,
  },
  srs: {
    due: ["srs", "due"] as const,
  },
  quizzes: {
    detail: (id: number) => ["quizzes", "detail", id] as const,
    history: (params: {
      kind?: string;
      page: number;
      pageSize: number;
      sort: string;
    }) => ["quizzes", "history", params] as const,
  },
  progress: {
    summary: ["progress", "summary"] as const,
  },
};
