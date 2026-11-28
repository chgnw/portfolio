"use client";

import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import type { PortfolioView } from "@/lib/content/view";
import { Img } from "./Img";
import { Overlay } from "./Overlay";
import { Empty, SectionHeading } from "./SectionHeading";
import { SmartLink } from "./SmartLink";
import type { SectionProps } from "./types";

type Project = PortfolioView["projects"][number];

const Links = ({ project }: { project: Project }) =>
  project.links.length ? (
    <div className="flex flex-wrap gap-1">
      {project.links.map((link, k) => (
        <SmartLink
          key={k}
          href={link.url}
          title={link.label}
          className="flex h-10 min-w-10 items-center justify-center rounded-full px-2.5 text-ink-soft transition-colors hover:bg-sand hover:text-ink"
        >
          {link.icon.iconKey || link.icon.imageUrl ? <Icon icon={link.icon} size={19} label={link.label} /> : <span className="text-sm">{link.label}</span>}
        </SmartLink>
      ))}
    </div>
  ) : null;

/** A project: its cover screenshot rising out of a sand well, then title, summary, stack and actions. */
const ProjectCard = ({ project, featured, detailsCta, onOpen }: { project: Project; featured?: boolean; detailsCta: string; onOpen: () => void }) => (
  <article className="group">
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`${project.title} — ${detailsCta}`}
      className={`block w-full overflow-hidden bg-sand ${featured ? "rounded-[22px] px-[6%] pt-[6%] md:rounded-[28px] md:px-14 md:pt-14" : "rounded-[22px] px-[7%] pt-[7%] md:rounded-3xl md:px-10 md:pt-10"}`}
    >
      <span
        className={`relative block overflow-hidden rounded-t-[10px] shadow-[0_24px_50px_-28px_rgb(29_28_26/0.5)] transition-transform duration-500 ease-out-quint group-hover:-translate-y-2 md:rounded-t-xl
          ${featured ? "h-[clamp(190px,40vw,500px)]" : "h-[clamp(190px,24vw,310px)]"}`}
      >
        <Img
          src={project.images[0]}
          alt=""
          fill
          sizes={featured ? "(max-width: 1280px) 90vw, 1090px" : "(max-width: 768px) 90vw, 520px"}
          className="object-cover object-top"
        />
      </span>
    </button>

    <div className={`mt-5 flex flex-col gap-3.5 md:mt-6 ${featured ? "md:flex-row md:items-start md:justify-between md:gap-10" : "md:gap-4"}`}>
      <div className="min-w-0">
        <h3 className={`display ${featured ? "text-[clamp(1.75rem,3vw,2.5rem)]" : "text-[1.75rem]"}`}>{project.title}</h3>
        <p className="mt-2.5 max-w-[56ch] whitespace-pre-line text-base leading-relaxed text-ink-soft md:text-[17px]">{project.summary}</p>
        {project.techStack.length > 0 && <p className="mt-3 text-sm text-muted">{project.techStack.join(" · ")}</p>}
      </div>
      <div className="-ml-2.5 flex shrink-0 items-center gap-3 md:ml-0">
        <Links project={project} />
        <button type="button" onClick={onOpen} aria-haspopup="dialog" className="text-link whitespace-nowrap text-[15px] font-semibold">
          {detailsCta}
        </button>
      </div>
    </div>
  </article>
);

/** Every screenshot and detail section of one project. */
const ProjectDetails = ({ project }: { project: Project }) => (
  <>
    <h2 className="display text-[clamp(2.25rem,4vw,3rem)]">{project.title}</h2>
    <p className="mt-3 max-w-[56ch] whitespace-pre-line text-[17px] leading-relaxed text-ink-soft md:text-lg">{project.summary}</p>
    {project.techStack.length > 0 && (
      <ul className="mt-5 flex flex-wrap gap-2">
        {project.techStack.map((tech) => (
          <li key={tech} className="rounded-full bg-sand px-3 py-1 text-sm font-medium text-ink-soft">{tech}</li>
        ))}
      </ul>
    )}

    <div className="mt-8 space-y-4 md:mt-10">
      {project.images.map((img, j) => (
        <div key={`${img}-${j}`} className="rounded-[18px] bg-sand p-2.5 sm:rounded-[20px] sm:p-4">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[9px]">
            <Img src={img} alt={`${project.title} screenshot ${j + 1}`} fill sizes="(max-width: 760px) 92vw, 680px" className="object-cover object-top" />
          </div>
        </div>
      ))}
    </div>

    {project.details.length > 0 && (
      <div className="mt-10 space-y-8 md:mt-12">
        {project.details.map((d, k) => (
          <section key={k}>
            <h3 className="text-[17px] font-semibold md:text-lg">{d.heading}</h3>
            <p className="mt-2 max-w-[62ch] whitespace-pre-line text-[15px] leading-relaxed text-ink-soft md:text-base">{d.body}</p>
          </section>
        ))}
      </div>
    )}
  </>
);

export const Projects = ({ view }: SectionProps) => {
  const t = view.texts.projects;
  const [openId, setOpenId] = useState<string | null>(null);
  const open = view.projects.find((p) => p.id === openId) ?? null;
  const [featured, ...rest] = view.projects;

  return (
    <>
      <SectionHeading title={t.heading} tagline={t.tagline} />
      {view.projects.length === 0 && <Empty>{t.empty}</Empty>}

      {featured && <ProjectCard project={featured} featured detailsCta={t.detailsCta} onOpen={() => setOpenId(featured.id)} />}
      {rest.length > 0 && (
        <div className="mt-16 grid gap-x-10 gap-y-16 md:mt-24 md:grid-cols-2">
          {rest.map((project) => (
            <ProjectCard key={project.id} project={project} detailsCta={t.detailsCta} onOpen={() => setOpenId(project.id)} />
          ))}
        </div>
      )}

      <Overlay
        open={!!open}
        onClose={() => setOpenId(null)}
        label={open?.title ?? ""}
        closeLabel={t.closeLabel}
        variant="sheet"
        toolbar={open ? <Links project={open} /> : null}
      >
        {open && <ProjectDetails project={open} />}
      </Overlay>
    </>
  );
};
