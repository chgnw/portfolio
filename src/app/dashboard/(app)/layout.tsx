import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { requireUser } from "@/lib/auth/session";
import { getDraftDocument, getPublishedDocument, getPublishHistory } from "@/lib/content/queries";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · Dashboard" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Every dashboard page renders inside this shell. It verifies the session
 * against the database, loads the draft once, and keeps the working copy in
 * client state — so unsaved edits survive moving between dashboard pages.
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // Served from the data cache (busted on save/publish), so the dashboard opens instantly.
  const [draft, published, history] = await Promise.all([getDraftDocument(), getPublishedDocument(), getPublishHistory()]);
  return (
    <DashboardShell
      initialDoc={draft.doc}
      initialSavedHash={draft.hash}
      initialPublished={published}
      initialHistory={history}
      user={{ email: user.email, displayName: user.displayName }}
    >
      {children}
    </DashboardShell>
  );
}
