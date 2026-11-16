"use client";

import { useState, type ReactNode } from "react";
import { FiArrowLeft, FiArrowRight, FiPlus, FiX } from "react-icons/fi";
import { Icon } from "@/components/icons/Icon";
import { formatPeriod } from "@/lib/content/view";
import type {
  Education, EmploymentType, Experience, Organization, PortfolioDocument, Project, Skill, SocialLink, Technology,
} from "@/lib/content/schema";
import { newId } from "@/lib/ids";
import { useEditor } from "./EditorContext";
import { Card, ListEditor, labelCls, TextArea, TextInput } from "./fields";
import { IconPicker } from "./IconPicker";
import { MediaLibraryModal, MediaPicker, MediaThumb } from "./MediaPicker";
import { EmploymentTypePicker, OrganizationPicker, PeriodFields, TechnologyEditor, TechnologyTags } from "./masterPickers";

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
  /** A reason the entry can't be deleted, or null. */
  blockDelete?: (item: T, doc: PortfolioDocument) => string | null;
}

const orgOf = (doc: PortfolioDocument, id: string) => doc.organizations.find((o) => o.id === id);
const techOf = (doc: PortfolioDocument, id: string) => doc.technologies.find((t) => t.id === id);
const mediaOf = (doc: PortfolioDocument, id: string | null) => (id ? doc.media.find((m) => m.id === id) : undefined);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const period = (p: { startDate: string; endDate: string; isCurrent: boolean; periodNote: string }) => formatPeriod(p, "Present");

const techIcon = (t: Technology | undefined, doc: PortfolioDocument) => (
  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 text-xl text-slate-200">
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
    id: newId("experience"), isActive: true, organizationId: d.organizations[0]?.id ?? "", employmentTypeId: null, roleTitle: "",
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
          <EmploymentTypePicker key={e.employmentTypeId ?? "none"} value={e.employmentTypeId} onChange={(employmentTypeId) => onChange({ employmentTypeId })} />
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
    startDate: "", endDate: "", isCurrent: false, periodNote: "",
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
      <Card title="Program">
        <TextInput label="Degree / program" value={e.degree} placeholder="e.g. Bachelor of Computer Science" maxLength={200} onChange={(degree) => onChange({ degree })} />
      </Card>
      <Card title="Period"><PeriodFields value={e} onChange={onChange} /></Card>
    </>
  ),
};

// ----------------------------------------------------------------------------- projects
type ProjectLink = Project["links"][number];
type ProjectDetail = Project["details"][number];

