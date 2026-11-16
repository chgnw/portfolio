import type { ReactNode } from "react";
import {
  FiAward, FiBarChart2, FiBookOpen, FiBriefcase, FiClock, FiCode, FiFolder, FiGrid, FiHome, FiImage, FiSend, FiShare2, FiTag, FiType, FiUser, FiUserCheck,
} from "react-icons/fi";
import type { SectionKey } from "@/lib/content/registry";
import type { PortfolioDocument } from "@/lib/content/schema";

export interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  /** Item count shown next to the label. */
  count?: (doc: PortfolioDocument) => number;
  /** Portfolio section the live preview shows while this menu is open. */
  preview?: SectionKey;
}

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "", items: [{ href: "/dashboard", label: "Overview", icon: <FiHome /> }] },
  {
    label: "Content",
    items: [
      { href: "/dashboard/profile", label: "Profile", icon: <FiUser />, preview: "home" },
      { href: "/dashboard/experience", label: "Experience", icon: <FiBriefcase />, count: (d) => d.experiences.length, preview: "about" },
      { href: "/dashboard/education", label: "Education", icon: <FiBookOpen />, count: (d) => d.educations.length, preview: "about" },
      { href: "/dashboard/projects", label: "Projects", icon: <FiFolder />, count: (d) => d.projects.length, preview: "projects" },
      { href: "/dashboard/skills", label: "Skills", icon: <FiAward />, count: (d) => d.skills.length, preview: "skills" },
      { href: "/dashboard/social", label: "Social links", icon: <FiShare2 />, count: (d) => d.socialLinks.length, preview: "contacts" },
      { href: "/dashboard/texts", label: "Texts & sections", icon: <FiType />, preview: "home" },
    ],
  },
  {
    label: "Library",
    items: [
      { href: "/dashboard/organizations", label: "Organizations", icon: <FiGrid />, count: (d) => d.organizations.length },
      { href: "/dashboard/technologies", label: "Technologies", icon: <FiCode />, count: (d) => d.technologies.length },
      { href: "/dashboard/employment-types", label: "Employment types", icon: <FiTag />, count: (d) => d.employmentTypes.length },
      { href: "/dashboard/media", label: "Media", icon: <FiImage />, count: (d) => d.media.length },
    ],
  },
  {
    label: "Publishing",
    items: [
      { href: "/dashboard/publish", label: "Review & publish", icon: <FiSend /> },
      { href: "/dashboard/history", label: "History", icon: <FiClock /> },
    ],
  },
  { label: "Insights", items: [{ href: "/dashboard/visitors", label: "Visitors", icon: <FiBarChart2 /> }] },
  { label: "", items: [{ href: "/dashboard/account", label: "Account", icon: <FiUserCheck /> }] },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

/** The menu a path belongs to (longest matching prefix). */
export function activeNavItem(pathname: string): NavItem | undefined {
  return ALL_ITEMS
    .filter((i) => (i.href === "/dashboard" ? pathname === "/dashboard" : pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/** Which portfolio section the preview should show for a path (undefined = no preview for this page). */
export function previewSectionFor(pathname: string): SectionKey | undefined {
  const texts = pathname.match(/^\/dashboard\/texts\/([a-z]+)/);
  if (texts) return texts[1] === "global" ? "home" : (texts[1] as SectionKey);
  return activeNavItem(pathname)?.preview;
}
