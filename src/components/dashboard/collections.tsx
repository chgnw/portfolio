"use client";

import type { LibraryRef } from "@/lib/content/references";
import { useState, type ReactNode } from "react";
import { FiPlus, FiX } from "react-icons/fi";
import { Icon } from "@/components/icons/Icon";
import { formatPeriod } from "@/lib/content/view";
import { MAX_PROJECT_IMAGES, skillsOf, type Education, type Experience, type Organization, type PortfolioDocument, type Project, type SocialLink, type Technology } from "@/lib/content/schema";
import { newId } from "@/lib/ids";
import { useEditor } from "./EditorContext";
import { Card, Field, inputCls, ListEditor, TextArea, TextInput } from "./fields";
import { IconPicker } from "./IconPicker";
import { MediaLibraryModal, MediaPicker, MediaThumb } from "./MediaPicker";
import { EmploymentTypeInput, OrganizationPicker, PeriodFields, TechnologyPicker } from "./masterPickers";
import { moveItem, useSortable } from "./sortable";

/**
 * Every list-shaped menu (experience, projects, organizations…) is described by
 * one definition. The generic list / new / edit screens in
 * screens/CollectionScreens.tsx render all of them, so each menu gets the same
 * flows: browse, create, edit, show/hide, reorder and delete.
 */
export interface CollectionDef<T extends { id: string; isActive: boolean }> {
  /** URL segment under /dashboard. */
  slug: string;
  singular: string;
  plural: string;
  description: string;
  /** Label of the on/off switch. */
  activeLabel: string;
  activeHint?: string;
  /** Whether the order is chosen by the owner (otherwise the list is alphabetical). */
  reorder: boolean;
  items: (doc: PortfolioDocument) => T[];
  write: (doc: PortfolioDocument, items: T[]) => void;
  blank: (doc: PortfolioDocument) => T;
  title: (item: T, doc: PortfolioDocument) => string;
  subtitle?: (item: T, doc: PortfolioDocument) => string;
  thumb?: (item: T, doc: PortfolioDocument) => ReactNode;
  Form: (props: { value: T; onChange: (patch: Partial<T>) => void }) => ReactNode;
  /** Problems that block creating the entry (and are shown as warnings while editing). */
  problems?: (item: T, doc: PortfolioDocument) => string[];
  /** Library data: deleting it first removes it from everything that uses it (see references.ts). */
  library?: LibraryRef["kind"];
}

const orgOf = (doc: PortfolioDocument, id: string) => doc.organizations.find((o) => o.id === id);
const techOf = (doc: PortfolioDocument, id: string) => doc.technologies.find((t) => t.id === id);
const mediaOf = (doc: PortfolioDocument, id: string | null) => (id ? doc.media.find((m) => m.id === id) : undefined);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const period = (p: { startDate: string; endDate: string; isCurrent: boolean; periodNote: string }) => formatPeriod(p, "Present");

const techIcon = (t: Technology | undefined, doc: PortfolioDocument) => (
  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sand text-xl text-ink">
    <Icon icon={t && (t.iconKey || t.iconMediaId) ? { iconKey: t.iconKey, imageUrl: mediaOf(doc, t.iconMediaId)?.url ?? null } : null} />
  </span>
);

// ----------------------------------------------------------------------------- experience
const experience: CollectionDef<Experience> = {
  slug: "experience",
  singular: "experience",
  plural: "Experience",
  description: "Jobs and internships shown in the About section, in this order.",
  activeLabel: "Visible on site",
  reorder: true,
  items: (d) => d.experiences,
  write: (d, items) => { d.experiences = items; },
  blank: (d) => ({
    id: newId("experience"), isActive: true, organizationId: d.organizations[0]?.id ?? "", employmentType: "", roleTitle: "",
    description: "", startDate: "", endDate: "", isCurrent: false, periodNote: "",
  }),
  title: (e) => e.roleTitle || "Untitled role",
  subtitle: (e, d) => [orgOf(d, e.organizationId)?.name, period(e)].filter(Boolean).join(" · "),
  thumb: (e, d) => <MediaThumb media={mediaOf(d, orgOf(d, e.organizationId)?.logoMediaId ?? null)} className="h-10 w-10" />,
  problems: (e, d) => (orgOf(d, e.organizationId) ? [] : ["Choose the company this role was at."]),
  Form: ({ value: e, onChange }) => (
    <>
      <Card title="Company" description="Companies are shared with Education and can be reused.">
        <OrganizationPicker label="Company" value={e.organizationId} onChange={(organizationId) => onChange({ organizationId })} />
      </Card>
      <Card title="Role" className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Role title" value={e.roleTitle} placeholder="e.g. Application Developer" maxLength={200} onChange={(roleTitle) => onChange({ roleTitle })} />
          <EmploymentTypeInput value={e.employmentType} onChange={(employmentType) => onChange({ employmentType })} />
        </div>
        <TextArea label="Description (optional)" rows={4} value={e.description} placeholder="What did you work on?" maxLength={10000} onChange={(description) => onChange({ description })} />
      </Card>
      <Card title="Period"><PeriodFields value={e} onChange={onChange} /></Card>
    </>
  ),
};

