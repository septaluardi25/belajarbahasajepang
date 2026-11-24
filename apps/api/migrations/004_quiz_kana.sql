-- 004_quiz_kana.sql
-- Tabel bank kata kana (Level 1-4) serta sesi & jawaban kuis (DATABASE_DESIGN.md §4.4)

CREATE TABLE IF NOT EXISTS kana_words (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  script ENUM('hiragana', 'katakana') NOT NULL,
  word VARCHAR(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  romaji VARCHAR(64) NOT NULL,
  meaning_id VARCHAR(255) NOT NULL COMMENT 'Arti dalam bahasa Indonesia (bukan FK)',
  level TINYINT UNSIGNED NOT NULL COMMENT '1=gojuon, 2=+dakuten/handakuten, 3=+yoon/sokuon, 4=+vokal panjang/4+ huruf',
  PRIMARY KEY (id),
  UNIQUE KEY uq_kana_words_script_word (script, word),
  KEY idx_kana_words_script_level (script, level)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS quiz_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  kind ENUM('kana', 'grammar') NOT NULL,
  config_json JSON NOT NULL COMMENT 'Pengaturan sesi yang dipilih user',
  questions_json JSON NOT NULL COMMENT 'Array soal lengkap BESERTA kunci jawaban (HANYA dibaca di server)',
  total SMALLINT UNSIGNED NOT NULL,
  correct SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at DATETIME NULL,
  duration_seconds INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY idx_quiz_sessions_user_kind_started (user_id, kind, started_at DESC),
  CONSTRAINT fk_quiz_sessions_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS quiz_answers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id BIGINT UNSIGNED NOT NULL,
  question_index SMALLINT UNSIGNED NOT NULL COMMENT 'Indeks 0..total-1 pada questions_json',
  user_answer VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  is_correct TINYINT(1) NOT NULL,
  answered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_quiz_answers_session_idx (session_id, question_index),
  CONSTRAINT fk_quiz_answers_session
    FOREIGN KEY (session_id) REFERENCES quiz_sessions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
