import fs from "node:fs";
import mysql, { type Pool, type PoolConnection, type PoolOptions } from "mysql2/promise";

/**
 * MySQL / MariaDB client (mysql2 connection pool).
 *
 * Configure with either
 *   DATABASE_URL=mysql://user:password@host:3306/database   (URL-encode special characters)
 * or the discrete variables DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME.
 *
 * Optional:
 *   DATABASE_SSL=true          encrypt the connection and verify the server certificate
 *   DATABASE_SSL=skip-verify   encrypt without verifying (self-signed certificates)
 *   DATABASE_SSL_CA=/path/ca.pem  CA used to verify the server certificate
 *   DATABASE_POOL_SIZE=5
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
  const url = process.env.DATABASE_URL;
  let options: PoolOptions;
  if (url) {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new Error("DATABASE_URL is not a valid URL. Expected mysql://user:password@host:3306/database");
    }
    if (!/^(mysql|mariadb):$/.test(parsed.protocol)) {
      throw new Error(`DATABASE_URL must start with mysql:// (got ${parsed.protocol}//)`);
    }
    options = {
      host: parsed.hostname,
      port: parsed.port ? Number(parsed.port) : 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: decodeURIComponent(parsed.pathname.replace(/^\//, "")),
    };
  } else if (process.env.DB_HOST) {
    options = {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    };
  } else {
    throw new Error("Database is not configured. Set DATABASE_URL (mysql://user:password@host:3306/database) in .env.local");
  }
  if (!options.database) throw new Error("The database name is missing from the database configuration.");

  const sslMode = (process.env.DATABASE_SSL ?? "").toLowerCase();
  if (sslMode === "true" || sslMode === "skip-verify" || process.env.DATABASE_SSL_CA) {
    options.ssl = {
      rejectUnauthorized: sslMode !== "skip-verify",
      ...(process.env.DATABASE_SSL_CA ? { ca: fs.readFileSync(process.env.DATABASE_SSL_CA, "utf8") } : {}),
    };
  }

  return {
    ...options,
    charset: "utf8mb4",
    waitForConnections: true,
    connectionLimit: Number(process.env.DATABASE_POOL_SIZE) || 5,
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