// ----------------------------------------------------------------------------- education
const education: CollectionDef<Education> = {
  slug: "education",
  singular: "education entry",
  plural: "Education",
  description: "Schools and degrees shown in the About section, in this order.",
  activeLabel: "Visible on site",
  reorder: true,
  items: (d) => d.educations,
  write: (d, items) => { d.educations = items; },
  blank: (d) => ({
    id: newId("education"), isActive: true, organizationId: d.organizations[0]?.id ?? "", degree: "",
    startDate: "", endDate: "", isCurrent: false, periodNote: "", gpa: "",
  }),
  title: (e, d) => orgOf(d, e.organizationId)?.name || "Unnamed institution",
  subtitle: (e) => [e.degree, period(e)].filter(Boolean).join(" · "),
  thumb: (e, d) => <MediaThumb media={mediaOf(d, orgOf(d, e.organizationId)?.logoMediaId ?? null)} className="h-10 w-10" />,
  problems: (e, d) => (orgOf(d, e.organizationId) ? [] : ["Choose the institution."]),
  Form: ({ value: e, onChange }) => (
    <>
      <Card title="Institution" description="Institutions are shared with Experience and can be reused.">
        <OrganizationPicker label="Institution" value={e.organizationId} onChange={(organizationId) => onChange({ organizationId })} />
      </Card>
      <Card title="Program" className="space-y-4">
        <TextInput label="Degree / program" value={e.degree} placeholder="e.g. Bachelor of Computer Science" maxLength={200} onChange={(degree) => onChange({ degree })} />
        <TextInput label="GPA / IP (optional)" value={e.gpa} placeholder="e.g. 3.85 / 4.00" maxLength={20}
          hint="Shown under the institution. Leave empty to hide it." onChange={(gpa) => onChange({ gpa })} />
      </Card>
      <Card title="Period"><PeriodFields value={e} onChange={onChange} /></Card>
    </>
  ),
};

// ----------------------------------------------------------------------------- projects
type ProjectDetail = Project["details"][number];

