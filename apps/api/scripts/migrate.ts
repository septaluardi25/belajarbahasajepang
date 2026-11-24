import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { RowDataPacket } from "mysql2/promise";
import { pool } from "../src/db/pool";
import { withTransaction } from "../src/db/tx";
import { logger } from "../src/lib/logger";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MIGRATIONS_DIR = path.resolve(__dirname, "../migrations");

function splitSqlStatements(sqlContent: string): string[] {
  const withoutComments = sqlContent
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");

  return withoutComments
    .split(/;\s*(?:\r?\n|$)/)
    .map((stmt) => stmt.trim())
    .filter((stmt) => stmt.length > 0);
}

export async function runMigrations(): Promise<{
  applied: string[];
  skipped: string[];
}> {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(64) NOT NULL,
      applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (version)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);

  const [existingRows] = await pool.execute<RowDataPacket[]>(
    "SELECT version FROM schema_migrations ORDER BY version ASC",
  );
  const appliedVersions = new Set<string>(
    existingRows.map((row) => String(row.version)),
  );

  const files = (await fs.readdir(MIGRATIONS_DIR))
    .filter((file) => file.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));

  const applied: string[] = [];
  const skipped: string[] = [];

  for (const file of files) {
    if (appliedVersions.has(file)) {
      skipped.push(file);
      logger.info(`[db:migrate] Skip ${file} (sudah tercatat)`);
      continue;
    }

    const fullPath = path.join(MIGRATIONS_DIR, file);
    const rawSql = await fs.readFile(fullPath, "utf8");
    const statements = splitSqlStatements(rawSql);

    await withTransaction(async (conn) => {
      for (const statement of statements) {
        await conn.execute(statement);
      }
      await conn.execute(
        "INSERT INTO schema_migrations (version) VALUES (?)",
        [file],
      );
    });

    applied.push(file);
    logger.info(`[db:migrate] Applied ${file}`);
  }

  return { applied, skipped };
}

async function main(): Promise<void> {
  try {
    const summary = await runMigrations();
    logger.info("[db:migrate] Selesai", summary);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  logger.error("[db:migrate] Gagal menjalankan migrasi", { error });
  process.exit(1);
});