function ImagesEditor({ value, onChange }: { value: Project["images"]; onChange: (v: Project["images"]) => void }) {
  const { doc } = useEditor();
  const [open, setOpen] = useState(false);
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      <span className={labelCls}>Screenshots (carousel order)</span>
      <div className="flex flex-wrap gap-3">
        {value.map((img, i) => (
          <div key={img.id} className="rounded-lg border border-slate-800 bg-slate-950/40 p-1">
            <MediaThumb media={mediaOf(doc, img.mediaId)} className="h-20 w-28" />
            <div className="mt-1 flex justify-between">
              <button type="button" aria-label="Move left" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-slate-400 hover:text-white disabled:opacity-30"><FiArrowLeft size={12} /></button>
              <button type="button" aria-label="Remove screenshot" onClick={() => onChange(value.filter((x) => x.id !== img.id))} className="rounded p-1 text-red-400 hover:text-red-300"><FiX size={12} /></button>
              <button type="button" aria-label="Move right" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-slate-400 hover:text-white disabled:opacity-30"><FiArrowRight size={12} /></button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => setOpen(true)}
          className="flex h-[6.75rem] w-[7.5rem] flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-700 text-xs text-slate-400 transition hover:border-sky-400 hover:text-sky-300">
          <FiPlus /> Add image
        </button>
      </div>
      {value.length === 0 && <p className="text-xs text-slate-500">No images yet — a placeholder image is shown on the site.</p>}
      {open && (
        <MediaLibraryModal accept="image" onClose={() => setOpen(false)}
          onSelect={(m) => onChange([...value, { id: newId("projectImage"), mediaId: m.id }])} />
      )}
    </div>
  );
}

const projects: CollectionDef<Project> = {
  slug: "projects",
  singular: "project",
  plural: "Projects",
  description: "Cards in the Projects section. Visitors click a card to flip it and read the detail sections.",
  activeLabel: "Visible on site",
  reorder: true,
  items: (d) => d.projects,
  write: (d, items) => { d.projects = items; },
  blank: () => ({
    id: newId("project"), isActive: true, title: "", summary: "", images: [], technologies: [], links: [],
    details: [
      { id: newId("projectDetail"), heading: "Background", body: "" },
      { id: newId("projectDetail"), heading: "Process", body: "" },
      { id: newId("projectDetail"), heading: "Tech Stack Reasoning", body: "" },
    ],
  }),
  title: (p) => p.title || "Untitled project",
  subtitle: (p, d) => [plural(p.images.length, "image"), p.technologies.map((t) => techOf(d, t.technologyId)?.name).filter(Boolean).slice(0, 4).join(", ")].filter(Boolean).join(" · "),
  thumb: (p, d) => <MediaThumb media={mediaOf(d, p.images[0]?.mediaId ?? null)} className="h-10 w-14" />,
  problems: (p) => (p.title.trim() ? [] : ["Give the project a title."]),
  Form: ({ value: p, onChange }) => (
    <>
      <Card title="Card front" description="What visitors see first." className="space-y-4">
        <TextInput label="Title" value={p.title} placeholder="Untitled project" maxLength={200} onChange={(title) => onChange({ title })} />
        <TextArea label="Short description" rows={3} value={p.summary} placeholder="Project description coming soon." maxLength={10000} onChange={(summary) => onChange({ summary })} />
        <ImagesEditor value={p.images} onChange={(images) => onChange({ images })} />
        <TechnologyTags value={p.technologies} onChange={(technologies) => onChange({ technologies })} />
      </Card>
      <Card title="Links" description="Optional. Shown as icons at the bottom of the card (e.g. GitHub, live site).">
        <ListEditor<ProjectLink>
          items={p.links}
          onChange={(links) => onChange({ links })}
          title={(l) => l.label || l.url}
          addLabel="Add link"
          empty="No links."
          create={() => ({ id: newId("projectLink"), label: "", url: "", iconKey: "fi:FiExternalLink", iconMediaId: null })}
          renderItem={(l, setLink) => (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput label="Label" value={l.label} placeholder="e.g. GitHub" maxLength={100} onChange={(label) => setLink({ label })} />
                <TextInput label="URL" value={l.url} placeholder="https://…" onChange={(url) => setLink({ url })} />
              </div>
              <IconPicker label="Icon" value={l} onChange={(v) => setLink(v)} />
            </>
          )}
        />
      </Card>
      <Card title="Card back" description="Detail sections shown when the card is flipped. Empty sections are skipped.">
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
const skills: CollectionDef<Skill> = {
  slug: "skills",
  singular: "skill",
  plural: "Skills",
  description: "Tiles in the Skills section. Each skill is a technology with an icon and an optional certificate.",
  activeLabel: "Visible on site",
  reorder: true,
  items: (d) => d.skills,
  write: (d, items) => { d.skills = items; },
  blank: (d) => {
    const used = new Set(d.skills.map((s) => s.technologyId));
    return { id: newId("skill"), isActive: true, technologyId: d.technologies.find((t) => !used.has(t.id))?.id ?? "", certificateMediaId: null };
  },
  title: (s, d) => techOf(d, s.technologyId)?.name || "Unnamed skill",
  subtitle: (s) => (s.certificateMediaId ? "Has a certificate" : ""),
  thumb: (s, d) => techIcon(techOf(d, s.technologyId), d),
  problems: (s, d) => {
    if (!techOf(d, s.technologyId)) return ["Choose a technology."];
    return d.skills.some((x) => x.id !== s.id && x.technologyId === s.technologyId) ? ["This technology is already listed as a skill."] : [];
  },
  Form: ({ value: s, onChange }) => (
    <>
      <Card title="Technology" description="The name and icon are shared with project tech stacks.">
        <TechnologyEditor value={s.technologyId} onChange={(technologyId) => onChange({ technologyId })} />
      </Card>
      <Card title="Certificate">
        <MediaPicker label="Certificate image (optional)" value={s.certificateMediaId} onChange={(certificateMediaId) => onChange({ certificateMediaId })}
          hint="No certificate — the button is hidden" />
      </Card>
    </>
  ),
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
    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 text-xl text-slate-200">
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
  blockDelete: (o, d) => {
    const n = d.experiences.filter((e) => e.organizationId === o.id).length + d.educations.filter((e) => e.organizationId === o.id).length;
    return n ? `It is used by ${plural(n, "experience or education entry", "experience or education entries")}. Remove or reassign those first.` : null;
  },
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
  d.skills.filter((s) => s.technologyId === id).length + d.projects.filter((p) => p.technologies.some((t) => t.technologyId === id)).length;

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
  blank: () => ({ id: newId("technology"), isActive: true, name: "", iconKey: null, iconMediaId: null }),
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
  blockDelete: (t, d) => {
    const n = techUsage(d, t.id);
    return n ? `It is used by ${plural(n, "skill or project", "skills or projects")}. Remove it from those first.` : null;
  },
  Form: ({ value: t, onChange }) => (
    <Card className="space-y-4">
      <TextInput label="Name" value={t.name} placeholder="e.g. Docker" maxLength={100} onChange={(name) => onChange({ name })} />
      <IconPicker label="Icon" value={t} onChange={(v) => onChange(v)} />
    </Card>
  ),
};

// ----------------------------------------------------------------------------- library: employment types
const employmentTypes: CollectionDef<EmploymentType> = {
  slug: "employment-types",
  singular: "employment type",
  plural: "Employment types",
  description: "Labels for experience entries, e.g. Intern, Full-time, Freelance.",
  activeLabel: "Active",
  activeHint: "Inactive types are not shown next to the role.",
  reorder: false,
  items: (d) => d.employmentTypes,
  write: (d, items) => { d.employmentTypes = items; },
  blank: () => ({ id: newId("employmentType"), isActive: true, name: "" }),
  title: (e) => e.name || "Unnamed type",
  subtitle: (e, d) => {
    const n = d.experiences.filter((x) => x.employmentTypeId === e.id).length;
    return n ? `Used by ${plural(n, "experience")}` : "Not used yet";
  },
  problems: (e, d) => {
    if (!e.name.trim()) return ["Give the type a name."];
    return d.employmentTypes.some((x) => x.id !== e.id && x.name.trim().toLowerCase() === e.name.trim().toLowerCase()) ? [`"${e.name.trim()}" already exists.`] : [];
  },
  blockDelete: (e, d) => {
    const n = d.experiences.filter((x) => x.employmentTypeId === e.id).length;
    return n ? `It is used by ${plural(n, "experience")}. Change those first.` : null;
  },
  Form: ({ value: e, onChange }) => (
    <Card>
      <TextInput label="Name" value={e.name} placeholder="e.g. Full-time" maxLength={100} onChange={(name) => onChange({ name })} />
    </Card>
  ),
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- heterogeneous registry; each screen works with one definition at a time
export const COLLECTIONS: Record<string, CollectionDef<any>> = {
  experience, education, projects, skills, social, organizations, technologies, "employment-types": employmentTypes,
};
export type CollectionKey = "experience" | "education" | "projects" | "skills" | "social" | "organizations" | "technologies" | "employment-types";
