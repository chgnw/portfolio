"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FiChevronRight, FiClock, FiRotateCcw } from "react-icons/fi";
import { loadPublishedVersionAction } from "@/app/dashboard/(app)/actions";
import { diffDocuments } from "@/lib/content/diff";
import type { PortfolioDocument } from "@/lib/content/schema";
import { useEditor } from "../EditorContext";
import { Badge, Button, Card, EmptyState, PageHeader } from "../fields";
import { formatDateTime } from "./Overview";
import { ChangeList } from "./Publish";

const back = { href: "/dashboard/history", label: "History" };

export function HistoryList() {
  const { history } = useEditor();
  return (
    <div>
      <PageHeader title="History" description="Every publish is kept as a version. Open one to see how it differs from your draft, or to restore it." />
      {history.length === 0 ? (
        <EmptyState icon={<FiClock />} title="Nothing published yet" body="Versions appear here after your first publish."
          action={<Button variant="primary" href="/dashboard/publish">Review &amp; publish</Button>} />
      ) : (
        <ol className="space-y-2">
          {history.map((h, i) => (
            <li key={h.id}>
              <Link href={`/dashboard/history/${h.id}`} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 transition hover:border-slate-600">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold tabular-nums text-slate-300">v{history.length - i}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-slate-100">{formatDateTime(h.publishedAt)}</span>
                  <span className="block truncate text-xs text-slate-500">{h.note || "No note"}</span>
                </span>
                {i === 0 && <Badge tone="success">Live</Badge>}
                <FiChevronRight className="text-slate-500" />
              </Link>
            </li>
          ))}
        </ol>
      )}
      {history.length >= 30 && <p className="mt-3 text-xs text-slate-500">Showing the 30 most recent versions.</p>}
    </div>
  );
}

export function HistoryDetail() {
  const { doc, history, replaceDoc, confirm, notify, dirty } = useEditor();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [state, setState] = useState<{ id: string; doc: PortfolioDocument | null; error?: string } | null>(null);
  const index = history.findIndex((h) => h.id === id);
  const record = history[index];

  useEffect(() => {
    let alive = true;
    loadPublishedVersionAction(id).then(
      (res) => alive && setState(res.ok ? { id, doc: res.data.doc } : { id, doc: null, error: res.error }),
      () => alive && setState({ id, doc: null, error: "Couldn't reach the server." }),
    );
    return () => {
      alive = false;
    };
  }, [id]);

  const loaded = state?.id === id ? state : null;
  if (loaded && !loaded.doc) {
    return (
      <div>
        <PageHeader back={back} title="Version not found" />
        <EmptyState icon={<FiClock />} title={loaded.error ?? "Version not found."} action={<Button href={back.href}>Back to history</Button>} />
      </div>
    );
  }

  const version = loaded?.doc ?? null;
  // What restoring would do to the current working copy.
  const groups = version ? diffDocuments(doc, version) : [];
  const isLive = index === 0;

  const restore = async () => {
    if (!version) return;
    const ok = await confirm({
      title: "Restore this version into your draft?",
      body: `${dirty ? "Your unsaved changes are replaced. " : ""}The draft becomes a copy of this version. The live site only changes when you publish afterwards.`,
      confirmLabel: "Restore into draft",
    });
    if (!ok) return;
    replaceDoc(version);
    notify("Version loaded into the draft. Review it, then save or publish.", "info");
    router.push("/dashboard/publish");
  };

  return (
    <div>
      <PageHeader back={back}
        title={record ? `Version ${history.length - index}` : "Published version"}
        badge={isLive ? <Badge tone="success">Live</Badge> : undefined}
        description={record ? `Published ${formatDateTime(record.publishedAt)}${record.note ? ` — “${record.note}”` : ""}` : undefined} />
      <div className="space-y-5">
        <Card title="Compared with your draft" description="What restoring this version would change in the draft you are working on.">
          {!version ? <p className="text-sm text-slate-500">Loading version…</p>
            : groups.length === 0 ? <p className="text-sm italic text-slate-500">Identical to your current draft.</p>
              : <ChangeList groups={groups} />}
        </Card>
        <Card title="Restore" description="Uploaded files are not versioned: the media library stays as it is today.">
          <Button variant="primary" disabled={!version || groups.length === 0} onClick={() => { void restore(); }}><FiRotateCcw /> Restore into draft</Button>
        </Card>
        {record && <p className="text-xs text-slate-500">Version id {record.id}</p>}
      </div>
    </div>
  );
}
