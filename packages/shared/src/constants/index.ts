export const USER_ROLES = ["student", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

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

export const QUIZ_KINDS = ["kana", "grammar"] as const;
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

export const ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  USERNAME_TAKEN: "USERNAME_TAKEN",
  QUIZ_ALREADY_FINISHED: "QUIZ_ALREADY_FINISHED",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;
export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
