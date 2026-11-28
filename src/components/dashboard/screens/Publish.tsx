"use client";

import Link from "next/link";
import { useState } from "react";
import { FiCheckCircle, FiExternalLink, FiMinus, FiPlus, FiSend } from "react-icons/fi";
import { countChanges, diffDocuments, type ChangeGroup } from "@/lib/content/diff";
import { skillsOf } from "@/lib/content/schema";
import { useEditor } from "../EditorContext";
import { Button, Card, EmptyState, PageHeader, TextArea } from "../fields";
import { formatDateTime } from "./Overview";

/** Added / changed / removed lines for each dashboard area. */
export function ChangeList({ groups }: { groups: ChangeGroup[] }) {
  return (
    <ul className="divide-y divide-line">
      {groups.map((g) => (
        <li key={g.key} className="py-3 first:pt-0 last:pb-0">
          <Link href={g.href} className="text-sm font-medium text-ink hover:text-signal-ink">{g.label}</Link>
          <ul className="mt-1.5 space-y-1 text-sm">
            {g.added.map((t, i) => <li key={`a${i}`} className="flex items-start gap-2 text-ok"><FiPlus className="mt-0.5 shrink-0" /> <span className="min-w-0 break-words">{t}</span></li>)}
            {g.changed.map((t, i) => <li key={`c${i}`} className="flex items-start gap-2 text-signal-ink"><span className="mt-0.5 w-3.5 shrink-0 text-center font-bold leading-none">~</span> <span className="min-w-0 break-words">{t}</span></li>)}
            {g.removed.map((t, i) => <li key={`r${i}`} className="flex items-start gap-2 text-err"><FiMinus className="mt-0.5 shrink-0" /> <span className="min-w-0 break-words line-through decoration-err/50">{t}</span></li>)}
          </ul>
        </li>
      ))}
    </ul>
  );
}

export function Publish() {
  const { doc, status, dirty, busy, published, publish, save } = useEditor();
  const [note, setNote] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const groups = diffDocuments(published?.doc ?? null, doc);
  const total = countChanges(groups);

  if (done) {
    return (
      <div>
        <PageHeader title="Published" />
        <EmptyState icon={<FiCheckCircle className="text-ok" />} title="Your changes are live"
          body={`Published ${formatDateTime(done)}. The public page has been rebuilt from this version.`}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="primary" href="/" external><FiExternalLink /> Open live site</Button>
              <Button href="/dashboard/history">View history</Button>
              <Button variant="ghost" href="/dashboard">Back to overview</Button>
            </div>
          } />
      </div>
    );
  }

  if (status === "live") {
    return (
      <div>
        <PageHeader title="Review & publish" description="Publishing copies your draft to the live site as a new version." />
        <EmptyState icon={<FiCheckCircle className="text-ok" />} title="Nothing to publish"
          body={published ? `The live site already matches your draft (published ${formatDateTime(published.publishedAt)}).` : undefined}
          action={<Button href="/" external><FiExternalLink /> Open live site</Button>} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Review & publish"
        description={published
          ? `Visitors currently see the version from ${formatDateTime(published.publishedAt)}. Review what will change, then publish.`
          : "Nothing is live yet. This first publish makes your portfolio public."} />
      <div className="space-y-5">
        <Card title={published ? `What will change (${total})` : "First publish"} description={published ? "Compared with the live site." : "Everything in your draft goes live."}>
          {!published ? (
            <p className="text-sm text-ink-soft">
              {doc.projects.length} projects, {skillsOf(doc).length} skills, {doc.experiences.length} experience and {doc.educations.length} education entries.
            </p>
          ) : groups.length === 0 ? (
            <p className="text-sm italic text-muted">No visible differences — only internal details changed.</p>
          ) : <ChangeList groups={groups} />}
        </Card>

        <Card title="Version note" description="Optional. Helps you recognise this version in the history later.">
          <TextArea label="Note" rows={2} maxLength={300} value={note} placeholder="e.g. Added the new project and updated my CV" onChange={setNote} />
        </Card>

        {dirty && <p className="text-sm text-warn">You have unsaved changes. Publishing saves them first.</p>}

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="success" disabled={busy} onClick={async () => {
            if (await publish(note.trim())) setDone(new Date().toISOString());
          }}><FiSend /> {busy ? "Publishing…" : "Publish to live site"}</Button>
          {dirty && <Button disabled={busy} onClick={() => { void save(); }}>Save draft only</Button>}
          <Button variant="ghost" href="/dashboard/preview" external><FiExternalLink /> Preview saved draft</Button>
        </div>
      </div>
    </div>
  );
}
