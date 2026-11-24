-- 006_grammar_questions.sql
-- Tabel bank soal tata bahasa N5 (4 tipe soal: particle, conjugation, reorder, mcq)
-- Sesuai DATABASE_DESIGN.md §4.6

CREATE TABLE IF NOT EXISTS grammar_questions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lesson_id SMALLINT UNSIGNED NOT NULL,
  point_id INT UNSIGNED NULL,
  topic ENUM('particle', 'verb', 'adjective', 'other') NOT NULL,
  type ENUM('particle', 'conjugation', 'reorder', 'mcq') NOT NULL,
  prompt_json JSON NOT NULL,
  options_json JSON NULL COMMENT 'Untuk particle, mcq, dan potongan kata reorder',
  answer_json JSON NOT NULL COMMENT 'Kunci jawaban (string atau array varian yang diterima)',
  explanation VARCHAR(1000) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_grammar_questions_lesson (lesson_id),
  KEY idx_grammar_questions_topic (topic),
  CONSTRAINT fk_grammar_questions_lesson
    FOREIGN KEY (lesson_id) REFERENCES grammar_lessons (id) ON DELETE CASCADE,
  CONSTRAINT fk_grammar_questions_point
    FOREIGN KEY (point_id) REFERENCES grammar_points (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
