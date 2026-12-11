"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { FiAlertCircle, FiEdit2, FiInbox, FiPlus, FiSearch, FiTrash2 } from "react-icons/fi";
import { deleteConfirmation, deleteLibraryItem, usageOf, usageOfMany } from "@/lib/content/references";
import { COLLECTIONS, type CollectionDef, type CollectionKey } from "../collections";
import { useEditor } from "../EditorContext";
import { Badge, Button, Card, Checkbox, EmptyState, inputCls, PageHeader, Switch, Toggle } from "../fields";
import { GripIcon, moveItem, useSortable } from "../sortable";

type Item = { id: string; isActive: boolean };

/**
 * Shared delete flow. Library data (organizations, technologies) is first
 * removed from everything that uses it; the confirmation lists the visible
 * entries that still use it.
 */
function useDelete(def: CollectionDef<Item>) {
  const { doc, update, confirm, notify } = useEditor();
  return async (item: Item): Promise<boolean> => {
    const name = def.title(item, doc);
    if (def.library) {
      const ref = { kind: def.library, id: item.id };
      const usage = usageOf(doc, ref);
      const text = deleteConfirmation(`"${name}"`, usage);
      const ok = await confirm({
        ...text,
        body: `${text.body} The live site keeps showing it until you publish.`,
        confirmLabel: usage.some((u) => u.visible) ? "Delete anyway" : `Delete ${def.singular}`,
        danger: true,
      });
      if (!ok) return false;
      update((d) => deleteLibraryItem(d, ref));
      notify(usage.length ? `Deleted "${name}" and removed it from ${usage.length} place${usage.length === 1 ? "" : "s"}.` : `Deleted "${name}" from the draft.`, "info");
      return true;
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

/** Bulk delete for library data: one confirmation for all selected items. */
function useDeleteMany(def: CollectionDef<Item>) {
  const { doc, update, confirm, notify } = useEditor();
  return async (items: Item[]): Promise<boolean> => {
    if (!def.library || items.length === 0) return false;
    const kind = def.library;
    const refs = items.map((x) => ({ kind, id: x.id }));
    const usage = usageOfMany(doc, refs);
    const subject = items.length === 1 ? `"${def.title(items[0], doc)}"` : `${items.length} ${def.plural.toLowerCase()}`;
    const text = deleteConfirmation(subject, usage);
    const ok = await confirm({
      ...text,
      body: `${text.body} The live site keeps showing ${items.length === 1 ? "it" : "them"} until you publish.`,
      confirmLabel: usage.some((u) => u.visible) ? "Delete anyway" : `Delete ${items.length === 1 ? def.singular : def.plural.toLowerCase()}`,
      danger: true,
    });
    if (!ok) return false;
    update((d) => refs.forEach((ref) => deleteLibraryItem(d, ref)));
    notify(`Deleted ${subject}${usage.length ? ` and removed ${items.length === 1 ? "it" : "them"} from ${usage.length} place${usage.length === 1 ? "" : "s"}` : ""}.`, "info");
    return true;
  };
}

// ----------------------------------------------------------------------------- list
export function CollectionList({ collection }: { collection: CollectionKey }) {
  const def = COLLECTIONS[collection] as CollectionDef<Item>;
  const { doc, update } = useEditor();
  const remove = useDelete(def);
  const removeMany = useDeleteMany(def);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const base = `/dashboard/${def.slug}`;
  const all = def.items(doc);
  const q = query.trim().toLowerCase();
  const items = q ? all.filter((x) => `${def.title(x, doc)} ${def.subtitle?.(x, doc) ?? ""}`.toLowerCase().includes(q)) : all;
  const hidden = all.filter((x) => !x.isActive).length;

  // Bulk selection (library data only). "Select all" covers the rows currently listed.
  const bulk = !!def.library;
  const chosen = all.filter((x) => selected.has(x.id));
  const allListed = items.length > 0 && items.every((x) => selected.has(x.id));
  const someListed = items.some((x) => selected.has(x.id));
  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const toggleAll = (on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      items.forEach((x) => (on ? next.add(x.id) : next.delete(x.id)));
      return next;
    });
  const deleteSelected = async () => {
    if (await removeMany(chosen)) setSelected(new Set());
  };

  const canSort = !!def.reorder && !q && all.length > 1;
  const sortable = useSortable(all.length, (from, to) => update((draft) => def.write(draft, moveItem(def.items(draft), from, to))));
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
            {bulk && (
              <label className="flex items-center gap-2 pl-3 text-sm text-muted">
                <Checkbox checked={allListed} indeterminate={someListed} onChange={toggleAll} label={allListed ? "Deselect all" : "Select all"} />
                {chosen.length > 0 ? <span className="font-medium text-ink">{chosen.length} selected</span> : "Select all"}
              </label>
            )}
            {bulk && chosen.length > 0 && (
              <>
                <Button variant="danger" size="sm" onClick={() => { void deleteSelected(); }}><FiTrash2 /> Delete selected</Button>
                <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>Clear</Button>
              </>
            )}
            <p className="text-sm text-muted">
              {all.length} {all.length === 1 ? "entry" : "entries"}
              {hidden > 0 && <> · {hidden} {def.activeLabel === "Active" ? "inactive" : "hidden"}</>}
            </p>
            {all.length > 6 && (
              <div className="relative ml-auto w-full max-w-xs">
                <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input className={`${inputCls} pl-9`} placeholder={`Search ${def.plural.toLowerCase()}…`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
              </div>
            )}
          </div>

          <ul className="overflow-hidden rounded-2xl border border-line bg-[var(--color-raised)]">
            {items.map((item) => {
              const index = all.indexOf(item);
              const subtitle = def.subtitle?.(item, doc);
              const drop = canSort ? sortable.dropAt(index) : null;
              return (
                <li key={item.id} {...(canSort ? sortable.itemProps(index) : {})}
                  className={`group/row relative flex items-center gap-3 border-b border-line px-3 py-3 transition-colors last:border-b-0 hover:bg-paper
                    data-[dragging]:rounded-xl data-[dragging]:border-transparent data-[dragging]:bg-[var(--color-raised)] data-[dragging]:shadow-[0_18px_36px_-16px_rgb(29_28_26/0.45),0_0_0_1px_rgb(29_28_26/0.16)]`}>
                  {drop && <span aria-hidden className={`pointer-events-none absolute inset-x-3 h-0.5 rounded-full bg-signal ${drop === "before" ? "-top-px" : "-bottom-px"}`} />}
                  {bulk && <Checkbox checked={selected.has(item.id)} onChange={(v) => toggle(item.id, v)} label={`Select ${def.title(item, doc)}`} />}
                  {canSort && (
                    <button {...sortable.handleProps(index, `Drag ${def.title(item, doc)} to reorder`)}
                      className="flex h-8 w-6 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:text-ink group-data-[dragging]/row:text-ink">
                      <GripIcon size={18} />
                    </button>
                  )}
                  <Link href={`${base}/${item.id}`} className={`flex min-w-0 flex-1 items-center gap-3 ${item.isActive ? "" : "opacity-60"}`}>
                    {def.thumb?.(item, doc)}
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold text-ink">{def.title(item, doc)}</span>
                      {subtitle && <span className="block truncate text-[13px] text-muted">{subtitle}</span>}
                    </span>
                  </Link>
                  {!item.isActive && <Badge className="hidden sm:inline-flex">{def.activeLabel === "Active" ? "Inactive" : "Hidden"}</Badge>}
                  <Switch checked={item.isActive} onChange={(v) => setActive(item.id, v)} label={def.activeLabel} />
                  <Button variant="ghost" size="icon" title="Edit" href={`${base}/${item.id}`}><FiEdit2 /></Button>
                  <Button variant="ghost" size="icon" title="Delete" onClick={() => { void remove(item); }}><FiTrash2 className="text-err" /></Button>
                </li>
              );
            })}
          </ul>
          {items.length === 0 && <p className="py-8 text-center text-sm italic text-muted">Nothing matches “{query}”.</p>}
          {canSort && <p className="mt-3 text-xs text-muted">Drag a row by its handle to change the order shown on the site.</p>}
        </>
      )}
    </div>
  );
}

function Problems({ problems }: { problems: string[] }) {
  if (problems.length === 0) return null;
  return (
    <div role="alert" className="flex gap-2.5 rounded-xl border border-warn/30 bg-warn-bg p-3.5 text-sm text-warn">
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
            <p className="text-sm text-muted">Position {index + 1} of {all.length} · drag it in the {def.plural.toLowerCase()} list to change</p>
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
