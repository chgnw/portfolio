/**
 * The page layout and its wording are fixed in code: the dashboard edits the
 * content (profile, skills, projects, experience, education, contacts, CV),
 * never the structure. Change the order or a heading here.
 */
export const SECTION_KEYS = ["home", "skills", "projects", "about", "contacts"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

/** Sections top to bottom, with their navbar label. */
export const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: "home", label: "Home" },
  { key: "skills", label: "Skills" },
  { key: "projects", label: "Projects" },
  { key: "about", label: "About" },
  { key: "contacts", label: "Contacts" },
];

/** Every heading, label and placeholder shown on the site. */
export const SITE_TEXT = {
  presentLabel: "Present",
  home: {
    primaryCta: "Get to Know Me Better",
    cvCta: "Download CV",
  },
  skills: {
    heading: "Skills",
    tagline: "",
    certificateCta: "View Certificate",
    empty: "No skills added yet.",
    closeLabel: "Close",
  },
  projects: {
    heading: "My Projects",
    tagline: "Here's some of the projects I've worked on.",
    detailsCta: "View details",
    closeLabel: "Close",
    empty: "No projects yet.",
  },
  about: {
    heading: "About Me",
    educationHeading: "Educations",
    gpaLabel: "GPA",
    experienceHeading: "Experiences",
    educationEmpty: "No education added yet.",
    experienceEmpty: "No experience added yet.",
  },
  contacts: {
    heading: "Contact Me",
    tagline: "Interested to work with me? Let me know!",
    empty: "No links added yet.",
  },
} as const;

/** Placeholders for profile fields (shown on the site when empty). */
export const PROFILE_FALLBACK = {
  fullName: "Your Name",
  jobTitle: "Your Job Title",
  shortBio: "A short introduction about yourself goes here.",
  aboutDescription: "Tell visitors more about who you are and what you do.",
  cvFileName: "cv.pdf",
};

/** Placeholder image for missing logos / screenshots. */
export const PLACEHOLDER_IMAGE = "/unavailable.png";
