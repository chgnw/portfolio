"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { SectionKey } from "@/lib/content/registry";
import type { PortfolioView as View } from "@/lib/content/view";
import { IconProvider } from "@/components/icons/Icon";
import { Navbar } from "./Navbar";
import { Home } from "./Home";
import { About } from "./About";
import { Projects } from "./Projects";
import { Skills } from "./Skills";
import { Contacts } from "./Contacts";
import { Starfield } from "./Starfield";
import { applySky, SKY_BOOT_SCRIPT } from "@/lib/sky";
import type { SectionProps } from "./types";

const sectionComponents: Partial<Record<SectionKey, ComponentType<SectionProps>>> = {
  home: Home,
  about: About,
  projects: Projects,
  skills: Skills,
  contacts: Contacts,
};

const variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
};

interface Props {
  view: View;
  /** Server pre-rendered library icons. */
  icons?: Record<string, ReactNode>;
  /** Controlled section (used by the dashboard preview to follow the editor). */
  section?: SectionKey;
  onSectionChange?: (section: SectionKey) => void;
  /** Secret shortcut to the dashboard (production only). */
  enableDashboardShortcut?: boolean;
  /** Count this page load in the visitor statistics (production site only, not the preview). */
  trackVisit?: boolean;
}

export function PortfolioView({ view, icons = {}, section, onSectionChange, enableDashboardShortcut, trackVisit }: Props) {
  const [internal, setInternal] = useState<SectionKey>(view.nav[0]?.key ?? "home");
  const requested = section ?? internal;
  // Hidden sections fall back to the first visible one.
  const active = view.nav.some((n) => n.key === requested) ? requested : (view.nav[0]?.key ?? "home");
  const ActiveComponent = sectionComponents[active];

  const goTo = (key: SectionKey) => {
    setInternal(key);
    onSectionChange?.(key);
  };

  // Hidden menu: Ctrl/Cmd + Shift + K opens the dashboard login.
  useEffect(() => {
    if (!enableDashboardShortcut) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        window.location.href = "/dashboard";
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enableDashboardShortcut]);

  // One anonymous ping per page load feeds the dashboard's visitor statistics.
  useEffect(() => {
    if (!trackVisit) return;
    const timer = window.setTimeout(() => {
      fetch("/api/visit", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referrer: document.referrer }),
      }).catch(() => {});
    }, 0);
    // Cancelled when the effect is torn down straight away (React's development double-run).
    return () => window.clearTimeout(timer);
  }, [trackVisit]);

  // The sky follows the visitor's clock. The inline script below paints the right
  // sky before the first frame; this keeps it moving while the page stays open.
  const skyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = skyRef.current;
    if (!el) return;
    const tick = () => applySky(el);
    tick();
    const timer = window.setInterval(tick, 30_000);
    const onVisible = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <IconProvider icons={icons}>
      {/* The script sets CSS variables on this element before hydration, hence suppressHydrationWarning. */}
      <div ref={skyRef} className="portfolio-bg text-foreground" suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: SKY_BOOT_SCRIPT }} suppressHydrationWarning />
        <Starfield />
        <Navbar items={view.nav} activeSection={active} setActiveSection={goTo} />
        <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 pb-16 pt-28 sm:px-6">
          <div className="flex w-full max-w-6xl flex-grow items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={variants}
                transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.35 }}
                className="w-full"
              >
                {ActiveComponent && <ActiveComponent view={view} goTo={goTo} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </IconProvider>
  );
}
