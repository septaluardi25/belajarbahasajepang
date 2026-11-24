-- 007_vocab_kanji_srs.sql
-- Tabel kosakata, kanji N5, contoh kanji, dan kartu SRS SM-2 (DATABASE_DESIGN.md §4.7)

CREATE TABLE IF NOT EXISTS vocabulary (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lesson_id SMALLINT UNSIGNED NOT NULL,
  kana VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  kanji VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
  romaji VARCHAR(100) NOT NULL,
  meaning_id VARCHAR(255) NOT NULL COMMENT 'Arti bahasa Indonesia (bukan FK)',
  part_of_speech ENUM('noun', 'verb_1', 'verb_2', 'verb_3', 'i_adj', 'na_adj', 'adverb', 'expression', 'particle') NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vocab_lesson_kana_kanji (lesson_id, kana, kanji),
  KEY idx_vocab_lesson_order (lesson_id, sort_order),
  CONSTRAINT fk_vocabulary_lesson
    FOREIGN KEY (lesson_id) REFERENCES grammar_lessons (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS kanji (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `character` CHAR(1) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  meaning_id VARCHAR(255) NOT NULL COMMENT 'Arti bahasa Indonesia',
  onyomi_json JSON NOT NULL COMMENT 'Array string katakana, mis. ["ニチ", "ジツ"]',
  kunyomi_json JSON NOT NULL COMMENT 'Array string hiragana dengan titik okurigana, mis. ["ひ", "-び", "-か"]',
  stroke_count TINYINT UNSIGNED NOT NULL,
  jlpt TINYINT UNSIGNED NOT NULL DEFAULT 5,
  group_key VARCHAR(32) NOT NULL COMMENT 'angka, waktu, orang_tubuh, alam, arah_tempat, verba_dasar, sifat_dasar',
  kanjivg_file VARCHAR(32) NOT NULL COMMENT 'Nama file di /kanjivg/, mis. 065e5.svg',
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_kanji_character (`character`),
  KEY idx_kanji_group_order (group_key, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS kanji_examples (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  kanji_id SMALLINT UNSIGNED NOT NULL,
  word VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  reading VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  romaji VARCHAR(100) NOT NULL,
  meaning_id VARCHAR(255) NOT NULL,
  reading_type ENUM('on', 'kun', 'special') NOT NULL,
  PRIMARY KEY (id),
  KEY idx_kanji_examples_kanji (kanji_id),
  CONSTRAINT fk_kanji_examples_kanji
    FOREIGN KEY (kanji_id) REFERENCES kanji (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS srs_cards (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  item_type ENUM('vocab', 'kanji') NOT NULL,
  item_id INT UNSIGNED NOT NULL COMMENT 'Merujuk ke vocabulary.id atau kanji.id',
  ease_factor DECIMAL(4,2) NOT NULL DEFAULT 2.50,
  interval_days INT UNSIGNED NOT NULL DEFAULT 0,
  repetitions INT UNSIGNED NOT NULL DEFAULT 0,
  due_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  first_reviewed_at DATETIME NULL COMMENT 'Diisi saat kartu pertama kali direview (untuk kuota kartu baru harian)',
  last_reviewed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_srs_user_item (user_id, item_type, item_id),
  KEY idx_srs_user_due (user_id, due_at),
  KEY idx_srs_user_first_rev (user_id, first_reviewed_at),
  CONSTRAINT fk_srs_cards_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
