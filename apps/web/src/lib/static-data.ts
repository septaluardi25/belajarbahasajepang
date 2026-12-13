import type {
  GrammarLessonSeedItem,
  GrammarQuestionSeedItem,
  KanaSeedItem,
  KanaWordSeedItem,
  KanjiSeedItem,
  ThematicLessonSeed,
  VocabularySeedItem,
} from "@samido/shared";

export interface StaticKanaItem extends KanaSeedItem {
  id: number;
}

export interface StaticKanaWordItem extends KanaWordSeedItem {
  id: number;
}

export type StaticGrammarQuestionItem = GrammarQuestionSeedItem & {
  id: number;
};

export interface StaticVocabularyItem extends VocabularySeedItem {
  id: number;
}

export interface StaticKanjiItem extends KanjiSeedItem {
  id: number;
}

const cache = new Map<string, Promise<unknown>>();

async function fetchStaticJson<T>(url: string): Promise<T> {
  const existing = cache.get(url);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = (async () => {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      throw new Error(`Gagal memuat data materi (${url}): HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  })();

  cache.set(url, promise);
  promise.catch(() => {
    cache.delete(url);
  });

  return promise;
}

export function clearStaticDataCache(): void {
  cache.clear();
}

export async function loadKanaData(): Promise<StaticKanaItem[]> {
  const items = await fetchStaticJson<KanaSeedItem[]>("/data/kana.json");
  return items.map((item, idx) => ({
    ...item,
    id: idx + 1,
  }));
}

export async function loadKanaWordsData(): Promise<StaticKanaWordItem[]> {
  const items = await fetchStaticJson<KanaWordSeedItem[]>(
    "/data/kana_words.json",
  );
  return items.map((item, idx) => ({
    ...item,
    id: idx + 1,
  }));
}

export async function loadGrammarLessonsData(): Promise<
  GrammarLessonSeedItem[]
> {
  return fetchStaticJson<GrammarLessonSeedItem[]>("/data/grammar_lessons.json");
}

export async function loadGrammarQuestionsData(): Promise<
  StaticGrammarQuestionItem[]
> {
  const items = await fetchStaticJson<GrammarQuestionSeedItem[]>(
    "/data/grammar_questions.json",
  );
  return items.map((item, idx) => ({
    ...item,
    id: idx + 1,
  }));
}

export async function loadVocabularyData(): Promise<StaticVocabularyItem[]> {
  const items = await fetchStaticJson<
    Array<VocabularySeedItem & { id?: number }>
  >("/data/vocabulary.json");
  return items.map((item, idx) => ({
    ...item,
    id: typeof item.id === "number" ? item.id : idx + 1,
  }));
}

export async function loadKanjiData(): Promise<StaticKanjiItem[]> {
  const items = await fetchStaticJson<KanjiSeedItem[]>("/data/kanji.json");
  return items.map((item, idx) => ({
    ...item,
    id: idx + 1,
  }));
}

export async function loadThematicLessonsData(): Promise<ThematicLessonSeed[]> {
  return fetchStaticJson<ThematicLessonSeed[]>("/data/thematic_lessons.json");
}
