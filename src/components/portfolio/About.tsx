import { Img } from "./Img";
import { SectionHeading } from "./SectionHeading";
import { SmartLink } from "./SmartLink";
import type { SectionProps } from "./types";

const Entry = ({ logo, alt, title, titleUrl, period, children }: {
  logo: string; alt: string; title: string; titleUrl: string | null; period: string; children: React.ReactNode;
}) => (
  <li className="glass-effect flex gap-4 rounded-2xl p-5 transition duration-200 hover:border-foreground/20">
    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#f6f8fc] ring-1 ring-foreground/10">
      <Img src={logo} alt={alt} fill sizes="56px" className="object-contain p-1.5" />
    </div>
    <div className="min-w-0 text-left">
      <h4 className="font-display text-lg font-semibold leading-snug">
        <SmartLink href={titleUrl} className={titleUrl ? "transition-colors hover:text-primary" : undefined}>{title}</SmartLink>
      </h4>
      {children}
      {period && <p className="mt-2 text-xs font-medium uppercase tracking-wider text-muted">{period}</p>}
    </div>
  </li>
);

const Column = ({ heading, empty, isEmpty, children }: { heading: string; empty: string; isEmpty: boolean; children: React.ReactNode }) => (
  <section>
    <h3 className="eyebrow mb-4 text-left">{heading}</h3>
    {isEmpty ? <p className="text-left italic text-muted">{empty}</p> : <ul className="space-y-4">{children}</ul>}
  </section>
);

export const About = ({ view }: SectionProps) => {
  const t = view.texts.about;
  return (
    <div className="mx-auto max-w-5xl">
      <SectionHeading title={t.heading} />
      <p className="mx-auto mb-14 max-w-3xl text-center text-lg leading-relaxed text-muted whitespace-pre-line">{view.profile.aboutDescription}</p>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-8">
        <Column heading={t.educationHeading} empty={t.educationEmpty} isEmpty={view.educations.length === 0}>
          {view.educations.map((edu) => (
            <Entry key={edu.id} logo={edu.logoUrl} alt={`${edu.institution} logo`} title={edu.institution} titleUrl={edu.institutionUrl} period={edu.period}>
              <p className="mt-0.5 text-muted">{edu.degree}</p>
            </Entry>
          ))}
        </Column>

        <Column heading={t.experienceHeading} empty={t.experienceEmpty} isEmpty={view.experiences.length === 0}>
          {view.experiences.map((exp) => (
            <Entry key={exp.id} logo={exp.logoUrl} alt={`${exp.company} logo`} title={exp.company} titleUrl={exp.companyUrl} period={exp.period}>
              <p className="mt-0.5 text-muted">
                {exp.role}
                {exp.employmentType && <span className="ml-2 rounded-full bg-foreground/10 px-2 py-0.5 text-xs text-muted">{exp.employmentType}</span>}
              </p>
              {exp.description && <p className="mt-2 text-sm leading-relaxed text-muted whitespace-pre-line">{exp.description}</p>}
            </Entry>
          ))}
        </Column>
      </div>
    </div>
  );
};
