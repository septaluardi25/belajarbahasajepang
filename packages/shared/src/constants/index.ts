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

export const ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  EMAIL_TAKEN: "EMAIL_TAKEN",
  QUIZ_ALREADY_FINISHED: "QUIZ_ALREADY_FINISHED",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;
export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
