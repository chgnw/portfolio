import type { PortfolioDocument } from "./schema";

/** Media ids referenced anywhere in a document. */
export function referencedMediaIds(doc: PortfolioDocument): Set<string> {
  const ids = new Set<string>();
  const add = (v: string | null) => v && ids.add(v);
  add(doc.profile.cvMediaId);
  doc.organizations.forEach((o) => add(o.logoMediaId));
  doc.technologies.forEach((t) => add(t.iconMediaId));
  doc.projects.forEach((p) => {
    p.images.forEach((i) => add(i.mediaId));
    p.links.forEach((l) => add(l.iconMediaId));
  });
  doc.skills.forEach((s) => add(s.certificateMediaId));
  doc.socialLinks.forEach((s) => add(s.iconMediaId));
  return ids;
}

/** Where a media file is used, as links into the dashboard. */
export function mediaUsage(doc: PortfolioDocument, mediaId: string): { label: string; href: string }[] {
  const out: { label: string; href: string }[] = [];
  const techName = (id: string) => doc.technologies.find((t) => t.id === id)?.name || "Unnamed technology";
  if (doc.profile.cvMediaId === mediaId) out.push({ label: "Profile · CV", href: "/dashboard/profile" });
  doc.organizations.forEach((o) => {
    if (o.logoMediaId === mediaId) out.push({ label: `Organization · ${o.name || "Unnamed"} (logo)`, href: `/dashboard/organizations/${o.id}` });
  });
  doc.technologies.forEach((t) => {
    if (t.iconMediaId === mediaId) out.push({ label: `Technology · ${t.name || "Unnamed"} (icon)`, href: `/dashboard/technologies/${t.id}` });
  });
  doc.projects.forEach((p) => {
    const name = p.title || "Untitled project";
    if (p.images.some((i) => i.mediaId === mediaId)) out.push({ label: `Project · ${name} (screenshot)`, href: `/dashboard/projects/${p.id}` });
    if (p.links.some((l) => l.iconMediaId === mediaId)) out.push({ label: `Project · ${name} (link icon)`, href: `/dashboard/projects/${p.id}` });
  });
  doc.skills.forEach((s) => {
    if (s.certificateMediaId === mediaId) out.push({ label: `Skill · ${techName(s.technologyId)} (certificate)`, href: `/dashboard/skills/${s.id}` });
  });
  doc.socialLinks.forEach((s) => {
    if (s.iconMediaId === mediaId) out.push({ label: `Social link · ${s.displayName || s.url || "Unnamed"} (icon)`, href: `/dashboard/social/${s.id}` });
  });
  return out;
}
