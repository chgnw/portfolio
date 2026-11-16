"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FiChevronRight, FiRotateCcw } from "react-icons/fi";
import { SECTION_BY_KEY, SECTION_DEFINITIONS, SECTION_KEYS, type SectionKey } from "@/lib/content/registry";
import { useEditor } from "../EditorContext";
import { Badge, Button, Card, EmptyState, PageHeader, Switch, TextArea, TextInput, Toggle } from "../fields";

/** Sections that can be hidden (Home and the site-wide texts always stay). */
const canHide = (key: SectionKey) => key !== "global" && key !== "home";

export function TextsIndex() {
  const { doc, update } = useEditor();
  return (
    <div>
      <PageHeader title="Texts & sections" description="Every heading, tagline, button label and navbar label on the site, grouped by section. You can also hide whole sections here." />
      <ul className="space-y-2">
        {SECTION_DEFINITIONS.map((def) => {
          const section = doc.sections.find((s) => s.key === def.key);
          const custom = def.texts.filter((t) => (section?.texts[t.key] ?? "").trim() && section?.texts[t.key] !== t.fallback).length;
          const active = section?.isActive ?? true;
          return (
            <li key={def.key} className={`flex items-center gap-3 rounded-xl border bg-slate-900/60 px-4 py-3 transition hover:border-slate-600 ${active ? "border-slate-800" : "border-dashed border-slate-700"}`}>
              <Link href={`/dashboard/texts/${def.key}`} className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-medium text-slate-100">
                  {def.title}
                  {def.key !== "global" && <span className="font-normal text-slate-500">· navbar “{section?.navLabel || def.defaultNavLabel}”</span>}
                </span>
                <span className="mt-0.5 block truncate text-xs text-slate-500">{def.description}</span>
              </Link>
              <Badge className="hidden sm:inline-flex">{custom} of {def.texts.length} customised</Badge>
              {!active && <Badge tone="warning">Hidden</Badge>}
              {canHide(def.key) && (
                <Switch checked={active} label="Show this section" onChange={(v) => update((d) => {
                  const s = d.sections.find((x) => x.key === def.key);
                  if (s) s.isActive = v;
                })} />
              )}
              <Button variant="ghost" size="icon" title={`Edit ${def.title} texts`} href={`/dashboard/texts/${def.key}`}><FiChevronRight /></Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function TextsSection() {
  const { doc, update } = useEditor();
  const { section: param } = useParams<{ section: string }>();
  const sectionKey = (SECTION_KEYS as readonly string[]).includes(param) ? (param as SectionKey) : null;
  const section = sectionKey ? doc.sections.find((s) => s.key === sectionKey) : undefined;
  const back = { href: "/dashboard/texts", label: "Texts & sections" };

  if (!sectionKey || !section) {
    return (
      <div>
        <PageHeader back={back} title="Section not found" />
        <EmptyState title="There is no section with that name" action={<Button href={back.href}>Back to all sections</Button>} />
      </div>
    );
  }

  const def = SECTION_BY_KEY[sectionKey];
  type S = typeof section;
  const set = (mutate: (s: S) => void) =>
    update((d) => {
      const s = d.sections.find((x) => x.key === sectionKey);
      if (s) mutate(s);
    });

  return (
    <div>
      <PageHeader back={back} title={`${def.title} texts`} description={`${def.description} Empty fields show the grey placeholder text.`}
        badge={!section.isActive ? <Badge tone="warning">Hidden</Badge> : undefined} />
      <div className="space-y-5">
        {sectionKey !== "global" && (
          <Card title="Navigation" className="space-y-4">
            <div className="max-w-sm">
              <TextInput label="Navbar label" value={section.navLabel} placeholder={def.defaultNavLabel} maxLength={60} onChange={(v) => set((s) => { s.navLabel = v; })} />
            </div>
            {canHide(sectionKey) && (
              <Toggle label="Show this section" hint="Hidden sections disappear from the navbar and the page." checked={section.isActive} onChange={(v) => set((s) => { s.isActive = v; })} />
            )}
          </Card>
        )}
        <Card title="Texts" className="space-y-5">
          {def.texts.map((slot) => {
            const value = section.texts[slot.key] ?? "";
            const props = {
              label: slot.label,
              value,
              placeholder: slot.fallback || "(optional — hidden when empty)",
              onChange: (v: string) => set((s) => { s.texts[slot.key] = v; }),
            };
            return (
              <div key={slot.key} className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  {slot.multiline ? <TextArea rows={2} maxLength={5000} {...props} /> : <TextInput maxLength={5000} {...props} />}
                </div>
                <Button variant="ghost" size="icon" title="Reset to the default text" disabled={!value} onClick={() => set((s) => { s.texts[slot.key] = ""; })}><FiRotateCcw /></Button>
              </div>
            );
          })}
        </Card>
        <Button href={back.href} variant="primary">Done</Button>
      </div>
    </div>
  );
}
