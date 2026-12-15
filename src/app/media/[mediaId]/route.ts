import { getMediaContent } from "@/lib/content/store";
import { ID_PATTERN } from "@/lib/ids";

/** Content-Disposition value: an ASCII fallback plus the exact name (RFC 6266). */
function disposition(type: "inline" | "attachment", name: string): string {
  const ascii = name.replace(/[^\w.\- ]/g, "_");
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

/** `?download=<name>`: the name to save under. The stored file's extension is kept. */
function downloadName(requested: string | null, stored: string): string | null {
  const name = requested?.replace(/[\u0000-\u001f\u007f/\\"]/g, "").trim().slice(0, 200);
  if (!name) return null;
  const ext = stored.match(/\.[A-Za-z0-9]+$/)?.[0] ?? "";
  return ext && !name.toLowerCase().endsWith(ext.toLowerCase()) ? `${name}${ext}` : name;
}

/**
 * Serves uploaded media. A media id never changes content (a new upload gets a
 * new id), so responses are cached for a year by browsers and CDNs.
 */
export async function GET(req: Request, { params }: { params: Promise<{ mediaId: string }> }) {
  const { mediaId } = await params;
  if (!ID_PATTERN.test(mediaId)) return new Response("Not found", { status: 404 });

  const media = await getMediaContent(mediaId);
  if (!media) return new Response("Not found", { status: 404 });

  const download = downloadName(new URL(req.url).searchParams.get("download"), media.fileName);
  const inline = media.mimeType.startsWith("image/") || media.mimeType === "application/pdf";
  return new Response(Buffer.from(media.content), {
    headers: {
      "Content-Type": media.mimeType || "application/octet-stream",
      "Content-Length": String(media.content.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Disposition": download ? disposition("attachment", download) : disposition(inline ? "inline" : "attachment", media.fileName),
      "X-Content-Type-Options": "nosniff",
      ...(media.mimeType.startsWith("image/") ? { "Content-Security-Policy": "default-src 'none'; sandbox" } : {}),
    },
  });
}
