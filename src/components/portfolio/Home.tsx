import { FiArrowRight, FiDownload } from "react-icons/fi";
import { Icon } from "@/components/icons/Icon";
import { SmartLink } from "./SmartLink";
import type { SectionProps } from "./types";

export const Home = ({ view, goTo }: SectionProps) => {
  const t = view.texts.home;
  const { profile } = view;
  const next = view.nav.find((n) => n.key !== "home");

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
      <p className="glass-effect mb-7 inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 text-sm font-medium text-muted">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
        </span>
        {profile.jobTitle}
      </p>

      <h1 className="text-gradient font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">{profile.fullName}</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted whitespace-pre-line">{profile.shortBio}</p>

      <div className="mt-10 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
        {next && (
          <button
            onClick={() => goTo(next.key)}
            className="group inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-7 py-3.5 font-semibold text-pole
                       shadow-lg shadow-black/20 transition duration-200 hover:opacity-90"
          >
            {t.primaryCta}
            <FiArrowRight className="transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        )}
        {profile.cvUrl && (
          <a
            href={profile.cvUrl}
            download={profile.cvFileName}
            className="glass-effect inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 font-semibold text-foreground
                       transition duration-200 hover:border-foreground/25 hover:bg-foreground/10"
          >
            <FiDownload />
            {t.cvCta}
          </a>
        )}
      </div>

      {view.socialLinks.some((l) => l.url) && (
        <ul className="mt-10 flex flex-wrap justify-center gap-2">
          {view.socialLinks.filter((l) => l.url).map((link, i) => (
            <li key={i}>
              <SmartLink
                href={link.url}
                title={link.label}
                className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition duration-200 hover:bg-foreground/10 hover:text-primary"
              >
                <Icon icon={link.icon} size={20} label={link.label} />
              </SmartLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
