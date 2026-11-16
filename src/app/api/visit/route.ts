import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { recordVisit } from "@/lib/visits";

/**
 * Counts a page view of the public site (called once per page load by
 * PortfolioView). The owner's own visits are skipped: a browser that carries a
 * dashboard session cookie is not counted.
 */
export async function POST(request: NextRequest) {
  const done = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (request.cookies.has(SESSION_COOKIE)) return done;

  const h = request.headers;
  // Behind Cloudflare / a reverse proxy the visitor's address arrives in a header.
  const ip = h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "";
  const body = (await request.json().catch(() => null)) as { referrer?: unknown } | null;

  try {
    await recordVisit({
      ip,
      userAgent: (h.get("user-agent") ?? "").slice(0, 400),
      referrer: typeof body?.referrer === "string" ? body.referrer.slice(0, 2000) : "",
      host: h.get("x-forwarded-host") || h.get("host") || "",
      country: (h.get("cf-ipcountry") ?? "").toUpperCase(),
    });
  } catch (err) {
    // Statistics must never break the site.
    console.error("Failed to record visit", err);
  }
  return done;
}
