/** Section title with an optional tagline set against it on wide screens. */
export function SectionHeading({ title, tagline }: { title: string; tagline?: string }) {
  return (
    <header className="mb-9 flex flex-col gap-3 md:mb-16 md:flex-row md:items-end md:justify-between md:gap-10">
      <h2 className="display text-[clamp(2.5rem,4.6vw,3.75rem)]">{title}</h2>
      {tagline && <p className="max-w-[40ch] whitespace-pre-line text-[17px] leading-relaxed text-ink-soft md:text-right md:text-lg">{tagline}</p>}
    </header>
  );
}

/** Splits a line into words that rise in sequence (the page's one entrance). */
export function RisingWords({ text, start = 0, step = 70 }: { text: string; start?: number; step?: number }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      {words.map((word, i) => (
        <span key={`${i}-${word}`}>
          <span className="enter-word" style={{ animationDelay: `${start + i * step}ms` }}>
            {word}
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

/** Empty-list line, in the section's voice. */
export const Empty = ({ children }: { children: string }) => <p className="text-[17px] text-ink-soft">{children}</p>;