/** Screenshots as a grid: drag a thumbnail to reorder (the first is the cover), × removes it. */
function ImagesEditor({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { doc } = useEditor();
  const [open, setOpen] = useState(false);
  const full = value.length >= MAX_PROJECT_IMAGES;
  const sortable = useSortable(value.length, (from, to) => onChange(moveItem(value, from, to)));
  const target = sortable.dragging && sortable.dragging.over !== sortable.dragging.from ? sortable.dragging.over : -1;
  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {value.map((mediaId, i) => {
          const media = mediaOf(doc, mediaId);
          return (
            <li key={`${mediaId}-${i}`} {...sortable.itemProps(i)}
              className={`relative aspect-[16/10] overflow-hidden rounded-xl bg-sand transition-shadow
                data-[dragging]:shadow-[0_18px_36px_-14px_rgb(29_28_26/0.5)] ${target === i ? "ring-2 ring-signal ring-offset-2 ring-offset-[var(--color-raised)]" : ""}`}>
              <button {...sortable.handleProps(i, `Drag screenshot ${i + 1} to reorder`)} className="absolute inset-0 block h-full w-full">
                {media
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={media.url} alt={media.fileName} draggable={false} className="h-full w-full object-cover object-top" />
                  : <span className="flex h-full items-center justify-center text-xs text-muted">Missing file</span>}
              </button>
              {i === 0 && <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded-full bg-paper px-2 py-0.5 text-[11px] font-bold text-ink">Cover</span>}
              <button type="button" aria-label={`Remove screenshot ${i + 1}`} title="Remove"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink/80 text-paper transition-colors hover:bg-ink">
                <FiX size={12} strokeWidth={2.5} />
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" disabled={full} onClick={() => setOpen(true)}
            className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-ink/30 text-xs font-medium text-muted transition enabled:hover:border-ink/40 enabled:hover:text-ink disabled:cursor-not-allowed disabled:opacity-45">
            <FiPlus size={18} /> Add screenshots
          </button>
        </li>
      </ul>
      {value.length === 0 && <p className="mt-2 text-xs text-muted">No screenshots yet — a placeholder image is shown on the site.</p>}
      {full && <p className="mt-2 text-xs text-muted">That&apos;s the maximum of {MAX_PROJECT_IMAGES} screenshots.</p>}
      {open && (
        <MediaLibraryModal accept="image" multiple={{ max: MAX_PROJECT_IMAGES - value.length, exclude: value }} onClose={() => setOpen(false)}
          onSelect={(items) => onChange([...value, ...items.map((m) => m.id)])} />
      )}
    </div>
  );
}

const projects: CollectionDef<Project> = {
  slug: "projects",
  singular: "project",
  plural: "Projects",
  description: "Projects in the Projects section. The first one is featured; visitors open a project to see every screenshot and its details.",
  activeLabel: "Visible on site",
  reorder: true,
  items: (d) => d.projects,
  write: (d, items) => { d.projects = items; },
  blank: () => ({
    id: newId("project"), isActive: true, title: "", summary: "", imageMediaIds: [], technologyIds: [], githubUrl: "", liveUrl: "",
    details: [
      { id: newId("projectDetail"), heading: "Background", body: "" },
      { id: newId("projectDetail"), heading: "Process", body: "" },
      { id: newId("projectDetail"), heading: "Tech Stack Reasoning", body: "" },
    ],
  }),
  title: (p) => p.title || "Untitled project",
  subtitle: (p, d) => [plural(p.imageMediaIds.length, "image"), p.technologyIds.map((t) => techOf(d, t)?.name).filter(Boolean).slice(0, 4).join(", ")].filter(Boolean).join(" · "),
  thumb: (p, d) => <MediaThumb media={mediaOf(d, p.imageMediaIds[0] ?? null)} className="h-10 w-14" />,
  problems: (p) => (p.title.trim() ? [] : ["Give the project a title."]),
  Form: ({ value: p, onChange }) => (
    <>
      <Card title="Summary" description="What visitors see in the project list." className="space-y-4">
        <TextInput label="Title" value={p.title} placeholder="Untitled project" maxLength={200} onChange={(title) => onChange({ title })} />
        <TextArea label="Short description" rows={3} value={p.summary} placeholder="Project description coming soon." maxLength={10000} onChange={(summary) => onChange({ summary })} />
      </Card>
      <Card title="Screenshots" description="Add several at once. The first one is the cover. Drag to reorder.">
        <ImagesEditor value={p.imageMediaIds} onChange={(imageMediaIds) => onChange({ imageMediaIds })} />
      </Card>
      <Card title="Tech stack" description="Shown under the summary, picked from your Technologies library.">
        <TechnologyPicker value={p.technologyIds} onChange={(technologyIds) => onChange({ technologyIds })} />
      </Card>
      <Card title="Links" description="Optional. Shown as icons next to the project; leave empty to hide.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="GitHub repository" value={p.githubUrl} placeholder="https://github.com/…" onChange={(githubUrl) => onChange({ githubUrl })} />
          <TextInput label="Live website" value={p.liveUrl} placeholder="https://…" onChange={(liveUrl) => onChange({ liveUrl })} />
        </div>
      </Card>
      <Card title="Details" description="Sections shown when a visitor opens the project. Drag to reorder; empty sections are skipped.">
        <ListEditor<ProjectDetail>
          items={p.details}
          onChange={(details) => onChange({ details })}
          title={(d) => d.heading}
          addLabel="Add detail section"
          empty="No detail sections."
          create={() => ({ id: newId("projectDetail"), heading: "", body: "" })}
          renderItem={(d, setDetail) => (
            <>
              <TextInput label="Heading" value={d.heading} placeholder="e.g. Background" maxLength={150} onChange={(heading) => setDetail({ heading })} />
              <TextArea label="Body" rows={5} value={d.body} placeholder="Write a few sentences…" maxLength={10000} onChange={(body) => setDetail({ body })} />
            </>
          )}
        />
      </Card>
    </>
  ),
};

// ----------------------------------------------------------------------------- skills
// A skill is a technology with a position in the Skills section (skillOrder),
// so the skill screens edit the technology itself.
const blankTechnology = (): Technology => ({
  id: newId("technology"), isActive: true, name: "", iconKey: null, iconMediaId: null, skillOrder: null, certificateMediaId: null,
});

function SkillForm({ value: t, onChange }: { value: Technology; onChange: (patch: Partial<Technology>) => void }) {
  const { doc } = useEditor();
  // Existing skills edit their technology in place; a new one first picks which technology to add.
  const isExisting = doc.technologies.some((x) => x.id === t.id && x.skillOrder !== null);
  const candidates = doc.technologies.filter((x) => x.skillOrder === null);
  const isNewTechnology = !doc.technologies.some((x) => x.id === t.id);
  return (
    <>
      <Card title="Technology" description="The name and icon are shared with project tech stacks." className="space-y-4">
        {!isExisting && (
          <Field label="Technology">
            {(id) => (
              <select id={id} className={inputCls} value={isNewTechnology ? "__new__" : t.id} onChange={(e) => {
                const picked = candidates.find((x) => x.id === e.target.value);
                onChange(picked ? { ...picked } : blankTechnology());
              }}>
                {candidates.map((x) => <option key={x.id} value={x.id}>{x.name || "(unnamed)"}</option>)}
                <option value="__new__">+ New technology…</option>
              </select>
            )}
          </Field>
        )}
        <TextInput label="Name" value={t.name} placeholder="e.g. React.js" maxLength={100} onChange={(name) => onChange({ name })} />
        <IconPicker label="Icon" value={t} onChange={(v) => onChange(v)} />
      </Card>
      <Card title="Certificate">
        <MediaPicker label="Certificate image (optional)" value={t.certificateMediaId} onChange={(certificateMediaId) => onChange({ certificateMediaId })}
          hint="No certificate — the button is hidden" />
      </Card>
    </>
  );
}

const skills: CollectionDef<Technology> = {
  slug: "skills",
  singular: "skill",
  plural: "Skills",
  description: "Chips in the Skills section. Each skill is a technology with an icon and an optional certificate.",
  activeLabel: "Visible on site",
  activeHint: "Hiding a skill also hides that technology from project tech stacks.",
  reorder: true,
  items: (d) => skillsOf(d),
  write: (d, items) => {
    for (const item of items) {
      const existing = d.technologies.find((t) => t.id === item.id);
      if (!existing) d.technologies.push(item);
      else if (existing !== item) Object.assign(existing, item);
    }
    const order = new Map(items.map((t, i) => [t.id, i]));
    for (const t of d.technologies) t.skillOrder = order.get(t.id) ?? null;
  },
  blank: (d) => {
    const free = d.technologies.find((t) => t.skillOrder === null);
    return free ? { ...free } : blankTechnology();
  },
  title: (t) => t.name || "Unnamed skill",
  subtitle: (t) => (t.certificateMediaId ? "Has a certificate" : ""),
  thumb: (t, d) => techIcon(t, d),
  problems: (t, d) => {
    if (!t.name.trim()) return ["Give the technology a name."];
    return d.technologies.some((x) => x.id !== t.id && x.name.trim().toLowerCase() === t.name.trim().toLowerCase())
      ? [`"${t.name.trim()}" already exists — pick it from the list instead.`]
      : [];
  },
  Form: SkillForm,
};

// ----------------------------------------------------------------------------- social links
const social: CollectionDef<SocialLink> = {
  slug: "social",
  singular: "social link",
  plural: "Social links",
  description: "Shown on the Home and Contacts sections. With a URL, both the icon and the name link to it.",
  activeLabel: "Visible on site",
  reorder: true,
  items: (d) => d.socialLinks,
  write: (d, items) => { d.socialLinks = items; },
  blank: () => ({ id: newId("socialLink"), isActive: true, displayName: "", url: "", iconKey: null, iconMediaId: null }),
  title: (s) => s.displayName || s.url || "Unnamed link",
  subtitle: (s) => (s.displayName ? s.url : ""),
  thumb: (s, d) => (
    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sand text-xl text-ink">
      <Icon icon={s.iconKey || s.iconMediaId ? { iconKey: s.iconKey, imageUrl: mediaOf(d, s.iconMediaId)?.url ?? null } : null} />
    </span>
  ),
  problems: (s) => (s.displayName.trim() || s.url.trim() ? [] : ["Add a display name or a link."]),
  Form: ({ value: s, onChange }) => (
    <Card className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Display name" value={s.displayName} placeholder="e.g. insta_user" maxLength={150} onChange={(displayName) => onChange({ displayName })} />
        <TextInput label="Link (optional)" value={s.url} placeholder="https://… or mailto:you@mail.com"
          hint="Leave empty to show the item without a link." onChange={(url) => onChange({ url })} />
      </div>
      <IconPicker label="Icon" value={s} onChange={(v) => onChange(v)} />
    </Card>
  ),
};

// ----------------------------------------------------------------------------- library: organizations
const organizations: CollectionDef<Organization> = {
  slug: "organizations",
  singular: "organization",
  plural: "Organizations",
  description: "Companies and schools referenced by Experience and Education. Editing one updates every entry that uses it.",
  activeLabel: "Active",
  activeHint: "Inactive organizations hide the entries that use them.",
  reorder: false,
  items: (d) => d.organizations,
  write: (d, items) => { d.organizations = items; },
  blank: () => ({ id: newId("organization"), isActive: true, name: "", websiteUrl: "", logoMediaId: null }),
  title: (o) => o.name || "Unnamed organization",
  subtitle: (o, d) => {
    const n = d.experiences.filter((e) => e.organizationId === o.id).length + d.educations.filter((e) => e.organizationId === o.id).length;
    return n ? `Used by ${plural(n, "entry", "entries")}` : "Not used yet";
  },
  thumb: (o, d) => <MediaThumb media={mediaOf(d, o.logoMediaId)} className="h-10 w-10" />,
  problems: (o) => (o.name.trim() ? [] : ["Give the organization a name."]),
  library: "organization",
  Form: ({ value: o, onChange }) => (
    <Card className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Name" value={o.name} placeholder="Organization name" maxLength={200} onChange={(name) => onChange({ name })} />
        <TextInput label="Website (optional)" value={o.websiteUrl} placeholder="https://…" onChange={(websiteUrl) => onChange({ websiteUrl })} />
      </div>
      <MediaPicker label="Logo" value={o.logoMediaId} onChange={(logoMediaId) => onChange({ logoMediaId })} />
    </Card>
  ),
};

// ----------------------------------------------------------------------------- library: technologies
const techUsage = (d: PortfolioDocument, id: string) =>
  (d.technologies.find((t) => t.id === id)?.skillOrder !== null ? 1 : 0) + d.projects.filter((p) => p.technologyIds.includes(id)).length;

const technologies: CollectionDef<Technology> = {
  slug: "technologies",
  singular: "technology",
  plural: "Technologies",
  description: "The shared catalogue behind project tech stacks and skills.",
  activeLabel: "Active",
  activeHint: "Inactive technologies are hidden from tech stacks and skills.",
  reorder: false,
  items: (d) => d.technologies,
  write: (d, items) => { d.technologies = items; },
  blank: blankTechnology,
  title: (t) => t.name || "Unnamed technology",
  subtitle: (t, d) => {
    const n = techUsage(d, t.id);
    return n ? `Used by ${plural(n, "skill or project", "skills or projects")}` : "Not used yet";
  },
  thumb: (t, d) => techIcon(t, d),
  problems: (t, d) => {
    if (!t.name.trim()) return ["Give the technology a name."];
    return d.technologies.some((x) => x.id !== t.id && x.name.trim().toLowerCase() === t.name.trim().toLowerCase()) ? [`"${t.name.trim()}" already exists.`] : [];
  },
  library: "technology",
  Form: ({ value: t, onChange }) => (
    <Card className="space-y-4">
      <TextInput label="Name" value={t.name} placeholder="e.g. Docker" maxLength={100} onChange={(name) => onChange({ name })} />
      <IconPicker label="Icon" value={t} onChange={(v) => onChange(v)} />
    </Card>
  ),
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- heterogeneous registry; each screen works with one definition at a time
export const COLLECTIONS: Record<string, CollectionDef<any>> = {
  experience, education, projects, skills, social, organizations, technologies,
};
export type CollectionKey = "experience" | "education" | "projects" | "skills" | "social" | "organizations" | "technologies";
