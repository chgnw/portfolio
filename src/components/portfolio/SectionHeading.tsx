/** Shared section title: small eyebrow label, display heading and optional tagline. */
export function SectionHeading({ eyebrow, title, tagline }: { eyebrow?: string; title: string; tagline?: string }) {
  return (
    <header className="mx-auto mb-10 max-w-2xl text-center md:mb-14">
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2 className="font-display text-4xl font-bold tracking-tight md:text-5xl">{title}</h2>
      {tagline && <p className="mt-4 text-lg leading-relaxed text-muted whitespace-pre-line">{tagline}</p>}
    </header>
  );
}
