"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiExternalLink, FiEye, FiEyeOff, FiInfo, FiMenu, FiMonitor, FiSend, FiSmartphone, FiTablet, FiX } from "react-icons/fi";
import { discardDraftAction, publishAction, saveDraftAction } from "@/app/dashboard/(app)/actions";
import type { SectionKey } from "@/lib/content/registry";
import { portfolioDocumentSchema, type MediaItem, type PortfolioDocument } from "@/lib/content/schema";
import type { PublishRecord } from "@/lib/content/store";
import { isMessage, type FromPreview, type ToPreview } from "@/lib/preview-protocol";
import { EditorContext, type ConfirmOptions, type DraftStatus, type EditorApi, type Issue } from "./EditorContext";
import { Badge, Button } from "./fields";
import { LogoMark } from "@/components/Logo";
import { activeNavItem, NAV_GROUPS, previewSectionFor } from "./nav";

const DEVICES = {
  desktop: { width: 1280, icon: <FiMonitor />, label: "Desktop" },
  tablet: { width: 820, icon: <FiTablet />, label: "Tablet" },
  mobile: { width: 390, icon: <FiSmartphone />, label: "Mobile" },
} as const;
type Device = keyof typeof DEVICES;

interface Toast { id: number; message: string; kind: "success" | "error" | "info" }

const STATUS: Record<DraftStatus, { text: string; tone: "warning" | "info" | "success" }> = {
  unsaved: { text: "Unsaved changes", tone: "warning" },
  draft: { text: "Draft saved · not live", tone: "info" },
  live: { text: "Live site is up to date", tone: "success" },
};

