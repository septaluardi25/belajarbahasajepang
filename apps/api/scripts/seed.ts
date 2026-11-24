import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcrypt";
import type { PoolConnection, ResultSetHeader } from "mysql2/promise";
import type { ZodType } from "zod";
import {
  grammarLessonSeedListSchema,
  grammarQuestionSeedListSchema,
  kanaSeedListSchema,
  kanaWordSeedListSchema,
  kanjiSeedListSchema,
  vocabularySeedListSchema,
  type GrammarLessonSeedItem,
  type GrammarQuestionSeedItem,
  type KanaSeedItem,
  type KanaWordSeedItem,
  type KanjiSeedItem,
  type VocabularySeedItem,
} from "@samido/shared";
import { env } from "../src/config/env";
import { pool } from "../src/db/pool";
import { withTransaction } from "../src/db/tx";
import { logger } from "../src/lib/logger";
import { validateSeedPayload } from "../src/lib/seed-validator";
import { upsertGrammarLessonSeedItems } from "../src/modules/grammar/grammar.repo";
import { upsertKanaSeedItems } from "../src/modules/kana/kana.repo";
import { upsertKanjiSeedItems } from "../src/modules/kanji/kanji.repo";
import {
  upsertGrammarQuestionSeedItems,
  upsertKanaWordSeedItems,
} from "../src/modules/quizzes/quizzes.repo";
import { upsertVocabularySeedItems } from "../src/modules/vocabulary/vocabulary.repo";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SEED_DIR = path.resolve(__dirname, "../seed");

export interface SeedTaskDefinition<T = unknown> {
  name: string;
  fileName: string;
  schema: ZodType<T>;
  upsert: (conn: PoolConnection, items: T) => Promise<number>;
}

/**
 * Seeder idempoten untuk tepat 1 Akun Admin (Task F3.8 & ISS-01).
 * Menghapus akun admin lama yang username-nya berbeda sebelum upsert admin baru dari .env.
 */
export async function seedAdminAccount(): Promise<void> {
  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, env.BCRYPT_ROUNDS);
  const adminUsername = env.ADMIN_USERNAME.trim().toLowerCase();

  await withTransaction(async (conn) => {
    await conn.execute<ResultSetHeader>(
      `DELETE FROM users WHERE role = 'admin' AND username <> ?`,
      [adminUsername],
    );

    await conn.execute<ResultSetHeader>(
      `INSERT INTO users (username, password_hash, display_name, role)
       VALUES (?, ?, ?, 'admin')
       ON DUPLICATE KEY UPDATE
         password_hash = VALUES(password_hash),
         display_name = VALUES(display_name),
         role = 'admin'`,
      [adminUsername, passwordHash, env.ADMIN_DISPLAY_NAME],
    );
  });

  logger.info("[db:seed] Upserted 1 akun admin", {
    username: adminUsername,
    role: "admin",
  });
}

const SEED_TASKS: readonly SeedTaskDefinition[] = [
  {
    name: "kana",
    fileName: "kana.json",
    schema: kanaSeedListSchema,
    upsert: async (conn, items) =>
      upsertKanaSeedItems(conn, items as KanaSeedItem[]),
  },
  {
    name: "kana_words",
    fileName: "kana_words.json",
    schema: kanaWordSeedListSchema,
    upsert: async (conn, items) =>
      upsertKanaWordSeedItems(conn, items as KanaWordSeedItem[]),
  },
  {
    name: "grammar_lessons",
    fileName: "grammar_lessons.json",
    schema: grammarLessonSeedListSchema,
    upsert: async (conn, items) =>
      upsertGrammarLessonSeedItems(conn, items as GrammarLessonSeedItem[]),
  },
  {
    name: "grammar_questions",
    fileName: "grammar_questions.json",
    schema: grammarQuestionSeedListSchema,
    upsert: async (conn, items) =>
      upsertGrammarQuestionSeedItems(conn, items as GrammarQuestionSeedItem[]),
  },
  {
    name: "vocabulary",
    fileName: "vocabulary.json",
    schema: vocabularySeedListSchema,
    upsert: async (conn, items) =>
      upsertVocabularySeedItems(conn, items as VocabularySeedItem[]),
  },
  {
    name: "kanji",
    fileName: "kanji.json",
    schema: kanjiSeedListSchema,
    upsert: async (conn, items) =>
      upsertKanjiSeedItems(conn, items as KanjiSeedItem[]),
  },
];

export async function runAllSeeds(
  tasks: readonly SeedTaskDefinition[] = SEED_TASKS,
): Promise<{ adminSeeded: boolean; executed: string[]; skipped: string[] }> {
  await seedAdminAccount();

  const executed: string[] = [];
  const skipped: string[] = [];

  for (const task of tasks) {
    const filePath = path.join(SEED_DIR, task.fileName);

    let rawJsonText: string;
    try {
      rawJsonText = await fs.readFile(filePath, "utf8");
    } catch {
      skipped.push(task.name);
      logger.info(`[db:seed] Skip ${task.name} (${task.fileName} belum tersedia)`);
      continue;
    }

    const parsedJson: unknown = JSON.parse(rawJsonText);
    const validatedData = validateSeedPayload(task.name, task.schema, parsedJson);

    const affectedRows = await withTransaction(async (conn) =>
      task.upsert(conn, validatedData),
    );

    executed.push(task.name);
    logger.info(`[db:seed] Upserted ${task.name}`, { affectedRows });
  }

  return { adminSeeded: true, executed, skipped };
}

async function main(): Promise<void> {
  try {
    const summary = await runAllSeeds();
    logger.info("[db:seed] Selesai", summary);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  logger.error("[db:seed] Gagal menjalankan seed", { error });
  process.exit(1);
});
