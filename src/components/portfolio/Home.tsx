import { FiArrowDown, FiArrowRight, FiDownload } from "react-icons/fi";
import { Icon } from "@/components/icons/Icon";
import { Img } from "./Img";
import { RisingWords } from "./SectionHeading";
import { SmartLink } from "./SmartLink";
import type { SectionProps } from "./types";

export const primaryButton =
  "group inline-flex items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[15px] font-semibold text-paper transition-colors duration-200 hover:bg-ink-hover";
export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-full border border-ink/20 px-6 py-3.5 text-[15px] font-semibold text-ink transition-colors duration-200 hover:border-ink/35 hover:bg-sand";

/** Header: name and role set large, bio and the two actions, then the featured project rising out of its well. */
export const Home = ({ view, goTo }: SectionProps) => {
  const t = view.texts.home;
  const { profile } = view;
  const next = view.nav[1];
  const projects = view.nav.find((n) => n.key === "projects");
  const featured = projects ? view.projects[0] : undefined;
  const socials = view.socialLinks.filter((l) => l.url);
  const nameWords = profile.fullName.split(/\s+/).filter(Boolean).length;

  return (
    <>
      <h1 className="display text-[clamp(2.75rem,7.4vw,6rem)]">
        <span className="block">
          <RisingWords text={profile.fullName} />
        </span>
        <span className="block text-ink-soft">
          <RisingWords text={profile.jobTitle} start={nameWords * 70 + 80} />
        </span>
      </h1>

      <div className="mt-8 flex flex-col gap-7 md:mt-14 md:flex-row md:items-end md:justify-between md:gap-10">
        <p className="enter-fade max-w-[46ch] whitespace-pre-line text-lg leading-relaxed text-ink-soft md:text-xl" style={{ animationDelay: "450ms" }}>
          {profile.shortBio}
        </p>

        <div className="enter-fade flex flex-col items-stretch gap-5 sm:items-start md:shrink-0 md:items-end" style={{ animationDelay: "550ms" }}>
          <div className="flex flex-col gap-3 sm:flex-row">
            {next && (
              <button type="button" onClick={() => goTo(next.key)} className={primaryButton}>
                {t.primaryCta}
                <FiArrowRight aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            )}
            {profile.cvUrl && (
              <a href={profile.cvUrl} download={profile.cvFileName} className={secondaryButton}>
                <FiDownload aria-hidden />
                {t.cvCta}
              </a>
            )}
          </div>
          {socials.length > 0 && (
            <ul className="-mx-2.5 flex flex-wrap gap-1">
              {socials.map((link, i) => (
                <li key={i}>
                  <SmartLink
                    href={link.url}
                    title={link.label}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-colors duration-200 hover:bg-sand hover:text-ink"
                  >
                    <Icon icon={link.icon} size={20} label={link.label} />
                  </SmartLink>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {featured && projects && (
        <div className="enter-well mt-11 md:mt-20" style={{ animationDelay: "650ms" }}>
          <button
            type="button"
            onClick={() => goTo("projects")}
            aria-label={`${featured.title} — ${projects.label}`}
            className="group block w-full overflow-hidden rounded-[22px] bg-sand px-[6%] pt-[6%] md:rounded-[28px] md:px-14 md:pt-14"
          >
            <span className="relative block h-[clamp(190px,40vw,500px)] overflow-hidden rounded-t-[10px] shadow-[0_28px_60px_-30px_rgb(29_28_26/0.55)] transition-transform duration-500 ease-out-quint group-hover:-translate-y-2 md:rounded-t-[14px]">
              <Img src={featured.images[0]} alt="" fill priority sizes="(max-width: 1280px) 90vw, 1090px" className="object-cover object-top" />
            </span>
          </button>
          <div className="mt-4 flex items-baseline justify-between gap-6 text-sm text-ink-soft">
            <p className="min-w-0 truncate">
              <span className="font-semibold text-ink">{featured.title}</span>
              <span className="hidden sm:inline"> · {featured.summary}</span>
            </p>
            <button type="button" onClick={() => goTo("projects")} className="flex shrink-0 items-center gap-1.5 font-medium transition-colors hover:text-ink">
              {projects.label}
              <FiArrowDown aria-hidden />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
