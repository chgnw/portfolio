import { SECTION_DEFINITIONS } from "./registry";
import type { PortfolioDocument } from "./schema";

/**
 * Human-readable summary of what differs between two documents, grouped by
 * dashboard area. Used on the publish page ("what goes live") and when
 * restoring an old version ("what would change").
 */
export interface ChangeGroup {
  key: string;
  label: string;
  /** Dashboard page where this area is edited. */
  href: string;
  added: string[];
  changed: string[];
  removed: string[];
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function diffList<T extends { id: string }>(from: T[], to: T[], name: (item: T, doc: PortfolioDocument) => string, fromDoc: PortfolioDocument, toDoc: PortfolioDocument) {
  const before = new Map(from.map((x) => [x.id, x]));
  const after = new Map(to.map((x) => [x.id, x]));
  const added = to.filter((x) => !before.has(x.id)).map((x) => name(x, toDoc));
  const removed = from.filter((x) => !after.has(x.id)).map((x) => name(x, fromDoc));
  const changed = to.filter((x) => before.has(x.id) && !same(before.get(x.id), x)).map((x) => name(x, toDoc));
  const keptBefore = from.filter((x) => after.has(x.id)).map((x) => x.id);
  const keptAfter = to.filter((x) => before.has(x.id)).map((x) => x.id);
  if (!same(keptBefore, keptAfter)) changed.push("Order changed");
  return { added, changed, removed };
}

const orgName = (doc: PortfolioDocument, id: string) => doc.organizations.find((o) => o.id === id)?.name || "Unnamed organization";
const techName = (doc: PortfolioDocument, id: string) => doc.technologies.find((t) => t.id === id)?.name || "Unnamed technology";

const EMPTY: PortfolioDocument = {
  profile: { id: "PRF-MAIN", fullName: "", jobTitle: "", shortBio: "", aboutDescription: "", cvMediaId: null, cvFileName: "" },
  sections: [], organizations: [], employmentTypes: [], technologies: [], experiences: [], educations: [], projects: [], skills: [],
  socialLinks: [], media: [],
};

export function diffDocuments(fromDoc: PortfolioDocument | null, to: PortfolioDocument): ChangeGroup[] {
  const from = fromDoc ?? EMPTY;
  const groups: ChangeGroup[] = [];
  const push = (key: string, label: string, href: string, d: { added: string[]; changed: string[]; removed: string[] }) => {
    if (d.added.length || d.changed.length || d.removed.length) groups.push({ key, label, href, ...d });
  };

  const profileLabels: Record<string, string> = {
    fullName: "Full name", jobTitle: "Job title", shortBio: "Short bio", aboutDescription: "About description", cvMediaId: "CV file", cvFileName: "CV file name",
  };
  push("profile", "Profile", "/dashboard/profile", {
    added: [], removed: [],
    changed: Object.keys(profileLabels).filter((k) => !same((from.profile as Record<string, unknown>)[k], (to.profile as Record<string, unknown>)[k])).map((k) => profileLabels[k]),
  });

  const textChanges: string[] = [];
  for (const def of SECTION_DEFINITIONS) {
    const a = from.sections.find((s) => s.key === def.key);
    const b = to.sections.find((s) => s.key === def.key);
    if (!b) continue;
    if ((a?.navLabel ?? def.defaultNavLabel) !== b.navLabel && def.key !== "global") textChanges.push(`${def.title} · navbar label`);
    if ((a?.isActive ?? true) !== b.isActive) textChanges.push(`${def.title} · ${b.isActive ? "now shown" : "now hidden"}`);
    for (const slot of def.texts) {
      if ((a?.texts[slot.key] ?? "") !== (b.texts[slot.key] ?? "")) textChanges.push(`${def.title} · ${slot.label}`);
    }
  }
  push("texts", "Texts & sections", "/dashboard/texts", { added: [], removed: [], changed: textChanges });

  push("experience", "Experience", "/dashboard/experience",
    diffList(from.experiences, to.experiences, (e, d) => [e.roleTitle || "Untitled role", orgName(d, e.organizationId)].join(" · "), from, to));
  push("education", "Education", "/dashboard/education",
    diffList(from.educations, to.educations, (e, d) => [orgName(d, e.organizationId), e.degree].filter(Boolean).join(" · "), from, to));
  push("projects", "Projects", "/dashboard/projects", diffList(from.projects, to.projects, (p) => p.title || "Untitled project", from, to));
  push("skills", "Skills", "/dashboard/skills", diffList(from.skills, to.skills, (s, d) => techName(d, s.technologyId), from, to));
  push("social", "Social links", "/dashboard/social", diffList(from.socialLinks, to.socialLinks, (s) => s.displayName || s.url || "Unnamed link", from, to));
  push("organizations", "Organizations", "/dashboard/organizations", diffList(from.organizations, to.organizations, (o) => o.name || "Unnamed organization", from, to));
  push("technologies", "Technologies", "/dashboard/technologies", diffList(from.technologies, to.technologies, (t) => t.name || "Unnamed technology", from, to));
  push("employment-types", "Employment types", "/dashboard/employment-types", diffList(from.employmentTypes, to.employmentTypes, (e) => e.name || "Unnamed type", from, to));

  // Media has no order or editable fields: only additions and removals matter.
  const beforeMedia = new Set(from.media.map((m) => m.id));
  const afterMedia = new Set(to.media.map((m) => m.id));
  push("media", "Media library", "/dashboard/media", {
    added: to.media.filter((m) => !beforeMedia.has(m.id)).map((m) => m.fileName),
    changed: [],
    removed: from.media.filter((m) => !afterMedia.has(m.id)).map((m) => m.fileName),
  });
  return groups;
}

export function countChanges(groups: ChangeGroup[]): number {
  return groups.reduce((n, g) => n + g.added.length + g.changed.length + g.removed.length, 0);
}
