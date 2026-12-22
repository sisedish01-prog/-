import mysql from 'mysql2/promise';
import type { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

export type StorageDriver = 'mysql' | 'json_dev';

export interface MySqlHealth {
  driver: StorageDriver;
  configured: boolean;
  connected: boolean;
  database: string | null;
  serverVersion: string | null;
  error: string | null;
}

let pool: Pool | null = null;

export function getStorageDriver(): StorageDriver {
  const explicit = String(process.env.STORAGE_DRIVER || '').trim().toLowerCase();
  if (explicit === 'mysql') return 'mysql';
  if (explicit === 'json_dev') return 'json_dev';
  return isMySqlConfigured() ? 'mysql' : 'json_dev';
}

export function isMySqlConfigured(): boolean {
  return Boolean(
    process.env.MYSQL_HOST?.trim() &&
      process.env.MYSQL_DATABASE?.trim() &&
      process.env.MYSQL_USER?.trim()
  );
}

export function getMySqlPool(): Pool {
  if (!isMySqlConfigured()) {
    throw new Error(
      'MySQL is not configured. Set MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER, and MYSQL_PASSWORD in your environment.'
    );
  }
  if (!pool) {
    const sslEnabled = String(process.env.MYSQL_SSL || '').toLowerCase() === 'true';
    pool = mysql.createPool({
      host: process.env.MYSQL_HOST!.trim(),
      port: Number(process.env.MYSQL_PORT || 3306),
      database: process.env.MYSQL_DATABASE!.trim(),
      user: process.env.MYSQL_USER!.trim(),
      password: process.env.MYSQL_PASSWORD ?? '',
      connectionLimit: Math.min(30, Math.max(2, Number(process.env.MYSQL_POOL_SIZE || 10))),
      waitForConnections: true,
      queueLimit: 50,
      charset: 'utf8mb4',
      timezone: 'Z',
      multipleStatements: false,
      ...(sslEnabled ? { ssl: { rejectUnauthorized: true } } : {}),
    });
  }
  return pool;
}

export async function queryRows<T extends RowDataPacket[]>(
  sql: string,
  params: (string | number | boolean | null | Date | Buffer)[] = []
): Promise<T> {
  const [rows] = await getMySqlPool().execute<T>(sql, params);
  return rows;
}

export async function executeStatement(
  sql: string,
  params: (string | number | boolean | null | Date | Buffer)[] = []
): Promise<ResultSetHeader> {
  const [result] = await getMySqlPool().execute<ResultSetHeader>(sql, params);
  return result;
}

export async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await getMySqlPool().getConnection();
  try {
    await conn.beginTransaction();
    const out = await fn(conn);
    await conn.commit();
    return out;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function checkMySqlHealth(): Promise<MySqlHealth> {
  const driver = getStorageDriver();
  if (!isMySqlConfigured()) {
    return {
      driver,
      configured: false,
      connected: false,
      database: process.env.MYSQL_DATABASE?.trim() || null,
      serverVersion: null,
      error: driver === 'mysql' ? 'MYSQL_HOST/MYSQL_DATABASE/MYSQL_USER missing.' : null,
    };
  }
  try {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>('SELECT VERSION() AS ver, DATABASE() AS db');
    const row = rows[0] ?? {};
    return {
      driver,
      configured: true,
      connected: true,
      database: typeof row.db === 'string' ? row.db : null,
      serverVersion: typeof row.ver === 'string' ? row.ver : null,
      error: null,
    };
  } catch (err) {
    return {
      driver,
      configured: true,
      connected: false,
      database: process.env.MYSQL_DATABASE?.trim() || null,
      serverVersion: null,
      error: err instanceof Error ? err.message : 'Unable to connect to MySQL.',
    };
  }
}

export async function closeMySqlPool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
