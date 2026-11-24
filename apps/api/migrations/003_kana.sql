CREATE TABLE kana (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  script ENUM('hiragana', 'katakana') NOT NULL,
  `char` VARCHAR(8) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  romaji VARCHAR(16) NOT NULL,
  row_key VARCHAR(16) NOT NULL COMMENT 'a, ka, sa, ta, na, ha, ma, ya, ra, wa, n, ga, za, da, ba, pa, kya, dst.',
  col_key VARCHAR(8) NOT NULL COMMENT 'a, i, u, e, o, ya, yu, yo, n, special',
  category ENUM('gojuon', 'dakuten', 'handakuten', 'yoon', 'sokuon', 'long') NOT NULL,
  counterpart_char VARCHAR(8) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL COMMENT 'Padanan di aksara lain, mis. あ -> ア',
  confusion_note VARCHAR(500) NULL COMMENT 'Catatan pembeda huruf mirip, mis. シ vs ツ',
  examples_json JSON NOT NULL COMMENT 'Array [{word, romaji, meaning_id}]',
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_kana_script_char (script, `char`),
  KEY idx_kana_script_cat_order (script, category, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE lesson_progress (
  user_id INT UNSIGNED NOT NULL,
  area ENUM('kana_row', 'grammar_chapter') NOT NULL,
  ref_key VARCHAR(32) NOT NULL COMMENT 'Mis. hiragana:ka atau chapter:3',
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, area, ref_key),
  CONSTRAINT fk_lesson_progress_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
