"use client";

import { motion } from "framer-motion";
import type { SectionKey } from "@/lib/content/registry";

interface NavbarProps {
  items: { key: SectionKey; label: string }[];
  activeSection: SectionKey;
  setActiveSection: (section: SectionKey) => void;
}

/** Floating dock at the bottom centre: always within thumb reach, never over the headline. */
export const Navbar = ({ items, setActiveSection, activeSection }: NavbarProps) => (
  <nav aria-label="Sections" className="fixed inset-x-0 bottom-5 z-50 flex justify-center px-3">
    <ul className="scrollbar-hide flex max-w-full gap-0.5 overflow-x-auto rounded-full bg-ink p-1.5 shadow-[0_18px_40px_-18px_rgb(29_28_26/0.6)]">
      {items.map((item) => {
        const active = activeSection === item.key;
        return (
          <li key={item.key}>
            <a
              href={`#${item.key}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveSection(item.key);
              }}
              aria-current={active ? "true" : undefined}
              className={`relative block whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors duration-200 sm:px-4
                ${active ? "text-ink delay-150" : "text-paper/70 hover:text-paper"}`}
            >
              {active && (
                <motion.span
                  layoutId="dock-active"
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
);
