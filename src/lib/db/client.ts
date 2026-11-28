import mysql, { type Pool, type PoolConnection, type PoolOptions } from "mysql2/promise";

/**
 * MySQL / MariaDB client (mysql2 connection pool), configured with
 *   DB_HOST, DB_PORT (default 3306), DB_USER, DB_PASSWORD, DB_NAME.
 *
 * No `server-only` import here so CLI scripts (tsx) can reuse it.
 */
export type SqlValue = string | number | boolean | null | Uint8Array;
export type Statement = string | { sql: string; args?: SqlValue[] };
export type Row = Record<string, unknown>;

declare global {
  var __portfolioDb: Pool | undefined;
}

function connectionOptions(): PoolOptions {
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;
  const missing = Object.entries({ DB_HOST, DB_USER, DB_NAME }).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) throw new Error(`Database is not configured: set ${missing.join(", ")} in the .env file.`);
  if (/[/:]/.test(DB_HOST!)) {
    throw new Error(`DB_HOST must be only the IP address or host name (e.g. 100.118.98.56), without http:// or a slash. Got "${DB_HOST}".`);
  }
  return {
    host: DB_HOST,
    port: DB_PORT ? Number(DB_PORT) : 3306,
    user: DB_USER,
    password: DB_PASSWORD ?? "",
    database: DB_NAME,
    charset: "utf8mb4",
    waitForConnections: true,
    connectionLimit: 5,
    connectTimeout: 10_000,
    enableKeepAlive: true,
    // Audit timestamps are stored as ISO strings, so no driver-side date conversion is needed.
    dateStrings: true,
  };
}

function pool(): Pool {
  if (!globalThis.__portfolioDb) globalThis.__portfolioDb = mysql.createPool(connectionOptions());
  return globalThis.__portfolioDb;
}

const toParams = (args: SqlValue[] = []) =>
  args.map((v) => (v instanceof Uint8Array && !Buffer.isBuffer(v) ? Buffer.from(v.buffer, v.byteOffset, v.byteLength) : v));

async function run(target: Pool | PoolConnection, statement: Statement): Promise<Row[]> {
  const sql = typeof statement === "string" ? statement : statement.sql;
  const args = typeof statement === "string" ? undefined : statement.args;
  // Parameterised statements go through the binary protocol (prepared statements):
  // values are never spliced into the SQL text, and blobs are sent as raw bytes.
  const [result] = args && args.length ? await target.execute(sql, toParams(args)) : await target.query(sql);
  return Array.isArray(result) ? (result as Row[]) : [];
}

/** Runs one statement and returns its rows (empty for writes). */
export function query(sql: string, args?: SqlValue[]): Promise<Row[]> {
  return run(pool(), { sql, args });
}

/** Runs independent reads concurrently; results come back in the same order. */
export function queryAll(statements: Statement[]): Promise<Row[][]> {
  return Promise.all(statements.map((s) => run(pool(), s)));
}

/** Runs all statements atomically in one transaction. */
export async function writeBatch(statements: Statement[]): Promise<void> {
  if (statements.length === 0) return;
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    for (const statement of statements) await run(conn, statement);
    await conn.commit();
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

/** Closes the pool. CLI scripts must call this or the process never exits. */
export async function closeDb(): Promise<void> {
  const current = globalThis.__portfolioDb;
  globalThis.__portfolioDb = undefined;
  if (current) await current.end();
}