export function DashboardShell({
  initialDoc, initialSavedHash, initialPublished, initialHistory, user, children,
}: {
  initialDoc: PortfolioDocument;
  initialSavedHash: string;
  initialPublished: EditorApi["published"];
  initialHistory: PublishRecord[];
  user: EditorApi["user"];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [doc, setDoc] = useState(initialDoc);
  const [dirty, setDirty] = useState(false);
  const [savedHash, setSavedHash] = useState(initialSavedHash);
  const [published, setPublished] = useState(initialPublished);
  const [history, setHistory] = useState(initialHistory);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [busy, setBusy] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [device, setDevice] = useState<Device>("desktop");
  const [navOpen, setNavOpen] = useState(false);
  const [dialog, setDialog] = useState<{ options: ConfirmOptions; resolve: (ok: boolean) => void } | null>(null);

  const docRef = useRef(doc);
  docRef.current = doc;

  const notify = useCallback<EditorApi["notify"]>((message, kind = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 7000 : 3500);
  }, []);

  const confirm = useCallback<EditorApi["confirm"]>((options) => new Promise<boolean>((resolve) => setDialog({ options, resolve })), []);
  const closeDialog = (ok: boolean) => {
    dialog?.resolve(ok);
    setDialog(null);
  };

  // ---------------------------------------------------------------- persistence
  const validate = useCallback((): boolean => {
    const parsed = portfolioDocumentSchema.safeParse(docRef.current);
    if (parsed.success) {
      setIssues([]);
      return true;
    }
    setIssues(parsed.error.issues.slice(0, 20).map((i) => ({ path: i.path.join("."), message: i.message })));
    notify("Fix the highlighted problems first.", "error");
    return false;
  }, [notify]);

  const save = useCallback(async (): Promise<boolean> => {
    if (!validate()) return false;
    setBusy(true);
    try {
      const res = await saveDraftAction(docRef.current);
      if (!res.ok) {
        setIssues(res.issues ?? []);
        notify(res.error, "error");
        return false;
      }
      setDoc(res.data.doc);
      setSavedHash(res.data.hash);
      setDirty(false);
      notify("Draft saved. The live site is unchanged until you publish.", "success");
      return true;
    } catch {
      notify("Couldn't reach the server. Your changes are still here — try again.", "error");
      return false;
    } finally {
      setBusy(false);
    }
  }, [notify, validate]);

  const publish = useCallback(async (note: string): Promise<boolean> => {
    if (!validate()) return false;
    setBusy(true);
    try {
      const res = await publishAction(docRef.current, note);
      if (!res.ok) {
        setIssues(res.issues ?? []);
        notify(res.error, "error");
        return false;
      }
      setDoc(res.data.doc);
      setSavedHash(res.data.hash);
      setPublished({ doc: res.data.doc, hash: res.data.hash, publishedAt: res.data.record.publishedAt });
      setHistory((h) => [res.data.record, ...h]);
      setDirty(false);
      notify("Published. The live site has been updated.", "success");
      return true;
    } catch {
      notify("Couldn't reach the server. Nothing was published — try again.", "error");
      return false;
    } finally {
      setBusy(false);
    }
  }, [notify, validate]);

  const discard = useCallback(async () => {
    const ok = await confirm({
      title: "Discard unsaved changes?",
      body: "Everything you changed since the last save is dropped and the saved draft is loaded again.",
      confirmLabel: "Discard changes",
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await discardDraftAction();
      if (!res.ok) return notify(res.error, "error");
      setDoc(res.data.doc);
      setSavedHash(res.data.hash);
      setDirty(false);
      setIssues([]);
      notify("Unsaved changes discarded.", "info");
    } catch {
      notify("Couldn't reach the server.", "error");
    } finally {
      setBusy(false);
    }
  }, [confirm, notify]);

  const status: DraftStatus = dirty ? "unsaved" : savedHash !== published?.hash ? "draft" : "live";

  const api = useMemo<EditorApi>(() => ({
    doc,
    update: (mutate) => {
      setDoc((prev) => {
        const next = structuredClone(prev);
        mutate(next);
        return next;
      });
      setDirty(true);
    },
    replaceDoc: (next) => {
      setDoc(next);
      setDirty(true);
      setIssues([]);
    },
    // Media is persisted immediately on upload/delete; it isn't a draft change.
    addMedia: (media: MediaItem) => setDoc((prev) => ({ ...prev, media: [media, ...prev.media.filter((m) => m.id !== media.id)] })),
    removeMedia: (mediaId: string) => setDoc((prev) => ({ ...prev, media: prev.media.filter((m) => m.id !== mediaId) })),
    applySaved: (saved, hash) => {
      setDoc(saved);
      setSavedHash(hash);
      setDirty(false);
    },
    notify, confirm, status, dirty, busy, issues,
    clearIssues: () => setIssues([]),
    save, publish, discard, published, history, user,
  }), [doc, notify, confirm, status, dirty, busy, issues, save, publish, discard, published, history, user]);

  // Ctrl/Cmd+S saves; warn before leaving the dashboard with unsaved changes.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current();
      }
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [dirty]);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        dialog.resolve(false);
        setDialog(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  // ---------------------------------------------------------------- live preview
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewReady = useRef(false);
  const section = previewSectionFor(pathname);
  const sectionRef = useRef(section);
  sectionRef.current = section;
  const previewVisible = showPreview && section !== undefined;

  const postToPreview = useCallback((d: PortfolioDocument, s?: SectionKey) => {
    const win = iframeRef.current?.contentWindow;
    if (!win || !previewReady.current) return;
    win.postMessage({ type: "pf-preview:update", doc: d, section: s } satisfies ToPreview, window.location.origin);
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== iframeRef.current?.contentWindow) return;
      if (isMessage<FromPreview>(event.data, "pf-preview:ready")) {
        previewReady.current = true;
        postToPreview(docRef.current, sectionRef.current);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [postToPreview]);

  // Debounced so typing stays smooth.
  useEffect(() => {
    const t = setTimeout(() => postToPreview(doc), 120);
    return () => clearTimeout(t);
  }, [doc, postToPreview]);
  useEffect(() => {
    if (section) postToPreview(docRef.current, section);
  }, [section, postToPreview]);

  // Scale the device frame to fit the panel.
  const frameBox = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = frameBox.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [showPreview]);
  const deviceWidth = DEVICES[device].width;
  const scale = box.w ? Math.min(1, box.w / deviceWidth) : 1;

  // ---------------------------------------------------------------- render
  const current = activeNavItem(pathname);
  const onPublishPage = pathname === "/dashboard/publish";

  return (
    <EditorContext.Provider value={api}>
      <div className="dash flex h-screen bg-paper text-ink">
        {/* Sidebar */}
        {navOpen && <div className="fixed inset-0 z-40 bg-ink/30 lg:hidden" onClick={() => setNavOpen(false)} aria-hidden="true" />}
        <aside className={`${navOpen ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-line bg-side shadow-[20px_0_50px_-20px_rgb(29_28_26/0.4)] transition-transform lg:w-[248px] lg:shadow-none lg:static lg:translate-x-0`}>
          <div className="flex h-[60px] shrink-0 items-center gap-2.5 border-b border-line px-[18px]">
            <LogoMark className="h-[30px] w-[30px] shrink-0 text-ink" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-ink">Portfolio</p>
              <p className="truncate text-xs text-muted">Owner dashboard</p>
            </div>
            <button className="ml-auto rounded-md p-1.5 text-muted hover:bg-sand lg:hidden" onClick={() => setNavOpen(false)} aria-label="Close menu"><FiX /></button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-3.5" aria-label="Dashboard">
            {NAV_GROUPS.map((group, gi) => (
              <div key={gi} className="mb-3.5">
                {group.label && <p className="mb-1.5 px-2.5 text-xs font-semibold text-muted">{group.label}</p>}
                {group.items.map((item) => {
                  const active = current?.href === item.href;
                  const count = item.count?.(doc);
                  return (
                    <Link key={item.href} href={item.href} onClick={() => setNavOpen(false)} aria-current={active ? "page" : undefined}
                      className={`group flex h-[34px] items-center gap-2.5 rounded-[9px] px-2.5 text-sm transition ${active ? "bg-paper font-semibold text-ink shadow-[0_1px_2px_rgb(29_28_26/0.08),0_0_0_1px_rgb(29_28_26/0.11)]" : "text-ink-soft hover:bg-sand hover:text-ink"}`}>
                      <span className={active ? "text-ink" : "text-muted group-hover:text-ink-soft"}>{item.icon}</span>
                      <span className="flex-1 truncate">{item.label}</span>
                      {count !== undefined && <span className="text-xs tabular-nums text-muted">{count}</span>}
                      {item.href === "/dashboard/publish" && status !== "live" && <span className="h-[7px] w-[7px] rounded-full bg-signal" aria-label="Changes waiting to be published" />}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="shrink-0 border-t border-line p-3">
            <a href="/" target="_blank" rel="noopener noreferrer"
              className="flex h-[34px] items-center gap-2.5 rounded-[9px] px-2.5 text-sm text-ink-soft transition hover:bg-sand hover:text-ink">
              <FiExternalLink /> Open live site
            </a>
            <p className="truncate px-2.5 pt-1 text-xs text-muted" title={user.username}>Signed in as {user.username}</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar */}
          <header className="flex h-[60px] shrink-0 items-center gap-2.5 border-b border-line bg-paper px-3 sm:pl-7 sm:pr-5">
            <button className="rounded-lg p-2 text-ink-soft hover:bg-sand lg:hidden" onClick={() => setNavOpen(true)} aria-label="Open menu"><FiMenu size={18} /></button>
            <span className="truncate text-sm font-semibold text-ink">{current?.label ?? "Dashboard"}</span>
            <Badge tone={STATUS[status].tone} className="hidden md:inline-flex">{STATUS[status].text}</Badge>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              {section !== undefined && (
                <Button variant="ghost" size="sm" onClick={() => setShowPreview((v) => !v)} title={showPreview ? "Hide live preview" : "Show live preview"} className="hidden md:inline-flex">
                  {showPreview ? <FiEyeOff /> : <FiEye />} Preview
                </Button>
              )}
              {dirty && <Button variant="ghost" size="sm" disabled={busy} onClick={discard}>Discard</Button>}
              <Button size="sm" variant={dirty ? "primary" : "secondary"} disabled={busy || !dirty} onClick={() => { void save(); }} title="Ctrl/Cmd + S">{busy ? "Working…" : "Save draft"}</Button>
              {!onPublishPage && (
                <Button variant="success" size="sm" href="/dashboard/publish" disabled={status === "live"} title={status === "live" ? "Nothing to publish" : "Review changes and publish"}>
                  <FiSend /> Publish…
                </Button>
              )}
            </div>
          </header>

          <div className="flex min-h-0 flex-1">
            <main className={`min-w-0 flex-1 overflow-y-auto ${previewVisible ? "xl:max-w-[46rem]" : ""}`}>
              <div className="mx-auto w-full max-w-[880px] px-4 py-6 sm:px-10 sm:py-8">
                {issues.length > 0 && (
                  <div role="alert" className="mb-6 rounded-[14px] bg-err-bg px-4 py-3.5 text-sm text-err">
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <strong className="flex items-center gap-2"><FiAlertTriangle /> Can&apos;t save yet</strong>
                      <button onClick={() => setIssues([])} aria-label="Dismiss" className="rounded p-1 hover:bg-err/10"><FiX /></button>
                    </div>
                    <ul className="list-disc space-y-0.5 pl-5 text-[13px] leading-relaxed text-[#7c2a20]">
                      {issues.map((i, k) => <li key={k}><code className="font-mono text-xs text-err">{i.path}</code> — {i.message}</li>)}
                    </ul>
                  </div>
                )}
                {children}
              </div>
            </main>

            {/* Live preview: stays mounted while hidden so it doesn't reload between pages. Hidden with
                visibility, not display: a frame without a layout makes next/image warn about its sizes. */}
            {showPreview && (
              <section className={`hidden md:flex ${previewVisible ? "" : "md:invisible md:fixed md:inset-0"} min-w-0 flex-1 flex-col border-l border-line bg-side`} aria-label="Live preview">
                <div className="flex h-11 shrink-0 items-center gap-2.5 border-b border-line pl-4 pr-3 text-xs text-muted">
                  <span className="font-bold text-warn">Draft preview</span>
                  <span className="hidden truncate 2xl:inline">Visitors still see the published site</span>
                  <div className="ml-auto flex gap-1">
                    {(Object.keys(DEVICES) as Device[]).map((d) => (
                      <button key={d} title={DEVICES[d].label} aria-label={DEVICES[d].label} aria-pressed={device === d} onClick={() => setDevice(d)}
                        className={`rounded-[7px] p-1.5 transition ${device === d ? "bg-paper text-ink shadow-[0_0_0_1px_rgb(29_28_26/0.11)]" : "hover:bg-sand hover:text-ink"}`}>{DEVICES[d].icon}</button>
                    ))}
                    <a href="/dashboard/preview" target="_blank" rel="noopener noreferrer" title="Open the saved draft in a new tab" aria-label="Open the saved draft in a new tab"
                      className="rounded-[7px] p-1.5 transition hover:bg-sand hover:text-ink"><FiExternalLink /></a>
                  </div>
                </div>
                <div ref={frameBox} className="relative flex-1 overflow-hidden">
                  <iframe
                    ref={iframeRef}
                    src="/dashboard/preview"
                    title="Live preview"
                    className="absolute left-1/2 top-0 origin-top border-0 bg-paper"
                    style={{ width: deviceWidth, height: box.h / scale || "100%", transform: `translateX(-50%) scale(${scale})` }}
                  />
                </div>
              </section>
            )}
          </div>
        </div>

        {/* Confirmation dialog */}
        {dialog && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center bg-ink/30 p-4" onClick={() => closeDialog(false)}>
            <div role="alertdialog" aria-modal="true" aria-labelledby="dash-dialog-title" onClick={(e) => e.stopPropagation()}
              className="pop w-full max-w-[440px] rounded-[18px] bg-raised p-6 shadow-[0_30px_70px_-20px_rgb(29_28_26/0.45),0_0_0_1px_rgb(29_28_26/0.11)]">
              <h2 id="dash-dialog-title" className="display text-[19px] leading-snug tracking-[-0.02em]">{dialog.options.title}</h2>
              {dialog.options.body && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{dialog.options.body}</p>}
              {dialog.options.items && dialog.options.items.length > 0 && (
                <ul className="mt-3 max-h-48 list-disc space-y-1 overflow-y-auto pl-5 text-sm text-ink">
                  {dialog.options.items.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              )}
              <div className="mt-6 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => closeDialog(false)}>{dialog.options.cancelLabel ?? "Cancel"}</Button>
                <Button variant={dialog.options.danger ? "destructive" : "primary"} autoFocus onClick={() => closeDialog(true)}>
                  {dialog.options.confirmLabel ?? "Confirm"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Toasts */}
        <div className="pointer-events-none fixed bottom-5 right-5 z-[200] flex flex-col items-end gap-2" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} role={t.kind === "error" ? "alert" : "status"}
              className="pop pointer-events-auto flex w-[360px] max-w-[calc(100vw-2.5rem)] items-start gap-2.5 rounded-[14px] bg-ink px-3.5 py-3 text-sm leading-snug text-paper shadow-[0_20px_40px_-18px_rgb(29_28_26/0.55)]">
              <span className={`mt-px shrink-0 ${t.kind === "error" ? "text-[#f39a86]" : t.kind === "success" ? "text-[#8fd1a8]" : "text-[#d9d3c7]"}`}>
                {t.kind === "error" ? <FiAlertCircle size={17} /> : t.kind === "success" ? <FiCheckCircle size={17} /> : <FiInfo size={17} />}
              </span>
              <span className="flex-1">{t.message}</span>
              <button type="button" aria-label="Dismiss" onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))}
                className="-m-1 rounded p-1 text-paper/55 transition-colors hover:text-paper"><FiX size={15} /></button>
            </div>
          ))}
        </div>
      </div>
    </EditorContext.Provider>
  );
}
