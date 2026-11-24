import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config({ quiet: true });

async function createLocalDatabase(): Promise<void> {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    console.error("[db:create] Variabel DATABASE_URL belum diatur di apps/api/.env");
    process.exit(1);
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    console.error("[db:create] Format DATABASE_URL tidak valid (harus mysql://...)");
    process.exit(1);
  }

  const dbName = parsed.pathname.replace(/^\//, "") || "samido";
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
    console.error("[db:create] Nama database hanya boleh berisi huruf, angka, dan underscore");
    process.exit(1);
  }

  const connection = await mysql.createConnection({
    host: parsed.hostname || "localhost",
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
  });

  try {
    await connection.execute(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
    );

    const [rows] = await connection.execute<mysql.RowDataPacket[]>(
      `SELECT SCHEMA_NAME, DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME
       FROM information_schema.SCHEMATA
       WHERE SCHEMA_NAME = ?`,
      [dbName],
    );

    const info = rows[0];
    if (!info) {
      throw new Error(`Database '${dbName}' gagal diverifikasi di information_schema`);
    }

    console.log(
      `[db:create] Sukses: database='${info.SCHEMA_NAME}' charset='${info.DEFAULT_CHARACTER_SET_NAME}' collation='${info.DEFAULT_COLLATION_NAME}'`,
    );
  } finally {
    await connection.end();
  }
}

createLocalDatabase().catch((err: unknown) => {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "UNKNOWN_ERROR";
  console.error(
    `[db:create] Gagal terhubung ke MySQL (${code}). Pastikan username & password di apps/api/.env sudah sesuai dengan MySQL lokal Anda.`,
  );
  process.exit(1);
});
