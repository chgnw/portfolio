"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { FiAlertCircle, FiArrowDown, FiArrowUp, FiEdit2, FiInbox, FiPlus, FiSearch, FiTrash2 } from "react-icons/fi";
import { COLLECTIONS, type CollectionDef, type CollectionKey } from "../collections";
import { useEditor } from "../EditorContext";
import { Badge, Button, Card, EmptyState, inputCls, PageHeader, Switch, Toggle } from "../fields";

type Item = { id: string; isActive: boolean };

/** Shared delete flow: explains why a delete is blocked, otherwise asks for confirmation. */
function useDelete(def: CollectionDef<Item>) {
  const { doc, update, confirm, notify } = useEditor();
  return async (item: Item): Promise<boolean> => {
    const name = def.title(item, doc);
    const blocked = def.blockDelete?.(item, doc);
    if (blocked) {
      await confirm({ title: `"${name}" can't be deleted yet`, body: blocked, confirmLabel: "OK", cancelLabel: "Close" });
      return false;
    }
    const ok = await confirm({
      title: `Delete "${name}"?`,
      body: "It is removed from your draft. The live site keeps showing it until you publish, and Discard brings it back before you save.",
      confirmLabel: `Delete ${def.singular}`,
      danger: true,
    });
    if (!ok) return false;
    update((d) => def.write(d, def.items(d).filter((x) => x.id !== item.id)));
    notify(`Deleted "${name}" from the draft.`, "info");
    return true;
  };
}

