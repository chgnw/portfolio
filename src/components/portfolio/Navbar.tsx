"use client";

import { motion } from "framer-motion";
import { LogoMark } from "@/components/Logo";
import type { SectionKey } from "@/lib/content/registry";

interface NavbarProps {
  brand: string;
  items: { key: SectionKey; label: string }[];
  activeSection: SectionKey;
  setActiveSection: (section: SectionKey) => void;
}

/**
 * Floating at the top: the monogram alone in the top-left corner (it leads
 * home), the sections in a pill centred on the page. Nothing spans the width,
 * so clicks between them reach the page. On phones the pill sits right of the
 * monogram, where there is room for it.
 */
export const Navbar = ({ brand, items, setActiveSection, activeSection }: NavbarProps) => {
  const home = items[0]?.key;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-50">
      <nav aria-label="Sections" className="mx-auto flex w-full max-w-[1280px] items-center gap-3 px-5 sm:px-10 md:grid md:grid-cols-[1fr_auto_1fr]">
        <a
          href={home ? `#${home}` : "#"}
          onClick={(e) => {
            e.preventDefault();
            if (home) setActiveSection(home);
          }}
          aria-label={`${brand} — home`}
          title={brand}
          className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center justify-self-start rounded-full bg-paper/85 text-ink shadow-[0_10px_30px_-14px_rgb(29_28_26/0.45)] backdrop-blur-md"
        >
          <LogoMark className="h-7 w-7" />
        </a>
        <ul className="scrollbar-hide pointer-events-auto ml-auto flex min-w-0 gap-0.5 overflow-x-auto rounded-full bg-ink p-1.5 shadow-[0_18px_40px_-18px_rgb(29_28_26/0.6)] md:ml-0">
          {items.map((item) => {
            const active = activeSection === item.key;
            return (
              // On phones the monogram already leads home, which leaves room for the other sections.
              <li key={item.key} className={item.key === home ? "hidden sm:block" : undefined}>
                <a
                  href={`#${item.key}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveSection(item.key);
                  }}
                  aria-current={active ? "true" : undefined}
                  className={`relative block whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm font-medium transition-colors duration-200 sm:px-4
                    ${active ? "text-ink delay-150" : "text-paper/70 hover:text-paper"}`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-full bg-paper"
                      transition={{ type: "spring", stiffness: 480, damping: 38 }}
                    />
                  )}
                  <span className="relative">{item.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
};
