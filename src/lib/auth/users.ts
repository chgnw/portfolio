import { query, writeBatch } from "@/lib/db/client";
import { newId } from "@/lib/ids";
import { hashPassword, verifyPassword } from "./password";

/** The first login, created by the seed. Remove it once your own login works. */
export const DEFAULT_USERNAME = "administrator";
export const DEFAULT_PASSWORD = "admin123";

/** A username is "administrator"-style text or an e-mail address, stored lowercase. */
export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function validateUsername(username: string): string | null {
  if (username.length < 3 || username.length > 320) return "Use 3 to 320 characters.";
  if (username.includes("@")) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username) ? null : "That e-mail address doesn't look right.";
  }
  return /^[a-z0-9._-]+$/.test(username) ? null : "Use letters, numbers, dots, dashes or underscores, or an e-mail address.";
}

export async function createUser(username: string, password: string): Promise<void> {
  const now = new Date().toISOString();
  await writeBatch([{
    sql: `INSERT INTO ms_user (szUserId, szUsername, szPasswordHash, dtmLastLoginAt, bIsActive, dtmCreatedAt, dtmLastUpdatedAt)
          VALUES (?, ?, ?, ?, 1, ?, ?)`,
    // Not signed in yet: dtmLastLoginAt starts as the creation time.
    args: [newId("user"), username, await hashPassword(password), now, now, now],
  }]);
}

/** Sets a new password and signs that login out everywhere. */
export async function resetPassword(userId: string, password: string): Promise<void> {
  await writeBatch([
    { sql: "UPDATE ms_user SET szPasswordHash = ?, bIsActive = 1, dtmLastUpdatedAt = ? WHERE szUserId = ?", args: [await hashPassword(password), new Date().toISOString(), userId] },
    { sql: "DELETE FROM tr_user_session WHERE szUserId = ?", args: [userId] },
  ]);
}

export interface LoginSummary {
  id: string;
  username: string;
  /** null when the login has never been used (last login still equals creation). */
  lastLoginAt: string | null;
  createdAt: string;
}

export async function listUsers(): Promise<LoginSummary[]> {
  const rows = await query("SELECT szUserId, szUsername, dtmLastLoginAt, dtmCreatedAt FROM ms_user ORDER BY dtmCreatedAt");
  return rows.map((r) => ({
    id: String(r.szUserId),
    username: String(r.szUsername),
    lastLoginAt: String(r.dtmLastLoginAt) === String(r.dtmCreatedAt) ? null : String(r.dtmLastLoginAt),
    createdAt: String(r.dtmCreatedAt),
  }));
}

/** True while the seeded administrator login still accepts the default password. */
export async function defaultLoginIsOpen(): Promise<boolean> {
  const [row] = await query("SELECT szPasswordHash FROM ms_user WHERE szUsername = ? AND bIsActive = 1", [DEFAULT_USERNAME]);
  return row ? verifyPassword(DEFAULT_PASSWORD, String(row.szPasswordHash)) : false;
}
