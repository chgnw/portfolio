import { FiBarChart2 } from "react-icons/fi";
import type { VisitStats, VisitTotals } from "@/lib/visits";
import { Card, EmptyState, PageHeader } from "../fields";

const DEVICE_LABELS: Record<string, string> = { desktop: "Desktop", mobile: "Phone", tablet: "Tablet" };

function countryName(code: string): string {
  if (!code) return "Unknown";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** "2026-11-15" -> "15 Nov" (the string is already a calendar day, so no time zone maths). */
function dayLabel(day: string, withWeekday = false): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    timeZone: "UTC", day: "numeric", month: "short", ...(withWeekday ? { weekday: "short" } : {}),
  });
}

function Stat({ label, totals }: { label: string; totals: VisitTotals }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-slate-100">{totals.visitors.toLocaleString()}</p>
      <p className="mt-0.5 text-xs text-slate-500">{totals.views.toLocaleString()} page view{totals.views === 1 ? "" : "s"}</p>
    </div>
  );
}

function Breakdown({ title, description, rows, empty }: { title: string; description: string; rows: { name: string; visitors: number }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.visitors));
  return (
    <Card title={title} description={description}>
      {rows.length === 0 ? (
        <p className="text-sm italic text-slate-500">{empty}</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((r) => (
            <li key={r.name}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate text-slate-200">{r.name}</span>
                <span className="tabular-nums text-slate-400">{r.visitors.toLocaleString()}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-800">
                <div className="h-full rounded-full bg-sky-500" style={{ width: `${(r.visitors / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function Visitors({ stats }: { stats: VisitStats | null }) {
  const header = (
    <PageHeader
      title="Visitors"
      description="How many people opened your live portfolio. Your own visits are not counted while you are signed in to this dashboard, and neither are search-engine bots."
    />
  );

  if (!stats) {
    return (
      <div>
        {header}
        <EmptyState icon={<FiBarChart2 />} title="Statistics are not available" body="The visitor table could not be read. Run “npm run db:migrate” to create it, then reload this page." />
      </div>
    );
  }

  const peak = Math.max(1, ...stats.daily.map((d) => d.visitors));
  const best = stats.daily.reduce((a, b) => (b.visitors > a.visitors ? b : a));

  return (
    <div>
      {header}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Today" totals={stats.today} />
        <Stat label="Last 7 days" totals={stats.last7} />
        <Stat label="Last 30 days" totals={stats.last30} />
        <Stat label={stats.since ? `All time, since ${dayLabel(stats.since)} ${stats.since.slice(0, 4)}` : "All time"} totals={stats.allTime} />
      </div>

      <Card
        className="mb-5"
        title="Visitors per day"
        description={
          stats.last30.visitors === 0
            ? "No visits in the last 30 days yet."
            : `Last 30 days. Busiest day: ${dayLabel(best.day, true)} with ${best.visitors.toLocaleString()} visitor${best.visitors === 1 ? "" : "s"}.`
        }
      >
        <div className="flex h-44 items-end gap-1" role="img" aria-label={`Visitors per day for the last 30 days, ${stats.last30.visitors} in total`}>
          {stats.daily.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 items-end">
              <div
                className={`w-full rounded-t-sm transition group-hover:bg-sky-300 ${d.visitors ? "bg-sky-500" : "bg-slate-800"}`}
                style={{ height: d.visitors ? `${Math.max(4, (d.visitors / peak) * 100)}%` : "2px" }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200 shadow-lg group-hover:block">
                {dayLabel(d.day, true)}: {d.visitors.toLocaleString()} visitor{d.visitors === 1 ? "" : "s"}, {d.views.toLocaleString()} view{d.views === 1 ? "" : "s"}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-slate-500">
          <span>{dayLabel(stats.daily[0].day)}</span>
          <span>{dayLabel(stats.daily[14].day)}</span>
          <span>Today</span>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <Breakdown
          title="Where they came from"
          description="Last 30 days, by visitors."
          rows={stats.referrers.map((r) => ({ ...r, name: r.name || "Direct or unknown" }))}
          empty="No visits yet."
        />
        <Breakdown
          title="Devices"
          description="Last 30 days, by visitors."
          rows={stats.devices.map((r) => ({ ...r, name: DEVICE_LABELS[r.name] ?? r.name }))}
          empty="No visits yet."
        />
        <Breakdown
          title="Countries"
          description="Last 30 days. Filled in when the site runs behind Cloudflare."
          rows={stats.countries.map((r) => ({ ...r, name: countryName(r.name) }))}
          empty="No visits yet."
        />
      </div>

      <p className="mt-5 text-xs leading-relaxed text-slate-500">
        A visitor is one browser on one day (days follow the {stats.timeZone} time zone). No cookies are used and no IP addresses are stored, only an anonymous code that changes every day.
      </p>
    </div>
  );
}
