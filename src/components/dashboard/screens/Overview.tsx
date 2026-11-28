"use client";

import Link from "next/link";
import { FiAlertCircle, FiArrowRight, FiCheckCircle, FiEdit3, FiSend } from "react-icons/fi";
import { countChanges, diffDocuments } from "@/lib/content/diff";
import { skillsOf } from "@/lib/content/schema";
import { useEditor } from "../EditorContext";
import { Badge, Button, Card, PageHeader } from "../fields";
import { NAV_GROUPS } from "../nav";

export const formatDateTime = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function Overview({ defaultLoginOpen = false }: { defaultLoginOpen?: boolean }) {
  const { doc, status, published, history, busy, save } = useEditor();
  const pending = countChanges(diffDocuments(published?.doc ?? null, doc));
  const stats = NAV_GROUPS.flatMap((g) => g.items).filter((i) => i.count);

  // Small content checks, each linking to where it is fixed.
  const checks: { text: string; href: string }[] = [];
  if (defaultLoginOpen) checks.push({ text: "The administrator login still uses the default password. Add your own login, then remove it.", href: "/dashboard/account" });
  if (!doc.profile.fullName.trim() || !doc.profile.jobTitle.trim()) checks.push({ text: "Your name or job title is empty, so a placeholder is shown.", href: "/dashboard/profile" });
  if (!doc.profile.cvMediaId) checks.push({ text: "No CV uploaded — the download button is hidden.", href: "/dashboard/profile" });
  const noImages = doc.projects.filter((p) => p.isActive && p.imageMediaIds.length === 0).length;
  if (noImages) checks.push({ text: `${noImages} visible project${noImages === 1 ? " has" : "s have"} no screenshots.`, href: "/dashboard/projects" });
  const noIcon = skillsOf(doc).filter((t) => t.isActive && !t.iconKey && !t.iconMediaId).length;
  if (noIcon) checks.push({ text: `${noIcon} skill${noIcon === 1 ? " has" : "s have"} no icon.`, href: "/dashboard/skills" });
  if (doc.socialLinks.filter((s) => s.isActive).length === 0) checks.push({ text: "No social links are visible.", href: "/dashboard/social" });

  const hero = {
    unsaved: {
      icon: <FiEdit3 />, tone: "bg-warn-bg [--hero-ink:var(--color-warn)]", title: "You have unsaved changes",
      body: "They only exist in this browser tab. Save the draft to keep them, or review and publish to put them live.",
    },
    draft: {
      icon: <FiSend />, tone: "bg-sand [--hero-ink:var(--color-ink)]", title: published ? "Your draft is ahead of the live site" : "Nothing is published yet",
      body: published ? `${pending} change${pending === 1 ? "" : "s"} waiting. Visitors still see the version from ${formatDateTime(published.publishedAt)}.` : "Visitors see a “coming soon” page until your first publish.",
    },
    live: {
      icon: <FiCheckCircle />, tone: "bg-ok-bg [--hero-ink:var(--color-ok)]", title: "The live site is up to date",
      body: published ? `Last published ${formatDateTime(published.publishedAt)}.` : "",
    },
  }[status];

  return (
    <div>
      <PageHeader title={`Welcome back, ${doc.profile.fullName.trim().split(/\s+/)[0] || "owner"}`} description="Edit your portfolio here. Visitors only see changes after you publish." />

      <section className={`mb-[18px] flex flex-wrap items-center gap-4 rounded-2xl px-[22px] py-5 ${hero.tone}`}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-paper/70 text-xl text-[var(--hero-ink)]">{hero.icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-ink">{hero.title}</h2>
          <p className="mt-0.5 text-sm text-ink-soft">{hero.body}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {status === "unsaved" && <Button disabled={busy} onClick={() => { void save(); }}>Save draft</Button>}
          {status !== "live" && <Button variant="success" href="/dashboard/publish"><FiSend /> Review &amp; publish</Button>}
          {status === "live" && <Button href="/" external>Open live site</Button>}
        </div>
      </section>

      <div className="mb-[18px] grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.href} href={s.href} className="group rounded-[14px] border border-line bg-raised p-4 transition hover:border-line-strong hover:bg-paper">
            <div className="flex items-center justify-between text-muted transition group-hover:text-ink">{s.icon}<FiArrowRight className="opacity-0 transition group-hover:opacity-100" /></div>
            <p className="display mt-3 text-[28px] tabular-nums tracking-[-0.02em]">{s.count!(doc)}</p>
            <p className="text-[13px] text-ink-soft">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-[18px] lg:grid-cols-2">
        <Card title="Needs attention" description="Quick checks on your draft.">
          {checks.length === 0 ? (
            <p className="flex items-center gap-2 text-sm font-medium text-ok"><FiCheckCircle /> Everything looks complete.</p>
          ) : (
            <ul className="space-y-1">
              {checks.map((c) => (
                <li key={c.text}>
                  <Link href={c.href} className="-mx-2 flex items-start gap-2.5 rounded-lg px-2 py-2 text-sm text-ink transition hover:bg-sand">
                    <FiAlertCircle className="mt-0.5 shrink-0 text-warn" /> <span className="flex-1">{c.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Recent publishes" description="Every publish is kept and can be restored.">
          {history.length === 0 ? (
            <p className="text-sm text-ink-soft">Nothing published yet.</p>
          ) : (
            <ul className="space-y-1">
              {history.slice(0, 4).map((h, i) => (
                <li key={h.id}>
                  <Link href={`/dashboard/history/${h.id}`} className="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm transition hover:bg-sand">
                    <span className="min-w-0 flex-1">
                      <span className="block text-ink">{formatDateTime(h.publishedAt)}</span>
                      <span className="block truncate text-xs text-muted">{h.note || "No note"}</span>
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
