export const KANA_SCRIPTS = ["hiragana", "katakana"] as const;
export type KanaScript = (typeof KANA_SCRIPTS)[number];

export const KANA_CATEGORIES = [
  "gojuon",
  "dakuten",
  "handakuten",
  "yoon",
  "sokuon",
  "long",
] as const;
export type KanaCategory = (typeof KANA_CATEGORIES)[number];

export const GRAMMAR_TOPICS = ["particle", "verb", "adjective", "other"] as const;
export type GrammarTopic = (typeof GRAMMAR_TOPICS)[number];

export const KANJI_GROUPS = [
  "angka",
  "waktu",
  "orang_tubuh",
  "alam",
  "arah_tempat",
  "verba_dasar",
  "sifat_dasar",
] as const;
export type KanjiGroup = (typeof KANJI_GROUPS)[number];

export const THEMATIC_GROUPS = [
  "waktu_kalender",
  "angka_satuan",
  "warna_alam",
  "orang_tubuh",
  "arah_ungkapan",
] as const;
export type ThematicGroup = (typeof THEMATIC_GROUPS)[number];

export const QUIZ_KINDS = ["kana", "grammar", "vocabulary"] as const;
export type QuizKind = (typeof QUIZ_KINDS)[number];

export const QUIZ_KANA_MODES = ["hiragana", "katakana", "mixed"] as const;
export type QuizKanaMode = (typeof QUIZ_KANA_MODES)[number];

export const QUIZ_KANA_LEVELS = [1, 2, 3, 4] as const;
export type QuizKanaLevel = (typeof QUIZ_KANA_LEVELS)[number];

export const QUIZ_KANA_COUNTS = [10, 20, 30] as const;
export type QuizKanaCount = (typeof QUIZ_KANA_COUNTS)[number];

export const QUIZ_ANSWER_TYPES = ["mcq", "typing", "mixed"] as const;
export type QuizAnswerType = (typeof QUIZ_ANSWER_TYPES)[number];

export const QUIZ_HISTORY_SORTS = [
  "date_desc",
  "date_asc",
  "score_desc",
  "score_asc",
] as const;
export type QuizHistorySort = (typeof QUIZ_HISTORY_SORTS)[number];