// ----------------------------------------------------------------------------- list
export function CollectionList({ collection }: { collection: CollectionKey }) {
  const def = COLLECTIONS[collection] as CollectionDef<Item>;
  const { doc, update } = useEditor();
  const remove = useDelete(def);
  const [query, setQuery] = useState("");
  const base = `/dashboard/${def.slug}`;
  const all = def.items(doc);
  const q = query.trim().toLowerCase();
  const items = q ? all.filter((x) => `${def.title(x, doc)} ${def.subtitle?.(x, doc) ?? ""}`.toLowerCase().includes(q)) : all;
  const hidden = all.filter((x) => !x.isActive).length;

  const move = (id: string, d: number) =>
    update((draft) => {
      const list = [...def.items(draft)];
      const i = list.findIndex((x) => x.id === id);
      const j = i + d;
      if (i < 0 || j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      def.write(draft, list);
    });
  const setActive = (id: string, isActive: boolean) =>
    update((draft) => {
      const item = def.items(draft).find((x) => x.id === id);
      if (item) item.isActive = isActive;
    });

  return (
    <div>
      <PageHeader
        title={def.plural}
        description={def.description}
        actions={<Button variant="primary" href={`${base}/new`}><FiPlus /> New {def.singular}</Button>}
      />

      {all.length === 0 ? (
        <EmptyState
          icon={<FiInbox />}
          title={`No ${def.plural.toLowerCase()} yet`}
          body="Create the first one — it stays in your draft until you publish."
          action={<Button variant="primary" href={`${base}/new`}><FiPlus /> New {def.singular}</Button>}
        />
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <p className="text-sm text-slate-400">
              {all.length} {all.length === 1 ? "entry" : "entries"}
              {hidden > 0 && <> · {hidden} {def.activeLabel === "Active" ? "inactive" : "hidden"}</>}
            </p>
            {all.length > 6 && (
              <div className="relative ml-auto w-full max-w-xs">
                <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input className={`${inputCls} pl-9`} placeholder={`Search ${def.plural.toLowerCase()}…`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
              </div>
            )}
          </div>

          <ul className="space-y-2">
            {items.map((item) => {
              const index = all.indexOf(item);
              const subtitle = def.subtitle?.(item, doc);
              return (
                <li key={item.id}
                  className={`flex items-center gap-3 rounded-xl border bg-slate-900/60 px-3 py-2.5 transition hover:border-slate-600 ${item.isActive ? "border-slate-800" : "border-dashed border-slate-700"}`}>
                  {def.reorder && !q && (
                    <div className="flex flex-col">
                      <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => move(item.id, -1)} className="rounded p-0.5 text-slate-500 hover:text-slate-100 disabled:opacity-25"><FiArrowUp size={14} /></button>
                      <button type="button" aria-label="Move down" disabled={index === all.length - 1} onClick={() => move(item.id, 1)} className="rounded p-0.5 text-slate-500 hover:text-slate-100 disabled:opacity-25"><FiArrowDown size={14} /></button>
                    </div>
                  )}
                  <Link href={`${base}/${item.id}`} className={`flex min-w-0 flex-1 items-center gap-3 ${item.isActive ? "" : "opacity-60"}`}>
                    {def.thumb?.(item, doc)}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-slate-100">{def.title(item, doc)}</span>
                      {subtitle && <span className="block truncate text-xs text-slate-500">{subtitle}</span>}
                    </span>
                  </Link>
                  {!item.isActive && <Badge className="hidden sm:inline-flex">{def.activeLabel === "Active" ? "Inactive" : "Hidden"}</Badge>}
                  <Switch checked={item.isActive} onChange={(v) => setActive(item.id, v)} label={def.activeLabel} />
                  <Button variant="ghost" size="icon" title="Edit" href={`${base}/${item.id}`}><FiEdit2 /></Button>
                  <Button variant="ghost" size="icon" title="Delete" onClick={() => { void remove(item); }}><FiTrash2 className="text-red-400" /></Button>
                </li>
              );
            })}
          </ul>
          {items.length === 0 && <p className="py-8 text-center text-sm italic text-slate-500">Nothing matches “{query}”.</p>}
          {def.reorder && all.length > 1 && <p className="mt-3 text-xs text-slate-500">Use the arrows to change the order shown on the site.</p>}
        </>
      )}
    </div>
  );
}

function Problems({ problems }: { problems: string[] }) {
  if (problems.length === 0) return null;
  return (
    <div role="alert" className="flex gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-200">
      <FiAlertCircle className="mt-0.5 shrink-0" />
      <ul className="space-y-0.5">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
    </div>
  );
}

// ----------------------------------------------------------------------------- new
export function CollectionNew({ collection }: { collection: CollectionKey }) {
  const def = COLLECTIONS[collection] as CollectionDef<Item>;
  const { doc, update, notify } = useEditor();
  const router = useRouter();
  const base = `/dashboard/${def.slug}`;
  const [item, setItem] = useState<Item>(() => def.blank(doc));
  const [tried, setTried] = useState(false);
  const problems = def.problems?.(item, doc) ?? [];

  const create = () => {
    setTried(true);
    if (problems.length) return;
    update((d) => def.write(d, [...def.items(d), item]));
    notify(`Added "${def.title(item, doc)}" to the draft.`, "success");
    router.push(base);
  };

  return (
    <div>
      <PageHeader
        back={{ href: base, label: def.plural }}
        title={`New ${def.singular}`}
        description="Fill in the details, then add it to your draft. Nothing reaches the live site until you publish."
      />
      <div className="space-y-5">
        <def.Form value={item} onChange={(patch) => setItem((prev) => ({ ...prev, ...patch }))} />
        <Card>
          <Toggle label={def.activeLabel} hint={def.activeHint} checked={item.isActive} onChange={(isActive) => setItem((prev) => ({ ...prev, isActive }))} />
        </Card>
        {tried && <Problems problems={problems} />}
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={create}><FiPlus /> Add {def.singular}</Button>
          <Button href={base} variant="ghost">Cancel</Button>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------- edit
export function CollectionEdit({ collection }: { collection: CollectionKey }) {
  const def = COLLECTIONS[collection] as CollectionDef<Item>;
  const { doc, update } = useEditor();
  const remove = useDelete(def);
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const base = `/dashboard/${def.slug}`;
  const all = def.items(doc);
  const index = all.findIndex((x) => x.id === id);
  const item = all[index];

  if (!item) {
    return (
      <div>
        <PageHeader back={{ href: base, label: def.plural }} title={`${def.singular[0].toUpperCase()}${def.singular.slice(1)} not found`} />
        <EmptyState icon={<FiInbox />} title="This entry is not in your draft"
          body="It may have been deleted, or unsaved changes were discarded."
          action={<Button href={base}>Back to {def.plural.toLowerCase()}</Button>} />
      </div>
    );
  }

  const patch = (p: Partial<Item>) =>
    update((d) => {
      const target = def.items(d).find((x) => x.id === id);
      if (target) Object.assign(target, p);
    });
  const move = (d: number) =>
    update((draft) => {
      const list = [...def.items(draft)];
      const j = index + d;
      if (j < 0 || j >= list.length) return;
      [list[index], list[j]] = [list[j], list[index]];
      def.write(draft, list);
    });

  return (
    <div>
      <PageHeader
        back={{ href: base, label: def.plural }}
        title={def.title(item, doc)}
        badge={item.isActive ? <Badge tone="success">{def.activeLabel === "Active" ? "Active" : "Visible"}</Badge> : <Badge>{def.activeLabel === "Active" ? "Inactive" : "Hidden"}</Badge>}
        description={`Editing this ${def.singular}. Changes appear in the preview straight away and are stored when you save the draft.`}
        actions={<Button variant="danger" size="sm" onClick={async () => { if (await remove(item)) router.push(base); }}><FiTrash2 /> Delete</Button>}
      />
      <div className="space-y-5">
        <Problems problems={def.problems?.(item, doc) ?? []} />
        <def.Form value={item} onChange={patch} />
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <Toggle label={def.activeLabel} hint={def.activeHint} checked={item.isActive} onChange={(isActive) => patch({ isActive })} />
          {def.reorder && all.length > 1 && (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              Position {index + 1} of {all.length}
              <Button variant="secondary" size="icon" title="Move earlier" disabled={index === 0} onClick={() => move(-1)}><FiArrowUp /></Button>
              <Button variant="secondary" size="icon" title="Move later" disabled={index === all.length - 1} onClick={() => move(1)}><FiArrowDown /></Button>
            </div>
          )}
        </Card>
        <div className="flex flex-wrap items-center gap-2">
          <Button href={base} variant="primary">Done</Button>
          <Button href={`${base}/new`} variant="ghost"><FiPlus /> Add another</Button>
        </div>
      </div>
    </div>
  );
}
