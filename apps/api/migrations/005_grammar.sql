-- 005_grammar.sql
-- Tabel bab & poin tata bahasa N5 (DATABASE_DESIGN.md §4.5)

CREATE TABLE IF NOT EXISTS grammar_lessons (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  chapter TINYINT UNSIGNED NOT NULL COMMENT 'Bab 1 sampai 25',
  slug VARCHAR(64) NOT NULL,
  title VARCHAR(150) NOT NULL,
  summary VARCHAR(500) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_grammar_lessons_chapter (chapter),
  UNIQUE KEY uq_grammar_lessons_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS grammar_points (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lesson_id SMALLINT UNSIGNED NOT NULL,
  topic ENUM('particle', 'verb', 'adjective', 'other') NOT NULL,
  title VARCHAR(150) NOT NULL,
  pattern VARCHAR(150) NOT NULL COMMENT 'Rumus pola, mis. N1 は N2 です',
  content_json JSON NOT NULL COMMENT 'Array blok materi: text, pattern, example (S-O-P), conjugation-table, comparison',
  sort_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_grammar_points_lesson_order (lesson_id, sort_order),
  KEY idx_grammar_points_topic (topic),
  CONSTRAINT fk_grammar_points_lesson
    FOREIGN KEY (lesson_id) REFERENCES grammar_lessons (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
