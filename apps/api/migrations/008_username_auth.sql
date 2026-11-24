-- 008_username_auth.sql
-- Migrasi autentikasi dari email ke username (ISS-01) & reset akun admin lama

ALTER TABLE users
  ADD COLUMN username VARCHAR(30) NULL AFTER id;

DELETE FROM users
WHERE role = 'admin';

UPDATE users
SET username = LEFT(
  CONCAT(
    CASE
      WHEN CHAR_LENGTH(REGEXP_REPLACE(LOWER(SUBSTRING_INDEX(email, '@', 1)), '[^a-z0-9_]', '_')) >= 2
        THEN REGEXP_REPLACE(LOWER(SUBSTRING_INDEX(email, '@', 1)), '[^a-z0-9_]', '_')
      ELSE 'user'
    END,
    '_',
    id
  ),
  30
)
WHERE username IS NULL;

ALTER TABLE users
  MODIFY COLUMN username VARCHAR(30) NOT NULL,
  ADD UNIQUE KEY uq_users_username (username),
  DROP INDEX uq_users_email,
  DROP COLUMN email;

ALTER TABLE rate_limits
  MODIFY COLUMN `key` VARCHAR(255) NOT NULL COMMENT 'Format: login:<ip>:<username>';

DELETE FROM rate_limits;
