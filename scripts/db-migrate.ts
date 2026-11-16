/**
 * Applies pending SQL migrations from db/migrations in filename order.
 *   npm run db:migrate
 */
import fs from "node:fs";
import path from "node:path";
import { closeDb, query } from "../src/lib/db/client";
import { loadEnv } from "./env";

/** Splits a migration file into statements: comment lines are dropped, statements end with ";" at a line end. */
export function splitStatements(sql: string): string[] {
  const withoutComments = sql.split(/\r?\n/).filter((line) => !line.trim().startsWith("--")).join("\n");
  return withoutComments.split(/;\s*(?:\n|$)/).map((s) => s.trim()).filter(Boolean);
}

export async function migrate() {
  await query(`
    CREATE TABLE IF NOT EXISTS tr_schema_migration (
      szMigrationId     VARCHAR(200) NOT NULL,
      bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
      bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
      dtmCreatedAt      VARCHAR(30)  NOT NULL,
      szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
      dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
      szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
      PRIMARY KEY (szMigrationId)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`);

  const applied = new Set(
    (await query("SELECT szMigrationId FROM tr_schema_migration WHERE bIsDeleted = 0")).map((r) => String(r.szMigrationId)),
  );
  const dir = path.join(process.cwd(), "db", "migrations");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

  for (const file of files) {
    if (applied.has(file)) continue;
    // MySQL commits DDL implicitly, so a migration can't be rolled back as a
    // whole. Statements use IF NOT EXISTS so a half-applied file can be re-run.
    for (const statement of splitStatements(fs.readFileSync(path.join(dir, file), "utf8"))) await query(statement);
    const now = new Date().toISOString();
    await query("INSERT INTO tr_schema_migration (szMigrationId, dtmCreatedAt, dtmLastUpdatedAt) VALUES (?, ?, ?)", [file, now, now]);
    console.log(`✔ applied ${file}`);
  }
  console.log("Database schema is up to date.");
}

if (process.argv[1]?.endsWith("db-migrate.ts")) {
  loadEnv();
  migrate()
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(closeDb);
}
