/**
 * The portfolio's sky follows the visitor's clock.
 *
 * `computeSky(hour)` turns a local time (0–24, fractional) into CSS custom
 * properties: the sky gradient, the sun/moon glow and its position, star
 * brightness and the ink colours. Everything is blended between keyframes by
 * the exact time, so the page drifts through the day instead of switching
 * themes.
 *
 * The one thing that can't blend is ink polarity (light text on a dark sky,
 * dark text on a bright one): mid-grey text is unreadable on anything. It
 * changes twice a day, around sunrise and sunset, and CSS fades it.
 *
 * Readability is enforced here, not hoped for: every text colour is checked
 * (WCAG contrast ≥ 4.6) against the band of sky it can sit on, and upgraded,
 * or the sky veiled, until it passes.
 *
 * IMPORTANT: this function must stay self-contained (no imports, no outer
 * variables). Its source is inlined into the page so the right sky is painted
 * before the first frame — see SKY_BOOT_SCRIPT.
 */
export function computeSky(hourInput: number): Record<string, string> {
  type RGB = number[];
  const hour = Math.min(24, Math.max(0, Number.isFinite(hourInput) ? hourInput : 21));

  // hour, top, middle, horizon, glow colour, glow strength, stars, accent on a dark sky
  const K: [number, string, string, string, string, number, number, string][] = [
    [0, "05070f", "0a1030", "171c48", "9db4ff", 0.12, 1, "8fc0ff"],
    [4.5, "05070f", "0a1030", "171c48", "9db4ff", 0.12, 1, "8fc0ff"],
    [5.5, "0c1236", "2c2a66", "7a4a7c", "ff9e7a", 0.28, 0.5, "c9b8ff"],
    [6.5, "1c2a63", "6b4c8f", "f0a07e", "ffb48a", 0.55, 0.1, "ffd3b0"],
    [8, "6aa6e0", "9cc9f0", "fde3c8", "fff1cf", 0.5, 0, "ffd3b0"],
    [10, "6db3f0", "a4d3f7", "e9f5ff", "ffffff", 0.45, 0, "8fc0ff"],
    [13, "62aced", "8fc8f5", "dff0ff", "ffffff", 0.45, 0, "8fc0ff"],
    [16, "6aa9e2", "a9cdea", "ffe6b8", "ffd98a", 0.5, 0, "ffd3b0"],
    [17.75, "7fa0d6", "e0a999", "ffbf73", "ffb35c", 0.6, 0, "ffd3b0"],
    [18.5, "2a2f72", "8a4674", "ff9f5e", "ff9a52", 0.55, 0.1, "ffd0a8"],
    [19.5, "141a4a", "3a2f6e", "7d4a78", "c58ab0", 0.25, 0.6, "c9b8ff"],
    [21, "05070f", "0a1030", "171c48", "9db4ff", 0.12, 1, "8fc0ff"],
    [24, "05070f", "0a1030", "171c48", "9db4ff", 0.12, 1, "8fc0ff"],
  ];

  const hex = (h: string): RGB => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (c: RGB) => "rgb(" + Math.round(c[0]) + " " + Math.round(c[1]) + " " + Math.round(c[2]) + ")";
  const rgba = (c: RGB, a: number) => "rgb(" + Math.round(c[0]) + " " + Math.round(c[1]) + " " + Math.round(c[2]) + " / " + a.toFixed(3) + ")";
  const lum = (c: RGB) => {
    const f = (v: number) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a: RGB, b: RGB) => {
    const x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };

  let i = 0;
  while (i < K.length - 2 && hour >= K[i + 1][0]) i++;
  const A = K[i], B = K[i + 1];
  const raw = (hour - A[0]) / (B[0] - A[0] || 1);
  const t = raw * raw * (3 - 2 * raw);
  const top = mix(hex(A[1]), hex(B[1]), t), mid = mix(hex(A[2]), hex(B[2]), t), bot = mix(hex(A[3]), hex(B[3]), t);
  // The warm horizon is kept to the bottom fifth of the viewport (see .portfolio-bg).
  const low = mix(mid, bot, 0.25);
  const glow = mix(hex(A[4]), hex(B[4]), t);
  const glowA = A[5] + (B[5] - A[5]) * t;
  const stars = A[6] + (B[6] - A[6]) * t;
  const accentOnDark = mix(hex(A[7]), hex(B[7]), t);

  // Ink polarity follows the sky behind the main content.
  const day = lum(mix(top, mid, 0.7)) > 0.2;
  const ink: RGB = day ? [11, 26, 51] : [255, 255, 255];
  const soft: RGB = day ? [44, 62, 94] : [199, 207, 232];
  const pole: RGB = day ? [255, 255, 255] : [8, 12, 28];
  const MIN = 4.6;

  // Text set straight on the sky can sit anywhere from the top down to the start of the horizon.
  const textZone = [top, mix(top, mid, 0.5), mid, low];
  // Panels (navbar, cards, form) can sit anywhere, horizon included.
  const panelZone = [top, mid, low, bot];
  const worst = (c: RGB, zone: RGB[], veil: number, panel: number) =>
    Math.min.apply(null, zone.map((bg) => ratio(c, mix(mix(bg, pole, veil), pole, panel))));

  // Secondary text uses the softer tone when it passes, the full ink when it doesn't.
  const muted = worst(soft, textZone, 0, 0) >= MIN ? soft : ink;
  // Last resort around sunrise and sunset: veil the whole sky, only as much as needed.
  let veil = 0;
  while (worst(muted, textZone, veil, 0) < MIN && veil < 0.9) veil += 0.05;
  // Panel strength rises until the soft tone passes on it.
  let panel = 0.55;
  while (worst(soft, panelZone, veil, panel) < MIN && panel < 0.95) panel += 0.05;

  const accentTone: RGB = day ? [11, 79, 168] : accentOnDark;
  // Accent on panels (links, small buttons) and accent set straight on the sky (section labels).
  const accent = worst(accentTone, panelZone, veil, panel) >= MIN ? accentTone : ink;
  const label = worst(accentTone, textZone, veil, 0) >= MIN ? accentTone : muted;

  // The sun crosses the sky from 6:00 to 18:00; the moon takes the night shift.
  const sunUp = hour >= 6 && hour <= 18;
  const p = sunUp ? (hour - 6) / 12 : ((hour + 6) % 24) / 12;

  return {
    "--sky-top": rgb(top),
    "--sky-mid": rgb(mid),
    "--sky-low": rgb(low),
    "--sky-bot": rgb(bot),
    "--sky-glow": rgba(glow, glowA),
    "--sky-glow-x": (8 + p * 84).toFixed(1) + "%",
    "--sky-glow-y": (88 - Math.sin(Math.PI * p) * 74).toFixed(1) + "%",
    "--sky-veil": rgba(pole, veil),
    "--sky-stars": stars.toFixed(3),
    "--sky-ink": rgb(ink),
    "--sky-muted": rgb(muted),
    "--sky-pole": rgb(pole),
    "--sky-accent": rgb(accent),
    "--sky-label": rgb(label),
    "--sky-surface": rgba(pole, panel),
    "--sky-line": day ? "rgb(11 26 51 / 0.16)" : "rgb(255 255 255 / 0.14)",
    "--sky-scheme": day ? "light" : "dark",
  };
}

/** Local time as a fractional hour. `?sky=14.5` in the URL pins a time (for demos and testing). */
export function currentSkyHour(): number {
  const pinned = typeof window !== "undefined" ? parseFloat(new URLSearchParams(window.location.search).get("sky") ?? "") : NaN;
  if (Number.isFinite(pinned)) return Math.min(24, Math.max(0, pinned));
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
}

export function applySky(el: HTMLElement, hour: number = currentSkyHour()): void {
  const vars = computeSky(hour);
  for (const name in vars) el.style.setProperty(name, vars[name]);
}

/**
 * Runs inline, right after the sky element opens, so the first paint already
 * shows the visitor's time of day (the HTML itself is static and can't know it).
 */
export const SKY_BOOT_SCRIPT =
  "(function(){try{var c=" + computeSky.toString() +
  ";var e=document.currentScript.parentElement,q=parseFloat(new URLSearchParams(location.search).get('sky')),d=new Date()," +
  "h=isFinite(q)?q:d.getHours()+d.getMinutes()/60,v=c(h);for(var k in v)e.style.setProperty(k,v[k]);}catch(_){}})();";
