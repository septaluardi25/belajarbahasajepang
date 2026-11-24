import mysql, { type Pool } from "mysql2/promise";
import { env } from "../config/env";

function createSingletonPool(): Pool {
  const parsed = new URL(env.DATABASE_URL);
  const database = parsed.pathname.replace(/^\//, "") || "samido";

  return mysql.createPool({
    host: parsed.hostname || "localhost",
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database,
    charset: "utf8mb4",
    timezone: "Z",
    connectionLimit: env.DB_POOL_LIMIT,
    waitForConnections: true,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
  });
}

export const pool: Pool = createSingletonPool();

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await pool.execute("SELECT 1");
    return true;
  } catch {
    return false;
  }
}
