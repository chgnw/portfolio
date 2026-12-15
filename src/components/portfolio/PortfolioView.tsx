"use client";

import { useCallback, useEffect, useState, type ComponentType, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import type { SectionKey } from "@/lib/content/registry";
import type { PortfolioView as View } from "@/lib/content/view";
import { IconProvider } from "@/components/icons/Icon";
import { LogoMark } from "@/components/Logo";
import { Navbar } from "./Navbar";
import { Home } from "./Home";
import { About } from "./About";
import { Projects } from "./Projects";
import { Skills } from "./Skills";
import { Contacts } from "./Contacts";
import type { SectionProps } from "./types";

const sectionComponents: Record<SectionKey, ComponentType<SectionProps>> = {
  home: Home,
  skills: Skills,
  projects: Projects,
  about: About,
  contacts: Contacts,
};

interface Props {
  view: View;
  /** Server pre-rendered library icons. */
  icons?: Record<string, ReactNode>;
  /** Scrolls to this section when it changes (the dashboard preview follows the editor). */
  section?: SectionKey;
  /** Secret shortcut to the dashboard (production only). */
  enableDashboardShortcut?: boolean;
}

/** The whole site: one scrolling page, sections in a fixed order, a top bar to move between them. */
export function PortfolioView({ view, icons = {}, section, enableDashboardShortcut }: Props) {
  const [active, setActive] = useState<SectionKey>("home");
  const reduceMotion = useReducedMotion();

  const goTo = useCallback(
    (key: SectionKey, instant = false) => {
      setActive(key);
      document.getElementById(key)?.scrollIntoView({ behavior: instant || reduceMotion ? "instant" : "smooth", block: "start" });
    },
    [reduceMotion],
  );

  // The dashboard preview jumps straight to the section being edited. On first
  // load the frame is still being sized, so jump again once it has settled.
  // "instant", not "auto": html has scroll-behavior: smooth, which would animate "auto".
  useEffect(() => {
    if (!section) return;
    const jump = () => goTo(section, true);
    jump();
    const timer = window.setTimeout(jump, 400);
    window.addEventListener("resize", jump);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", jump);
    };
  }, [section, goTo]);

  // Highlight the section that crosses the middle of the screen.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id as SectionKey);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const { key } of view.nav) {
      const el = document.getElementById(key);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [view.nav]);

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

  return (
    <IconProvider icons={icons}>
      <div className="min-h-screen bg-paper text-ink">
        <main>
          {view.nav.map(({ key, label }) => {
            const Section = sectionComponents[key];
            return (
              <section
                key={key}
                id={key}
                aria-label={key === "home" ? undefined : label}
                className={`mx-auto w-full max-w-[1280px] px-5 sm:px-10 ${key === "home" ? "pt-[clamp(7.5rem,17vh,10rem)]" : "pt-26 md:pt-40"}`}
              >
                <Section view={view} goTo={goTo} />
              </section>
            );
          })}
        </main>
        <footer className="mx-auto flex w-full max-w-[1280px] items-center gap-3 px-5 pb-12 pt-24 text-sm text-muted sm:px-10 md:pt-30">
          <LogoMark className="h-6 w-6 text-ink" />
          <span>© {new Date().getFullYear()} {view.profile.fullName}</span>
        </footer>
        <Navbar brand={view.profile.fullName} items={view.nav} activeSection={active} setActiveSection={goTo} />
      </div>
    </IconProvider>
  );
}
