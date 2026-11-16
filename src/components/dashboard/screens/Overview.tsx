"use client";

import Link from "next/link";
import { FiAlertCircle, FiArrowRight, FiBarChart2, FiCheckCircle, FiEdit3, FiSend } from "react-icons/fi";
import { countChanges, diffDocuments } from "@/lib/content/diff";
import { useEditor } from "../EditorContext";
import { Badge, Button, Card, PageHeader } from "../fields";
import { NAV_GROUPS } from "../nav";
import type { VisitSummary } from "@/lib/visits";

export const formatDateTime = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function Overview({ visits }: { visits?: VisitSummary | null }) {
  const { doc, status, published, history, user, busy, save } = useEditor();
  const pending = countChanges(diffDocuments(published?.doc ?? null, doc));
  const stats = NAV_GROUPS.flatMap((g) => g.items).filter((i) => i.count);

  // Small content checks, each linking to where it is fixed.
  const checks: { text: string; href: string }[] = [];
  if (!doc.profile.fullName.trim() || !doc.profile.jobTitle.trim()) checks.push({ text: "Your name or job title is empty, so a placeholder is shown.", href: "/dashboard/profile" });
  if (!doc.profile.cvMediaId) checks.push({ text: "No CV uploaded — the download button is hidden.", href: "/dashboard/profile" });
  const noImages = doc.projects.filter((p) => p.isActive && p.images.length === 0).length;
  if (noImages) checks.push({ text: `${noImages} visible project${noImages === 1 ? " has" : "s have"} no screenshots.`, href: "/dashboard/projects" });
  const noIcon = doc.skills.filter((s) => {
    const t = doc.technologies.find((x) => x.id === s.technologyId);
    return s.isActive && t && !t.iconKey && !t.iconMediaId;
  }).length;
  if (noIcon) checks.push({ text: `${noIcon} skill${noIcon === 1 ? " has" : "s have"} no icon.`, href: "/dashboard/skills" });
  const hiddenSections = doc.sections.filter((s) => !s.isActive && s.key !== "global").length;
  if (hiddenSections) checks.push({ text: `${hiddenSections} section${hiddenSections === 1 ? " is" : "s are"} hidden from the navbar.`, href: "/dashboard/texts" });
  if (doc.socialLinks.filter((s) => s.isActive).length === 0) checks.push({ text: "No social links are visible.", href: "/dashboard/social" });

  const hero = {
    unsaved: {
      icon: <FiEdit3 />, tone: "border-amber-500/30 bg-amber-500/10", title: "You have unsaved changes",
      body: "They only exist in this browser tab. Save the draft to keep them, or review and publish to put them live.",
    },
    draft: {
      icon: <FiSend />, tone: "border-sky-500/30 bg-sky-500/10", title: published ? "Your draft is ahead of the live site" : "Nothing is published yet",
      body: published ? `${pending} change${pending === 1 ? "" : "s"} waiting. Visitors still see the version from ${formatDateTime(published.publishedAt)}.` : "Visitors see a “coming soon” page until your first publish.",
    },
    live: {
      icon: <FiCheckCircle />, tone: "border-emerald-500/30 bg-emerald-500/10", title: "The live site is up to date",
      body: published ? `Last published ${formatDateTime(published.publishedAt)}.` : "",
    },
  }[status];

  return (
    <div>
      <PageHeader title={`Welcome back, ${user.displayName || "owner"}`} description="Edit your portfolio here. Visitors only see changes after you publish." />

      <section className={`mb-6 flex flex-wrap items-center gap-4 rounded-2xl border p-5 ${hero.tone}`}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-950/40 text-xl text-slate-100">{hero.icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-semibold text-slate-100">{hero.title}</h2>
          <p className="mt-0.5 text-sm text-slate-300">{hero.body}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {status === "unsaved" && <Button disabled={busy} onClick={() => { void save(); }}>Save draft</Button>}
          {status !== "live" && <Button variant="success" href="/dashboard/publish"><FiSend /> Review &amp; publish</Button>}
          {status === "live" && <Button href="/" external>Open live site</Button>}
        </div>
      </section>

      {visits && (
        <Link href="/dashboard/visitors" className="group mb-6 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-sky-500/40 hover:bg-slate-900">
          <span className="flex items-center gap-2 text-sm font-medium text-slate-300"><FiBarChart2 className="text-slate-500 transition group-hover:text-sky-400" /> Visitors</span>
          {([["Today", visits.today], ["Last 7 days", visits.last7], ["Last 30 days", visits.last30]] as const).map(([label, t]) => (
            <span key={label} className="flex items-baseline gap-2">
              <span className="font-display text-2xl font-semibold tabular-nums text-slate-100">{t.visitors.toLocaleString()}</span>
              <span className="text-xs text-slate-400">{label}</span>
            </span>
          ))}
          <FiArrowRight className="ml-auto text-slate-500 opacity-0 transition group-hover:opacity-100" />
        </Link>
      )}

      <div className="mb-6 grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <Link key={s.href} href={s.href} className="group rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-sky-500/40 hover:bg-slate-900">
            <div className="flex items-center justify-between text-slate-500 transition group-hover:text-sky-400">{s.icon}<FiArrowRight className="opacity-0 transition group-hover:opacity-100" /></div>
            <p className="mt-3 font-display text-2xl font-semibold tabular-nums text-slate-100">{s.count!(doc)}</p>
            <p className="text-xs text-slate-400">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Needs attention" description="Quick checks on your draft.">
          {checks.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-emerald-300"><FiCheckCircle /> Everything looks complete.</p>
          ) : (
            <ul className="space-y-1">
              {checks.map((c) => (
                <li key={c.text}>
                  <Link href={c.href} className="-mx-2 flex items-start gap-2.5 rounded-lg px-2 py-1.5 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-slate-100">
                    <FiAlertCircle className="mt-0.5 shrink-0 text-amber-400" /> <span className="flex-1">{c.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Recent publishes" description="Every publish is kept and can be restored.">
          {history.length === 0 ? (
            <p className="text-sm italic text-slate-500">Nothing published yet.</p>
          ) : (
            <ul className="space-y-1">
              {history.slice(0, 4).map((h, i) => (
                <li key={h.id}>
                  <Link href={`/dashboard/history/${h.id}`} className="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition hover:bg-slate-800">
                    <span className="min-w-0 flex-1">
                      <span className="block text-slate-200">{formatDateTime(h.publishedAt)}</span>
                      <span className="block truncate text-xs text-slate-500">{h.note || "No note"}</span>
                    </span>
                    {i === 0 && <Badge tone="success">Live</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3"><Button size="sm" variant="ghost" href="/dashboard/history">All versions <FiArrowRight /></Button></div>
        </Card>
      </div>
    </div>
  );
}
