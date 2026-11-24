import type { PoolConnection } from "mysql2/promise";
import { pool } from "./pool";

/**
 * Menjalankan callback di dalam transaksi database MySQL (BEGIN -> COMMIT / ROLLBACK)
 * dan selalu mengembalikan koneksi ke pool pada blok finally.
 */
export async function withTransaction<T>(
  work: (conn: PoolConnection) => Promise<T>,
): Promise<T> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
