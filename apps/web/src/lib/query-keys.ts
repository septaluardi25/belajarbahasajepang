import type {
  GrammarTopic,
  KanaScript,
  KanjiGroup,
  ThematicGroup,
} from "@samido/shared";

export const queryKeys = {
  kana: {
    all: ["kana", "static"] as const,
    list: (script: KanaScript) => ["kana", script] as const,
    detail: (script: KanaScript, char: string) =>
      ["kana", script, char] as const,
  },
  grammar: {
    all: ["grammar", "static"] as const,
    lessons: (topic?: GrammarTopic) =>
      ["grammar", "lessons", topic ?? "all"] as const,
    detail: (chapter: number) => ["grammar", "lessons", chapter] as const,
  },
  vocabulary: {
    all: ["vocabulary", "static"] as const,
    chapter: (lesson: number) => ["vocabulary", lesson] as const,
  },
  thematic: {
    all: ["thematic", "static"] as const,
    list: (group?: ThematicGroup) => ["thematic", group ?? "all"] as const,
    detail: (slug: string) => ["thematic", "detail", slug] as const,
  },
  kanji: {
    all: ["kanji", "static"] as const,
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
