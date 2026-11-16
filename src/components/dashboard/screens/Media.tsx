"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FiCheck, FiCopy, FiExternalLink, FiImage, FiLink, FiSearch, FiTrash2, FiUpload, FiUploadCloud, FiX } from "react-icons/fi";
import { addMediaUrlAction, deleteMediaAction, uploadMediaAction } from "@/app/dashboard/(app)/actions";
import { mediaUsage, referencedMediaIds } from "@/lib/content/references";
import { useEditor } from "../EditorContext";
import { Badge, Button, Card, EmptyState, inputCls, PageHeader, TextInput } from "../fields";
import { MediaThumb } from "../MediaPicker";

const ACCEPT = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif", "application/pdf"];
const MAX_BYTES = 10 * 1024 * 1024;
const back = { href: "/dashboard/media", label: "Media" };
const kind = (mime: string) => (mime === "application/pdf" ? "PDF" : mime.replace("image/", "").replace("+xml", "").toUpperCase());

// ----------------------------------------------------------------------------- list
type Filter = "all" | "image" | "pdf" | "unused";

export function MediaList() {
  const { doc } = useEditor();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const used = referencedMediaIds(doc);
  const filters: { id: Filter; label: string; test: (m: (typeof doc.media)[number]) => boolean }[] = [
    { id: "all", label: "All", test: () => true },
    { id: "image", label: "Images", test: (m) => m.mimeType.startsWith("image/") },
    { id: "pdf", label: "PDFs", test: (m) => m.mimeType === "application/pdf" },
    { id: "unused", label: "Unused", test: (m) => !used.has(m.id) },
  ];
  const active = filters.find((f) => f.id === filter)!;
  const items = doc.media.filter((m) => active.test(m) && m.fileName.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div>
      <PageHeader title="Media" description="Images and PDFs used across the site: logos, screenshots, icons, certificates and your CV."
        actions={<Button variant="primary" href="/dashboard/media/upload"><FiUpload /> Add files</Button>} />

      {doc.media.length === 0 ? (
        <EmptyState icon={<FiImage />} title="No files yet" body="Upload images or PDFs, or register a file by URL."
          action={<Button variant="primary" href="/dashboard/media/upload"><FiUpload /> Add files</Button>} />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {filters.map((f) => (
              <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${filter === f.id ? "border-sky-500/50 bg-sky-500/15 text-sky-300" : "border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-200"}`}>
                {f.label} <span className="tabular-nums opacity-70">{doc.media.filter(f.test).length}</span>
              </button>
            ))}
            <div className="relative ml-auto w-full max-w-xs">
              <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input className={`${inputCls} pl-9`} placeholder="Search files…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search files" />
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((m) => (
              <li key={m.id}>
                <Link href={`/dashboard/media/${m.id}`} className="group block rounded-xl border border-slate-800 bg-slate-900/60 p-2 transition hover:border-sky-500/50">
                  <MediaThumb media={m} className="h-28 w-full" />
                  <p className="mt-2 truncate text-xs font-medium text-slate-200" title={m.fileName}>{m.fileName}</p>
                  <div className="mt-1 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{kind(m.mimeType)}</span>
                    <span className={used.has(m.id) ? "text-emerald-400" : "text-slate-500"}>{used.has(m.id) ? "In use" : "Unused"}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {items.length === 0 && <p className="py-10 text-center text-sm italic text-slate-500">No files match.</p>}
        </>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------------- upload
interface QueueItem { key: string; name: string; state: "uploading" | "done" | "error"; message?: string; mediaId?: string }

export function MediaUpload() {
  const { addMedia, notify } = useEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [url, setUrl] = useState("");
  const [urlName, setUrlName] = useState("");
  const [urlBusy, setUrlBusy] = useState(false);

  const patch = (key: string, p: Partial<QueueItem>) => setQueue((q) => q.map((x) => (x.key === key ? { ...x, ...p } : x)));

  const uploadFiles = async (files: File[]) => {
    for (const file of files) {
      const key = `${file.name}-${file.size}-${Date.now()}-${Math.random()}`;
      // Checked again on the server (by the file's real bytes); this just fails fast.
      const problem = file.size > MAX_BYTES ? "Larger than 10 MB." : file.size === 0 ? "The file is empty." : file.type && !ACCEPT.includes(file.type) ? "Only PNG, JPEG, WebP, GIF, AVIF or PDF." : null;
      if (problem) {
        setQueue((q) => [{ key, name: file.name, state: "error", message: problem }, ...q]);
        continue;
      }
      setQueue((q) => [{ key, name: file.name, state: "uploading" }, ...q]);
      try {
        const fd = new FormData();
        fd.set("file", file);
        const res = await uploadMediaAction(fd);
        if (!res.ok) {
          patch(key, { state: "error", message: res.error });
          continue;
        }
        addMedia(res.data.media);
        patch(key, { state: "done", mediaId: res.data.media.id });
      } catch {
        patch(key, { state: "error", message: "Upload failed. Check your connection and try again." });
      }
    }
  };

  const addUrl = async () => {
    setUrlBusy(true);
    try {
      const res = await addMediaUrlAction(url.trim(), urlName.trim());
      if (!res.ok) return notify(res.error, "error");
      addMedia(res.data.media);
      setQueue((q) => [{ key: res.data.media.id, name: res.data.media.fileName, state: "done", mediaId: res.data.media.id }, ...q]);
      setUrl("");
      setUrlName("");
    } catch {
      notify("Couldn't reach the server.", "error");
    } finally {
      setUrlBusy(false);
    }
  };

  return (
    <div>
      <PageHeader back={back} title="Add files" description="Files are stored right away (they are not part of the draft) and can then be picked anywhere in the dashboard." />
      <div className="space-y-5">
        <Card title="Upload from this device" description="PNG, JPEG, WebP, GIF, AVIF or PDF — up to 10 MB each. SVG is not allowed.">
          <input ref={fileRef} type="file" hidden multiple accept={ACCEPT.join(",")}
            onChange={(e) => {
              void uploadFiles(Array.from(e.target.files ?? []));
              e.target.value = "";
            }} />
          <button type="button" onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void uploadFiles(Array.from(e.dataTransfer.files));
            }}
            className={`flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-12 text-center transition ${dragging ? "border-sky-400 bg-sky-500/10" : "border-slate-700 hover:border-slate-500 hover:bg-slate-800/40"}`}>
            <FiUploadCloud className="text-3xl text-slate-400" />
            <span className="text-sm font-medium text-slate-200">Drop files here or click to choose</span>
            <span className="text-xs text-slate-500">You can select several files at once.</span>
          </button>
        </Card>

        <Card title="Or register a file by URL" description="For files hosted elsewhere, or in this project's /public folder (e.g. /proj/app/shot-1.png). Nothing is copied — the site loads it from that address.">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="URL or /path" value={url} placeholder="https://… or /path/in/public.png" onChange={setUrl} />
            <TextInput label="File name (optional)" value={urlName} placeholder="Taken from the URL" maxLength={200} onChange={setUrlName} />
          </div>
          <div className="mt-4"><Button disabled={!url.trim() || urlBusy} onClick={() => { void addUrl(); }}><FiLink /> {urlBusy ? "Adding…" : "Add URL"}</Button></div>
        </Card>

        {queue.length > 0 && (
          <Card title="This session">
            <ul className="space-y-2">
              {queue.map((q) => (
                <li key={q.key} className="flex items-center gap-3 text-sm">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${q.state === "done" ? "bg-emerald-500/20 text-emerald-300" : q.state === "error" ? "bg-red-500/20 text-red-300" : "bg-slate-800 text-slate-400"}`}>
                    {q.state === "done" ? <FiCheck /> : q.state === "error" ? <FiX /> : <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-500 border-t-transparent" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-slate-200">{q.name}</span>
                    {q.message && <span className="block text-xs text-red-300">{q.message}</span>}
                    {q.state === "uploading" && <span className="block text-xs text-slate-500">Uploading…</span>}
                  </span>
                  {q.mediaId && <Button size="sm" variant="ghost" href={`/dashboard/media/${q.mediaId}`}>View</Button>}
                </li>
              ))}
            </ul>
          </Card>
        )}
        <Button href={back.href} variant="primary">Done</Button>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------- detail
export function MediaDetail() {
  const { doc, removeMedia, confirm, notify, published } = useEditor();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const media = doc.media.find((m) => m.id === id);

  if (!media) {
    return (
      <div>
        <PageHeader back={back} title="File not found" />
        <EmptyState icon={<FiImage />} title="This file is not in the library" body="It may have been deleted." action={<Button href={back.href}>Back to media</Button>} />
      </div>
    );
  }

  const usage = mediaUsage(doc, media.id);
  const onLiveSite = published ? referencedMediaIds(published.doc).has(media.id) : false;
  const uploaded = media.url.startsWith("/media/");
  const fullUrl = media.url.startsWith("/") && typeof window !== "undefined" ? `${window.location.origin}${media.url}` : media.url;

  const remove = async () => {
    const ok = await confirm({
      title: `Delete ${media.fileName}?`,
      body: uploaded ? "The file is removed from the library. This is not part of the draft, so Discard won't bring it back." : "The link is removed from the library. The file itself stays where it is hosted.",
      confirmLabel: "Delete file",
      danger: true,
    });
    if (!ok) return;
    setDeleting(true);
    try {
      const res = await deleteMediaAction(media.id);
      if (!res.ok) return notify(res.error, "error");
      removeMedia(media.id);
      notify("File deleted.", "success");
      router.push(back.href);
    } catch {
      notify("Couldn't reach the server.", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader back={back} title={media.fileName}
        badge={usage.length ? <Badge tone="success">In use</Badge> : <Badge>Unused</Badge>}
        actions={<Button href={media.url} external size="sm"><FiExternalLink /> Open</Button>} />
      <div className="space-y-5">
        <Card className="flex items-center justify-center bg-slate-950/40">
          {media.mimeType.startsWith("image/")
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={media.url} alt={media.fileName} className="max-h-[26rem] max-w-full rounded-lg object-contain" />
            : <MediaThumb media={media} className="h-40 w-40" />}
        </Card>

        <Card title="Details">
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="text-slate-500">Type</dt><dd className="text-slate-200">{kind(media.mimeType)} <span className="text-slate-500">({media.mimeType})</span></dd>
            <dt className="text-slate-500">Stored</dt><dd className="text-slate-200">{uploaded ? "Uploaded to the database" : "Linked by URL"}</dd>
            <dt className="text-slate-500">Address</dt>
            <dd className="flex min-w-0 items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-md bg-slate-950/60 px-2 py-1 text-xs text-slate-300">{media.url}</code>
              <Button size="sm" variant="ghost" onClick={() => {
                navigator.clipboard.writeText(fullUrl).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }, () => notify("Couldn't copy the address.", "error"));
              }}>{copied ? <><FiCheck /> Copied</> : <><FiCopy /> Copy</>}</Button>
            </dd>
          </dl>
        </Card>

        <Card title="Used in" description="Where your draft uses this file.">
          {usage.length === 0 ? <p className="text-sm italic text-slate-500">Not used anywhere in the draft.</p> : (
            <ul className="space-y-1">
              {usage.map((u, i) => (
                <li key={i}><Link href={u.href} className="-mx-2 block rounded-lg px-2 py-1.5 text-sm text-sky-300 transition hover:bg-slate-800">{u.label}</Link></li>
              ))}
            </ul>
          )}
          {onLiveSite && usage.length === 0 && <p className="mt-2 text-sm text-amber-300">The live site still uses this file. Publish first, then it can be deleted.</p>}
        </Card>

        <Card title="Delete file" description={usage.length ? "Remove it from the places above first, then save the draft." : onLiveSite ? "Publish your draft first so the live site stops using it." : "This file is safe to delete."}>
          <Button variant="danger" disabled={deleting || usage.length > 0 || onLiveSite} onClick={() => { void remove(); }}><FiTrash2 /> {deleting ? "Deleting…" : "Delete file"}</Button>
        </Card>
      </div>
    </div>
  );
}
