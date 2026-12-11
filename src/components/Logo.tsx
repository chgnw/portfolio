/**
 * The CG monogram: a G nested inside a C, with a signal-orange dot in the C's mouth.
 * Strokes use currentColor, so set the colour with a text-* class. Source files live in public/brand.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <g fill="none" stroke="currentColor" strokeWidth={7}>
        <path d="M75.7 19.4A40 40 0 1 0 75.7 80.6" />
        <path d="M65.3 37.1A20 20 0 1 0 70 50H53" />
      </g>
      <circle cx={86} cy={50} r={5} className="fill-signal" />
    </svg>
  );
}
