import { z } from "zod";
import { ID_PATTERN } from "@/lib/ids";

/**
 * PortfolioDocument — the editable content tree the dashboard works on.
 * It mirrors the normalized tables (entries reference master data by id) and
 * is validated with this schema on every save/publish.
 */

export const ICON_PACKS = ["fi", "fa6", "si", "lu", "md", "tb"] as const;
export type IconPack = (typeof ICON_PACKS)[number];

const id = z.string().regex(ID_PATTERN, "Invalid id");
const optionalId = id.nullable();
const text = (max = 500) => z.string().max(max);
const longText = z.string().max(10_000);

/** Only safe link schemes — blocks javascript:, data: and friends. */
export function isSafeUrl(value: string): boolean {
  if (value === "") return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  return /^(https?:\/\/|mailto:|tel:)/i.test(value) && !/\s/.test(value);
}
const url = z.string().max(2000).refine(isSafeUrl, "Use http(s)://, mailto:, tel: or a /path");

export const iconKey = z
  .string()
  .regex(new RegExp(`^(${ICON_PACKS.join("|")}):[A-Za-z0-9]+$`), "Invalid icon")
  .nullable();

const datePart = z.string().regex(/^(\d{4}(-(0[1-9]|1[0-2]))?)?$/, "Use YYYY or YYYY-MM");

const entry = { id, isActive: z.boolean() };

export const mediaSchema = z.object({
  id,
  url: z.string().max(2000),
  fileName: text(300),
  mimeType: text(150),
});

export const profileSchema = z.object({
  id,
  fullName: text(150),
  jobTitle: text(150),
  shortBio: longText,
  aboutDescription: longText,
  cvMediaId: optionalId,
  cvFileName: text(200),
});

export const organizationSchema = z.object({
  ...entry,
  name: text(200),
  websiteUrl: url,
  logoMediaId: optionalId,
});

/** A technology is also a skill tile when `skillOrder` is set (its position in Skills). */
export const technologySchema = z.object({
  ...entry,
  name: text(100),
  iconKey,
  iconMediaId: optionalId,
  skillOrder: z.number().int().min(0).nullable(),
  certificateMediaId: optionalId,
});

const period = {
  startDate: datePart,
  endDate: datePart,
  isCurrent: z.boolean(),
  periodNote: text(200),
};

export const experienceSchema = z.object({
  ...entry,
  organizationId: id,
  employmentType: text(50),
  roleTitle: text(200),
  description: longText,
  ...period,
});

export const educationSchema = z.object({
  ...entry,
  organizationId: id,
  degree: text(200),
  ...period,
  /** GPA (IP/IPK) as typed, e.g. "3.85 / 4.00"; '' hides it. */
  gpa: text(20),
});

export const MAX_PROJECT_IMAGES = 30;

export const projectSchema = z.object({
  ...entry,
  title: text(200),
  summary: longText,
  /** Screenshot media ids, in carousel order. */
  imageMediaIds: z.array(id).max(MAX_PROJECT_IMAGES),
  /** Tech-stack technology ids, in tag order. */
  technologyIds: z.array(id).max(50),
  githubUrl: url,
  liveUrl: url,
  details: z.array(z.object({ id, heading: text(150), body: longText })).max(20),
});

export const socialLinkSchema = z.object({
  ...entry,
  displayName: text(150),
  url,
  iconKey,
  iconMediaId: optionalId,
});

export const portfolioDocumentSchema = z
  .object({
    profile: profileSchema,
    organizations: z.array(organizationSchema).max(200),
    technologies: z.array(technologySchema).max(500),
    experiences: z.array(experienceSchema).max(200),
    educations: z.array(educationSchema).max(100),
    projects: z.array(projectSchema).max(200),
    socialLinks: z.array(socialLinkSchema).max(50),
    media: z.array(mediaSchema),
  })
  .superRefine((doc, ctx) => {
    const ids = (list: { id: string }[]) => new Set(list.map((x) => x.id));
    const orgs = ids(doc.organizations);
    const tech = ids(doc.technologies);
    const media = ids(doc.media);

    const ref = (ok: boolean, path: (string | number)[], what: string) => {
      if (!ok) ctx.addIssue({ code: "custom", path, message: `Unknown ${what}` });
    };
    const mediaRef = (value: string | null, path: (string | number)[]) =>
      ref(value === null || media.has(value), path, "media");

    // Every id must be unique across the whole document.
    const seen = new Set<string>();
    const walk = (value: unknown, path: (string | number)[]) => {
      if (Array.isArray(value)) value.forEach((v, i) => walk(v, [...path, i]));
      else if (value && typeof value === "object") {
        const obj = value as Record<string, unknown>;
        if (typeof obj.id === "string" && path[0] !== "media") {
          if (seen.has(obj.id)) ctx.addIssue({ code: "custom", path, message: `Duplicate id ${obj.id}` });
          seen.add(obj.id);
        }
        for (const [k, v] of Object.entries(obj)) walk(v, [...path, k]);
      }
    };
    walk(doc, []);

    const uniqueName = (list: { name: string }[], path: string) => {
      const names = new Set<string>();
      list.forEach((x, i) => {
        const n = x.name.trim().toLowerCase();
        if (!n) return;
        if (names.has(n)) ctx.addIssue({ code: "custom", path: [path, i, "name"], message: `Duplicate name "${x.name}"` });
        names.add(n);
      });
    };
    uniqueName(doc.technologies, "technologies");

    mediaRef(doc.profile.cvMediaId, ["profile", "cvMediaId"]);
    doc.organizations.forEach((o, i) => mediaRef(o.logoMediaId, ["organizations", i, "logoMediaId"]));
    doc.technologies.forEach((t, i) => {
      mediaRef(t.iconMediaId, ["technologies", i, "iconMediaId"]);
      mediaRef(t.certificateMediaId, ["technologies", i, "certificateMediaId"]);
    });
    doc.experiences.forEach((e, i) => ref(orgs.has(e.organizationId), ["experiences", i, "organizationId"], "organization"));
    doc.educations.forEach((e, i) => ref(orgs.has(e.organizationId), ["educations", i, "organizationId"], "organization"));
    doc.projects.forEach((p, i) => {
      p.imageMediaIds.forEach((m, j) => mediaRef(m, ["projects", i, "imageMediaIds", j]));
      const usedTech = new Set<string>();
      p.technologyIds.forEach((t, j) => {
        ref(tech.has(t), ["projects", i, "technologyIds", j], "technology");
        if (usedTech.has(t)) ctx.addIssue({ code: "custom", path: ["projects", i, "technologyIds", j], message: "Technology added twice" });
        usedTech.add(t);
      });
    });
    doc.socialLinks.forEach((s, i) => mediaRef(s.iconMediaId, ["socialLinks", i, "iconMediaId"]));
  });

export type PortfolioDocument = z.infer<typeof portfolioDocumentSchema>;
export type MediaItem = z.infer<typeof mediaSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type Organization = z.infer<typeof organizationSchema>;
export type Technology = z.infer<typeof technologySchema>;
export type Experience = z.infer<typeof experienceSchema>;
export type Education = z.infer<typeof educationSchema>;
export type Project = z.infer<typeof projectSchema>;

/** Technologies shown in the Skills section, in their Skills order. */
export function skillsOf(doc: Pick<PortfolioDocument, "technologies">): Technology[] {
  return doc.technologies.filter((t) => t.skillOrder !== null).sort((a, b) => a.skillOrder! - b.skillOrder!);
}
export type SocialLink = z.infer<typeof socialLinkSchema>;
