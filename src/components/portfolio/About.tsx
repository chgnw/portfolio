import type { ReactNode } from "react";
import { Img } from "./Img";
import { SmartLink } from "./SmartLink";
import type { SectionProps } from "./types";

const Entry = ({ logo, alt, title, org, orgUrl, tag, period, children }: {
  logo: string; alt: string; title: string; org: string; orgUrl: string | null; tag?: string; period: string; children?: ReactNode;
}) => (
  <li className="grid grid-cols-[3rem_1fr] gap-x-4 py-6 sm:grid-cols-[3rem_1fr_auto] sm:gap-x-5">
    {/* Multiply lets logos drawn on white sit on the sand tile without a white box. */}
    <div className="relative h-12 w-12 overflow-hidden rounded-xl bg-sand">
      <Img src={logo} alt={alt} fill sizes="48px" className="object-contain p-1.5 mix-blend-multiply" />
    </div>
    <div className="min-w-0">
      <h4 className="text-[17px] font-semibold leading-snug md:text-lg">{title}</h4>
      <p className="mt-0.5 text-[15px] text-ink-soft md:text-base">
        <SmartLink href={orgUrl} className={orgUrl ? "text-link" : undefined}>{org}</SmartLink>
        {tag && <span className="ml-2 inline-block rounded-full bg-sand px-2.5 py-0.5 align-[1px] text-xs font-medium text-ink-soft">{tag}</span>}
      </p>
      {children}
    </div>
    {period && (
      <p className="col-start-2 mt-2 text-sm tabular-nums text-muted sm:col-start-3 sm:row-start-1 sm:mt-1 sm:whitespace-nowrap sm:text-right">{period}</p>
    )}
  </li>
);

const List = ({ heading, empty, isEmpty, children }: { heading: string; empty: string; isEmpty: boolean; children: ReactNode }) => (
  <div className="mt-12 md:mt-16">
    <h3 className="text-[17px] font-semibold md:text-lg">{heading}</h3>
    {isEmpty ? (
      <p className="mt-3 text-ink-soft">{empty}</p>
    ) : (
      <ul className="mt-3 divide-y divide-line border-y border-line">{children}</ul>
    )}
  </div>
);

/** About: the longer introduction, then experience before education. */
export const About = ({ view }: SectionProps) => {
  const t = view.texts.about;
  return (
    <div className="flex flex-col gap-5 md:flex-row md:gap-10">
      <h2 className="display shrink-0 self-start text-[clamp(2.5rem,4.6vw,3.75rem)] md:sticky md:top-12 md:w-[380px]">{t.heading}</h2>
      <div className="min-w-0 flex-1">
        <p className="max-w-[56ch] whitespace-pre-line text-[19px] leading-relaxed md:text-[23px] md:leading-[1.6]">{view.profile.aboutDescription}</p>

        <List heading={t.experienceHeading} empty={t.experienceEmpty} isEmpty={view.experiences.length === 0}>
          {view.experiences.map((exp) => (
            <Entry key={exp.id} logo={exp.logoUrl} alt={`${exp.company} logo`} title={exp.role} org={exp.company} orgUrl={exp.companyUrl} tag={exp.employmentType} period={exp.period}>
              {exp.description && <p className="mt-2 max-w-[62ch] whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{exp.description}</p>}
            </Entry>
          ))}
        </List>

        <List heading={t.educationHeading} empty={t.educationEmpty} isEmpty={view.educations.length === 0}>
          {view.educations.map((edu) => (
            <Entry key={edu.id} logo={edu.logoUrl} alt={`${edu.institution} logo`} title={edu.degree} org={edu.institution} orgUrl={edu.institutionUrl} period={edu.period}>
              {edu.gpa && <p className="mt-1 text-sm tabular-nums text-muted">{t.gpaLabel} {edu.gpa}</p>}
            </Entry>
          ))}
        </List>
      </div>
    </div>
  );
};
