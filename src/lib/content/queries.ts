import "server-only";
import { unstable_cache } from "next/cache";
import { getLatestPublish, hashDocument, listPublishes, loadDocument } from "./store";

/**
 * Published content changes rarely (only when the owner publishes), so those
 * reads are served from Next's data cache and invalidated by tag on publish.
 * The draft is never cached: the cache outlives a restart and can't see changes
 * made outside this process, and editing a stale draft can't be saved (it may
 * point at files that are gone) or would overwrite newer content.
 */
export const PUBLISHED_TAG = "portfolio:published";
export const PUBLISH_HISTORY_TAG = "portfolio:publish-history";

export const getPublishedDocument = unstable_cache(
  async () => {
    const latest = await getLatestPublish();
    if (!latest) return null;
    return { doc: latest.doc, hash: latest.hash, publishedAt: latest.publishedAt };
  },
  ["portfolio-published-v2"],
  { tags: [PUBLISHED_TAG] },
);

export async function getDraftDocument() {
  const doc = await loadDocument();
  return { doc, hash: hashDocument(doc) };
}

export const getPublishHistory = unstable_cache(async () => listPublishes(30), ["portfolio-publish-history-v1"], {
  tags: [PUBLISH_HISTORY_TAG],
});
