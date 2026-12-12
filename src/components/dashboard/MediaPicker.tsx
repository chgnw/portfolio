"use client";

import { useRef, useState } from "react";
import { FiFileText, FiImage, FiUpload, FiX } from "react-icons/fi";
import { uploadMediaAction, addMediaUrlAction } from "@/app/dashboard/(app)/actions";
import type { MediaItem } from "@/lib/content/schema";
import { useEditor } from "./EditorContext";
import { Button, inputCls, labelCls } from "./fields";

export function MediaThumb({ media, className = "h-16 w-16" }: { media: MediaItem | undefined; className?: string }) {
  if (!media) {
    return (
      <div className={`${className} flex items-center justify-center rounded-md border border-dashed border-line-strong text-muted`}>
        <FiImage />
      </div>
    );
  }
  if (media.mimeType === "application/pdf") {
    return (
      <div className={`${className} flex flex-col items-center justify-center rounded-md bg-sand text-ink-soft text-[10px]`}>
        <FiFileText size={20} />
        PDF
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={media.url} alt={media.fileName} className={`${className} rounded-md bg-sand object-contain p-1`} />;
}

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"];
export const ACCEPTED_TYPES = { image: IMAGE_TYPES, pdf: ["application/pdf"], any: [...IMAGE_TYPES, "application/pdf"] };
const MAX_BYTES = 10 * 1024 * 1024;

/** Uploads one file. Never throws: problems come back as a message. */
export async function uploadFile(file: File): Promise<{ ok: true; media: MediaItem } | { ok: false; error: string }> {
  // Checked again on the server (by the file's real bytes); this just fails fast.
  if (file.size > MAX_BYTES) return { ok: false, error: "Larger than 10 MB." };
  if (file.size === 0) return { ok: false, error: "The file is empty." };
  if (file.type && !ACCEPTED_TYPES.any.includes(file.type)) return { ok: false, error: "Only PNG, JPEG, WebP, GIF, AVIF or PDF." };
  try {
    const fd = new FormData();
    fd.set("file", file);
    const res = await uploadMediaAction(fd);
    return res.ok ? { ok: true, media: res.data.media } : { ok: false, error: res.error };
  } catch {
    return { ok: false, error: "Upload failed. Check your connection and try again." };
  }
}

/**
 * Pick from the library, upload, or register a URL. By default one file is
 * picked and the dialog closes. With `multiple`, library files are ticked and
 * added together, and several files can be uploaded in one go.
 */
export function MediaLibraryModal({
  onSelect, onClose, accept = "image", multiple,
}: {
  onSelect: (items: MediaItem[]) => void;
  onClose: () => void;
  accept?: "image" | "pdf" | "any";
  /** `max`: how many more files fit; `exclude`: media ids that were already added. */
  multiple?: { max: number; exclude: string[] };
}) {
  const { doc, addMedia, notify } = useEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<MediaItem[]>([]);
  /** Label shown while something is being stored; null when idle. */
  const [busy, setBusy] = useState<string | null>(null);
  const room = multiple ? multiple.max - picked.length : 1;

  const items = doc.media.filter((m) => {
    if (accept === "image" && !m.mimeType.startsWith("image/")) return false;
    if (accept === "pdf" && m.mimeType !== "application/pdf") return false;
    return m.fileName.toLowerCase().includes(query.toLowerCase());
  });

  // Closing halfway would lose track of the files still being uploaded.
  const close = () => { if (!busy) onClose(); };

  /** Hands over everything ticked plus `added` (the same file is never added twice), then closes. */
  const finish = (added: MediaItem[]) => {
    const unique = new Map([...picked, ...added].map((m) => [m.id, m]));
    multiple?.exclude.forEach((id) => unique.delete(id));
    if (unique.size) onSelect([...unique.values()]);
    else notify("Those files were already added.", "info");
    onClose();
  };

  const uploadFiles = async (files: File[]) => {
    const batch = files.slice(0, room);
    const added: MediaItem[] = [];
    // One request per file, in order: the upload limit applies to each file, not to the batch.
    for (const [i, file] of batch.entries()) {
      setBusy(batch.length > 1 ? `Uploading ${i + 1} of ${batch.length}…` : "Uploading…");
      const res = await uploadFile(file);
      if (res.ok) {
        addMedia(res.media);
        added.push(res.media);
      } else notify(`${file.name}: ${res.error}`, "error");
    }
    setBusy(null);
    if (files.length > batch.length) notify(`Only ${batch.length} of ${files.length} files fit; the rest were skipped.`, "error");
    if (added.length) finish(added);
  };

  const addUrl = async () => {
    setBusy("Adding…");
    try {
      const res = await addMediaUrlAction(url, "");
      if (!res.ok) return notify(res.error, "error");
      addMedia(res.data.media);
      finish([res.data.media]);
    } catch {
      notify("Couldn't reach the server.", "error");
    } finally {
      setBusy(null);
    }
  };

  const pick = (m: MediaItem) => {
    if (!multiple) return finish([m]);
    if (picked.some((x) => x.id === m.id)) setPicked(picked.filter((x) => x.id !== m.id));
    else if (room > 0) setPicked([...picked, m]);
    else notify(`You can add ${multiple.max} more at most.`, "error");
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/30 p-4" onClick={close}>
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col pop rounded-2xl border border-line-strong bg-side shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line p-4">
          <h3 className="font-semibold text-ink">Media library</h3>
          <Button variant="ghost" size="icon" title="Close" disabled={!!busy} onClick={close}><FiX /></Button>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
          <input ref={fileRef} type="file" hidden multiple={!!multiple} accept={ACCEPTED_TYPES[accept].join(",")}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (files.length) void uploadFiles(files);
            }} />
          <Button variant="primary" disabled={!!busy || room <= 0} onClick={() => fileRef.current?.click()}>
            <FiUpload /> {busy ?? (multiple ? "Upload files" : "Upload file")}
          </Button>
          <span className="text-xs text-muted">or</span>
          <input className={`${inputCls} max-w-xs`} placeholder="https://… or /path/in/public.png" value={url} onChange={(e) => setUrl(e.target.value)} />
          <Button disabled={!url || !!busy || room <= 0} onClick={() => { void addUrl(); }}>Add URL</Button>
          <input className={`${inputCls} ml-auto max-w-[12rem]`} placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="grid flex-1 grid-cols-3 gap-3 overflow-y-auto p-4 sm:grid-cols-5">
          {items.length === 0 && <p className="col-span-full text-sm italic text-muted">No files yet — upload one above.</p>}
          {items.map((m) => {
            const order = picked.findIndex((x) => x.id === m.id) + 1;
            const used = !!multiple?.exclude.includes(m.id);
            return (
              <button key={m.id} type="button" disabled={used || !!busy} aria-pressed={multiple ? order > 0 : undefined} onClick={() => pick(m)}
                className={`group relative flex flex-col items-center gap-1 rounded-lg border p-2 disabled:cursor-not-allowed disabled:opacity-50 ${order ? "border-ink ring-1 ring-ink" : "border-line enabled:hover:border-ink"}`}>
                <MediaThumb media={m} className="h-20 w-full" />
                <span className="w-full truncate text-[11px] text-muted group-enabled:group-hover:text-ink">{used ? "Already added" : m.fileName}</span>
                {order > 0 && <span className="absolute right-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-bold text-paper">{order}</span>}
              </button>
            );
          })}
        </div>
        {multiple && (
          <div className="flex items-center justify-between gap-3 border-t border-line p-4">
            <p className="text-xs text-muted">{picked.length ? `${picked.length} selected, added in this order.` : "Click files to select several, or upload them together."}</p>
            <Button variant="primary" disabled={!picked.length || !!busy} onClick={() => finish([])}>
              Add {picked.length || ""} {picked.length === 1 ? "file" : "files"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function MediaPicker({
  label, value, onChange, accept = "image", hint,
}: { label: string; value: string | null; onChange: (id: string | null) => void; accept?: "image" | "pdf" | "any"; hint?: string }) {
  const { doc } = useEditor();
  const [open, setOpen] = useState(false);
  const media = value ? doc.media.find((m) => m.id === value) : undefined;
  return (
    <div className="space-y-1">
      <span className={labelCls}>{label}</span>
      <div className="flex items-center gap-3">
        <MediaThumb media={media} />
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-2">
            <Button onClick={() => setOpen(true)}>{media ? "Change" : "Choose"}</Button>
            {media && <Button variant="ghost" onClick={() => onChange(null)}>Remove</Button>}
          </div>
          <span className="max-w-[14rem] truncate text-xs text-muted">{media?.fileName ?? hint ?? "Placeholder will be shown"}</span>
        </div>
      </div>
      {open && <MediaLibraryModal accept={accept} onClose={() => setOpen(false)} onSelect={([m]) => onChange(m.id)} />}
    </div>
  );
}
