import "server-only";

/**
 * Failed-login counter kept in the server's memory instead of a table.
 *
 * The site runs as a single Node process (one Docker container), so memory is
 * shared by every request. A restart clears the counters, which only hands an
 * attacker a few extra guesses — bcrypt already makes each guess slow.
 * If the app is ever scaled to several processes, move this to Redis.
 */

const WINDOW_MS = 15 * 60 * 1000;
const LIMITS = { user: 5, ip: 20 } as const;
/** Upper bound on tracked keys, so a flood of random usernames can't grow memory without limit. */
const MAX_KEYS = 10_000;

declare global {
  var __loginFailures: Map<string, number[]> | undefined;
}
// Kept on globalThis so dev-mode hot reloads don't reset it.
const failures = (globalThis.__loginFailures ??= new Map<string, number[]>());

type Kind = keyof typeof LIMITS;
const key = (kind: Kind, value: string) => `${kind}:${value}`;

function recent(k: string, now: number): number[] {
  const list = (failures.get(k) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length) failures.set(k, list);
  else failures.delete(k);
  return list;
}

/** True when this username or IP has failed too often in the last 15 minutes. */
export function isLockedOut(username: string, ip: string): boolean {
  const now = Date.now();
  return recent(key("user", username), now).length >= LIMITS.user || recent(key("ip", ip), now).length >= LIMITS.ip;
}

export function recordFailure(username: string, ip: string): void {
  const now = Date.now();
  if (failures.size >= MAX_KEYS) {
    for (const k of failures.keys()) recent(k, now);
    // Still full of live entries: drop the oldest keys (Map keeps insertion order).
    for (const k of failures.keys()) {
      if (failures.size < MAX_KEYS) break;
      failures.delete(k);
    }
  }
  for (const k of [key("user", username), key("ip", ip)]) failures.set(k, [...recent(k, now), now]);
}

/** A successful login clears that username's failures (the IP counter keeps running). */
export function clearFailures(username: string): void {
  failures.delete(key("user", username));
}
