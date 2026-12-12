import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { query, writeBatch } from "@/lib/db/client";
import { DUMMY_HASH, verifyPassword } from "./password";
import { clearFailures, isLockedOut, recordFailure } from "./rate-limit";
import { normalizeUsername } from "./users";

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** `__Host-` cookies must be Secure, path=/ and host-only: can't be set by subdomains or over http. */
export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-pf_session" : "pf_session";

export interface SessionUser {
  userId: string;
  username: string;
  /** SHA-256 of the session cookie: the row's primary key in tr_user_session. */
  tokenHash: string;
}

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/**
 * Visitor IP for the login rate limit. Cloudflare sets CF-Connecting-IP itself
 * (a value sent by the client is overwritten), and the app's port is only open
 * to this machine, so public requests always come through Cloudflare. Don't use
 * X-Forwarded-For here: its first entry is whatever the client sent.
 * Without Cloudflare (e.g. an SSH tunnel to the server) all requests share one bucket.
 */
async function clientIp() {
  return ((await headers()).get("cf-connecting-ip") ?? "direct").trim().slice(0, 100);
}

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function login(usernameInput: string, password: string): Promise<LoginResult> {
  const username = normalizeUsername(usernameInput);
  const ip = await clientIp();
  if (isLockedOut(username, ip)) return { ok: false, error: "Too many failed attempts. Try again in 15 minutes." };

  const userRow = (await query("SELECT szUserId, szPasswordHash FROM ms_user WHERE szUsername = ? AND bIsActive = 1", [username]))[0];
  // Always run bcrypt so timing doesn't reveal whether the username exists.
  const valid = await verifyPassword(password, userRow ? String(userRow.szPasswordHash) : DUMMY_HASH);
  if (!userRow || !valid) {
    recordFailure(username, ip);
    return { ok: false, error: "Invalid username or password." };
  }
  clearFailures(username);

  const userId = String(userRow.szUserId);
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  await writeBatch([
    { sql: "DELETE FROM tr_user_session WHERE dtmExpiresAt <= ?", args: [now.toISOString()] },
    { sql: "INSERT INTO tr_user_session (szTokenHash, szUserId, dtmExpiresAt) VALUES (?, ?, ?)", args: [sha256(token), userId, expiresAt.toISOString()] },
    { sql: "UPDATE ms_user SET dtmLastLoginAt = ? WHERE szUserId = ?", args: [now.toISOString(), userId] },
  ]);

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
  });
  return { ok: true };
}

/** Resolves the signed-in user from the session cookie (deduped per request). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 200) return null;
  const tokenHash = sha256(token);
  const row = (await query(
    `SELECT u.szUserId, u.szUsername
     FROM tr_user_session s JOIN ms_user u ON u.szUserId = s.szUserId
     WHERE s.szTokenHash = ? AND s.dtmExpiresAt > ? AND u.bIsActive = 1`,
    [tokenHash, new Date().toISOString()],
  ))[0];
  if (!row) return null;
  return {
    tokenHash,
    userId: String(row.szUserId),
    username: String(row.szUsername),
  };
});

/** Use at the top of every dashboard page, server action and route handler. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/dashboard/login");
  return user;
}

export async function logout(): Promise<void> {
  const user = await getCurrentUser();
  if (user) await writeBatch([{ sql: "DELETE FROM tr_user_session WHERE szTokenHash = ?", args: [user.tokenHash] }]);
  (await cookies()).delete(SESSION_COOKIE);
}
