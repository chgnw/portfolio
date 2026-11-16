import "server-only";
import { createHash } from "node:crypto";
import { query, queryAll } from "./db/client";

/**
 * Visitor statistics. One row per visitor per day in tr_visit; a visitor is an
 * anonymous, daily-rotating hash (see db/migrations/002_visits.sql).
 */

/** Days are cut in this time zone (STATS_TIMEZONE, e.g. "Asia/Jakarta"). */
const TIME_ZONE = (() => {
  const zone = process.env.STATS_TIMEZONE || "UTC";
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: zone });
    return zone;
  } catch {
    return "UTC";
  }
})();

const dayOf = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|uptime|curl|wget|python|axios|node-fetch|go-http|scrapy|facebookexternalhit|whatsapp|telegram|discord|slack/i;

export interface VisitInput {
  ip: string;
  userAgent: string;
  referrer: string;
  host: string;
  country: string;
}

/** Counts one page view. Returns false when the request is ignored (bots, no browser). */
export async function recordVisit({ ip, userAgent, referrer, host, country }: VisitInput): Promise<boolean> {
  if (!userAgent || BOT.test(userAgent)) return false;

  const now = new Date();
  const day = dayOf(now);
  const salt = process.env.VISIT_SALT || process.env.DATABASE_URL || process.env.DB_PASSWORD || "portfolio";
  const hash = createHash("sha256").update(`${day}|${salt}|${ip}|${userAgent}`).digest("hex").slice(0, 32);

  let referrerHost = "";
  try {
    const h = new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
    if (h && h !== host.toLowerCase().replace(/^www\./, "").replace(/:\d+$/, "")) referrerHost = h.slice(0, 255);
  } catch {
    // No or invalid referrer: a direct visit.
  }
  const device = /ipad|tablet/i.test(userAgent) ? "tablet" : /mobi|android|iphone/i.test(userAgent) ? "mobile" : "desktop";
  const iso = now.toISOString();

  await query(
    `INSERT INTO tr_visit (szVisitId, szDay, szVisitorHash, iViews, szReferrerHost, szDevice, szCountry, dtmCreatedAt, dtmLastUpdatedAt)
     VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE iViews = iViews + 1, dtmLastUpdatedAt = VALUES(dtmLastUpdatedAt)`,
    [`${day}:${hash}`, day, hash, referrerHost, device, /^[A-Z]{2}$/.test(country) ? country : "", iso, iso],
  );
  return true;
}

export interface VisitTotals {
  visitors: number;
  views: number;
}
export interface VisitSummary {
  today: VisitTotals;
  last7: VisitTotals;
  last30: VisitTotals;
}
export interface VisitStats extends VisitSummary {
  allTime: VisitTotals;
  /** First day with a recorded visit, if any. */
  since: string | null;
  /** Oldest first, 30 entries, days without visits included. */
  daily: (VisitTotals & { day: string })[];
  referrers: { name: string; visitors: number }[];
  devices: { name: string; visitors: number }[];
  countries: { name: string; visitors: number }[];
  timeZone: string;
}

const totals = (row?: Record<string, unknown>): VisitTotals => ({ visitors: Number(row?.visitors ?? 0), views: Number(row?.views ?? 0) });
const TOTALS_SQL = "SELECT COUNT(*) AS visitors, COALESCE(SUM(iViews), 0) AS views FROM tr_visit WHERE bIsDeleted = 0";

function lastDays(count: number): string[] {
  const now = Date.now();
  return Array.from({ length: count }, (_, i) => dayOf(new Date(now - (count - 1 - i) * 86_400_000)));
}

export async function getVisitSummary(): Promise<VisitSummary> {
  const days = lastDays(30);
  const [today, last7, last30] = await queryAll([
    { sql: `${TOTALS_SQL} AND szDay = ?`, args: [days[29]] },
    { sql: `${TOTALS_SQL} AND szDay >= ?`, args: [days[23]] },
    { sql: `${TOTALS_SQL} AND szDay >= ?`, args: [days[0]] },
  ]);
  return { today: totals(today[0]), last7: totals(last7[0]), last30: totals(last30[0]) };
}

export async function getVisitStats(): Promise<VisitStats> {
  const days = lastDays(30);
  const from = days[0];
  const breakdown = (column: string) => ({
    sql: `SELECT ${column} AS name, COUNT(*) AS visitors FROM tr_visit WHERE bIsDeleted = 0 AND szDay >= ? GROUP BY ${column} ORDER BY visitors DESC, name LIMIT 8`,
    args: [from],
  });
  const [summary, [allTime, first, perDay, referrers, devices, countries]] = await Promise.all([
    getVisitSummary(),
    queryAll([
      TOTALS_SQL,
      "SELECT MIN(szDay) AS since FROM tr_visit WHERE bIsDeleted = 0",
      { sql: "SELECT szDay AS day, COUNT(*) AS visitors, SUM(iViews) AS views FROM tr_visit WHERE bIsDeleted = 0 AND szDay >= ? GROUP BY szDay", args: [from] },
      breakdown("szReferrerHost"),
      breakdown("szDevice"),
      breakdown("szCountry"),
    ]),
  ]);
  const byDay = new Map(perDay.map((r) => [String(r.day), totals(r)]));
  const list = (rows: Record<string, unknown>[]) => rows.map((r) => ({ name: String(r.name ?? ""), visitors: Number(r.visitors) }));
  return {
    ...summary,
    allTime: totals(allTime[0]),
    since: first[0]?.since ? String(first[0].since) : null,
    daily: days.map((day) => ({ day, ...(byDay.get(day) ?? { visitors: 0, views: 0 }) })),
    referrers: list(referrers),
    devices: list(devices),
    countries: list(countries),
    timeZone: TIME_ZONE,
  };
}
