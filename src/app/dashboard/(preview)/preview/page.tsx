import type { Metadata } from "next";
import { PreviewClient } from "@/components/dashboard/PreviewClient";
import { requireUser } from "@/lib/auth/session";
import { getDraftDocument } from "@/lib/content/queries";
import { collectIconKeys, resolvePortfolio } from "@/lib/content/view";
import { renderIcons } from "@/lib/icons/server";

export const metadata: Metadata = { title: "Draft preview", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Draft preview: framed by the dashboard (which streams unsaved edits into it)
 * or opened on its own to check the saved draft. Never shows the published
 * version, and lives outside the dashboard shell so it renders the bare site.
 */
export default async function PreviewPage() {
  await requireUser();
  const { doc } = await getDraftDocument();
  const icons = await renderIcons(collectIconKeys(resolvePortfolio(doc)));
  return <PreviewClient initialDoc={doc} icons={icons} />;
}
