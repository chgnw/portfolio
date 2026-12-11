import type { PortfolioDocument } from "./schema";

/** Media ids referenced anywhere in a document. */
export function referencedMediaIds(doc: PortfolioDocument): Set<string> {
  const ids = new Set<string>();
  const add = (v: string | null) => v && ids.add(v);
  add(doc.profile.cvMediaId);
  doc.organizations.forEach((o) => add(o.logoMediaId));
  doc.technologies.forEach((t) => {
    add(t.iconMediaId);
    add(t.certificateMediaId);
  });
  doc.projects.forEach((p) => p.imageMediaIds.forEach(add));
  doc.socialLinks.forEach((s) => add(s.iconMediaId));
  return ids;
}

// -----------------------------------------------------------------------------
// Deleting library data that is still in use
// -----------------------------------------------------------------------------

export type LibraryRef = { kind: "organization" | "technology" | "media"; id: string };

export interface Usage {
  label: string;
  href: string;
  /** The entry using it is switched on, so it shows on the site. */
  visible: boolean;
  /** "remove": the reference is cleared · "delete": the entry can't exist without it and is deleted too. */
  effect: "remove" | "delete";
}

/** Everything in the draft that uses a library item. */
export function usageOf(doc: PortfolioDocument, ref: LibraryRef): Usage[] {
  const out: Usage[] = [];
  const push = (label: string, href: string, visible: boolean, effect: Usage["effect"] = "remove") => out.push({ label, href, visible, effect });

  if (ref.kind === "organization") {
    doc.experiences.forEach((e) => {
      if (e.organizationId === ref.id) push(`Experience · ${e.roleTitle || "Untitled role"}`, `/dashboard/experience/${e.id}`, e.isActive, "delete");
    });
    doc.educations.forEach((e) => {
      if (e.organizationId === ref.id) push(`Education · ${e.degree || "Untitled degree"}`, `/dashboard/education/${e.id}`, e.isActive, "delete");
    });
  }

  if (ref.kind === "technology") {
    const tech = doc.technologies.find((t) => t.id === ref.id);
    if (tech && tech.skillOrder !== null) push(`Skill · ${tech.name || "Unnamed"}`, `/dashboard/skills/${tech.id}`, tech.isActive, "delete");
    doc.projects.forEach((p) => {
      if (p.technologyIds.includes(ref.id)) push(`Project · ${p.title || "Untitled project"} (tech stack)`, `/dashboard/projects/${p.id}`, p.isActive);
    });
  }

  if (ref.kind === "media") {
    if (doc.profile.cvMediaId === ref.id) push("Profile · CV", "/dashboard/profile", true);
    doc.organizations.forEach((o) => {
      if (o.logoMediaId === ref.id) push(`Organization · ${o.name || "Unnamed"} (logo)`, `/dashboard/organizations/${o.id}`, o.isActive);
    });
    doc.technologies.forEach((t) => {
      if (t.iconMediaId === ref.id) push(`Technology · ${t.name || "Unnamed"} (icon)`, `/dashboard/technologies/${t.id}`, t.isActive);
      if (t.certificateMediaId === ref.id) push(`Skill · ${t.name || "Unnamed"} (certificate)`, `/dashboard/skills/${t.id}`, t.isActive);
    });
    doc.projects.forEach((p) => {
      if (p.imageMediaIds.includes(ref.id)) push(`Project · ${p.title || "Untitled project"} (screenshot)`, `/dashboard/projects/${p.id}`, p.isActive);
    });
    doc.socialLinks.forEach((s) => {
      if (s.iconMediaId === ref.id) push(`Social link · ${s.displayName || s.url || "Unnamed"} (icon)`, `/dashboard/social/${s.id}`, s.isActive);
    });
  }
  return out;
}

/** Usage of several library items at once (each place listed once). */
export function usageOfMany(doc: PortfolioDocument, refs: LibraryRef[]): Usage[] {
  const seen = new Set<string>();
  return refs.flatMap((ref) => usageOf(doc, ref)).filter((u) => {
    const key = `${u.href}|${u.label}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Removes a library item from everything that uses it, then the item itself
 * (mutates `doc`). Entries that require it (experience/education → organization)
 * are deleted with it.
 */
export function deleteLibraryItem(doc: PortfolioDocument, ref: LibraryRef): void {
  if (ref.kind === "organization") {
    doc.experiences = doc.experiences.filter((e) => e.organizationId !== ref.id);
    doc.educations = doc.educations.filter((e) => e.organizationId !== ref.id);
    doc.organizations = doc.organizations.filter((o) => o.id !== ref.id);
  }
  if (ref.kind === "technology") {
    doc.projects.forEach((p) => { p.technologyIds = p.technologyIds.filter((t) => t !== ref.id); });
    doc.technologies = doc.technologies.filter((t) => t.id !== ref.id);
    // Close the gap the skill left in the Skills order.
    doc.technologies
      .filter((t) => t.skillOrder !== null)
      .sort((a, b) => a.skillOrder! - b.skillOrder!)
      .forEach((t, i) => { t.skillOrder = i; });
  }
  if (ref.kind === "media") {
    const clear = (v: string | null) => (v === ref.id ? null : v);
    doc.profile.cvMediaId = clear(doc.profile.cvMediaId);
    doc.organizations.forEach((o) => { o.logoMediaId = clear(o.logoMediaId); });
    doc.technologies.forEach((t) => { t.iconMediaId = clear(t.iconMediaId); t.certificateMediaId = clear(t.certificateMediaId); });
    doc.projects.forEach((p) => { p.imageMediaIds = p.imageMediaIds.filter((m) => m !== ref.id); });
    doc.socialLinks.forEach((s) => { s.iconMediaId = clear(s.iconMediaId); });
    doc.media = doc.media.filter((m) => m.id !== ref.id);
  }
}

/**
 * Confirmation text for deleting library data, based on what still uses it.
 * `subject` is how to name it: `"Next.js"` (quoted) or `3 technologies`.
 */
export function deleteConfirmation(subject: string, usage: Usage[]): { title: string; body: string; items?: string[] } {
  const many = !subject.startsWith('"');
  const visible = usage.filter((u) => u.visible);
  const hidden = usage.length - visible.length;
  const deletes = usage.some((u) => u.effect === "delete");
  const tail = deletes ? ` Entries that can't exist without ${many ? "them" : "it"} are deleted as well.` : "";
  if (visible.length) {
    return {
      title: `${subject} ${many ? "are" : "is"} still used on the site`,
      body:
        `These visible items still use ${many ? "them" : "it"}. Deleting removes ${many ? "them" : "it"} from these first${hidden ? ` (and from ${hidden} hidden item${hidden === 1 ? "" : "s"})` : ""}, then deletes ${many ? "them" : "it"}.${tail}`,
      items: visible.map((u) => `${u.label}${u.effect === "delete" ? " (deleted)" : ""}`),
    };
  }
  if (hidden) {
    return {
      title: `Delete ${subject}?`,
      body: `Only hidden items use ${many ? "them" : "it"} (${hidden}). ${many ? "They are" : "It is"} removed from these first, then deleted.${tail}`,
      items: usage.map((u) => `${u.label}${u.effect === "delete" ? " (deleted)" : ""}`),
    };
  }
  return { title: `Delete ${subject}?`, body: `Nothing uses ${many ? "them" : "it"}.` };
}
