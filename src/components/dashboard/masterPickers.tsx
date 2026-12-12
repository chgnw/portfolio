"use client";

import Link from "next/link";
import { FiX } from "react-icons/fi";
import { newId } from "@/lib/ids";
import { useEditor } from "./EditorContext";
import { Field, inputCls, TextInput, Toggle } from "./fields";
import { MediaPicker } from "./MediaPicker";

const NEW = "__new__";

/**
 * Choose an organization (shared master data) and edit it inline. Editing here
 * updates the organization everywhere it is used.
 */
export function OrganizationPicker({ value, onChange, label }: { value: string; onChange: (id: string) => void; label: string }) {
  const { doc, update } = useEditor();
  const org = doc.organizations.find((o) => o.id === value);
  const usage = doc.experiences.filter((e) => e.organizationId === value).length + doc.educations.filter((e) => e.organizationId === value).length;

  const patch = (p: Partial<NonNullable<typeof org>>) =>
    update((d) => {
      const o = d.organizations.find((x) => x.id === value);
      if (o) Object.assign(o, p);
    });

  return (
    <div className="space-y-4 rounded-lg border border-line bg-paper p-4">
      <Field label={label}>
        {(id) => (
          <select id={id} className={inputCls} value={org ? value : ""} onChange={(e) => {
            if (e.target.value === NEW) {
              const created = { id: newId("organization"), isActive: true, name: "", websiteUrl: "", logoMediaId: null };
              update((d) => { d.organizations.push(created); });
              onChange(created.id);
            } else onChange(e.target.value);
          }}>
            {!org && <option value="">— select —</option>}
            {doc.organizations.map((o) => <option key={o.id} value={o.id}>{o.name || "(unnamed)"}</option>)}
            <option value={NEW}>+ New organization…</option>
          </select>
        )}
      </Field>
      {org && (
        <>
          {usage > 1 && <p className="text-xs text-warn">Shared by {usage} entries — changes below apply to all of them.</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Name" value={org.name} placeholder="e.g. Bina Nusantara University" onChange={(name) => patch({ name })} />
            <TextInput label="Website (optional)" value={org.websiteUrl} placeholder="https://…" onChange={(websiteUrl) => patch({ websiteUrl })} />
          </div>
          <MediaPicker label="Logo" value={org.logoMediaId} onChange={(logoMediaId) => patch({ logoMediaId })} />
        </>
      )}
    </div>
  );
}

const EMPLOYMENT_SUGGESTIONS = ["Full-time", "Part-time", "Intern", "Contract", "Freelance"];

/** Free-text employment type, suggesting the common ones and those already used. */
export function EmploymentTypeInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { doc } = useEditor();
  const options = [...new Set([...EMPLOYMENT_SUGGESTIONS, ...doc.experiences.map((e) => e.employmentType.trim()).filter(Boolean)])];
  return (
    <Field label="Employment type (optional)" hint="Shown as a small badge next to the role.">
      {(id) => (
        <>
          <input id={id} list="employment-types" className={inputCls} value={value} placeholder="e.g. Intern" maxLength={50}
            onChange={(e) => onChange(e.target.value)} />
          <datalist id="employment-types">
            {options.map((o) => <option key={o} value={o} />)}
          </datalist>
        </>
      )}
    </Field>
  );
}

/** Project tech stack: a dropdown over the Technologies library; picked ones become removable chips. */
export function TechnologyPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { doc } = useEditor();
  const byId = new Map(doc.technologies.map((t) => [t.id, t]));
  const available = doc.technologies.filter((t) => !value.includes(t.id));
  const label = (id: string) => {
    const t = byId.get(id);
    return `${t?.name || "(unnamed)"}${t && !t.isActive ? " (inactive)" : ""}`;
  };
  const placeholder = doc.technologies.length === 0 ? "No technologies yet" : available.length === 0 ? "All technologies added" : "— select a technology —";

  return (
    <Field label="Tech stack" hint={<>Missing one? Add it in <Link href="/dashboard/technologies" className="underline hover:text-ink">Technologies</Link> first.</>}>
      {(id) => (
        <div className="space-y-2">
          {value.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {value.map((techId) => (
                <span key={techId} className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-xs text-ink">
                  {label(techId)}
                  <button type="button" aria-label={`Remove ${label(techId)}`} onClick={() => onChange(value.filter((x) => x !== techId))} className="text-muted hover:text-err">
                    <FiX size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
          {/* Always back on the placeholder, so the next technology can be picked right away. */}
          <select id={id} className={inputCls} value="" disabled={available.length === 0}
            onChange={(e) => { if (e.target.value) onChange([...value, e.target.value]); }}>
            <option value="">{placeholder}</option>
            {available.map((t) => <option key={t.id} value={t.id}>{label(t.id)}</option>)}
          </select>
        </div>
      )}
    </Field>
  );
}

export interface Period {
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  periodNote: string;
}

export function PeriodFields({ value, onChange }: { value: Period; onChange: (patch: Partial<Period>) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextInput label="Start" value={value.startDate} placeholder="YYYY or YYYY-MM" maxLength={7} onChange={(startDate) => onChange({ startDate })} />
      {value.isCurrent ? (
        <div className="flex items-end pb-2 text-sm text-muted">Ongoing — shows the “Present” label</div>
      ) : (
        <TextInput label="End" value={value.endDate} placeholder="YYYY or YYYY-MM" maxLength={7} onChange={(endDate) => onChange({ endDate })} />
      )}
      <Toggle label="Ongoing" checked={value.isCurrent} onChange={(isCurrent) => onChange({ isCurrent })} />
      <TextInput label="Note (optional)" value={value.periodNote} placeholder="e.g. Expected Jan. 2026" onChange={(periodNote) => onChange({ periodNote })} />
    </div>
  );
}
