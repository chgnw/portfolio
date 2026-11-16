"use client";

import { motion } from "framer-motion";
import type { SectionKey } from "@/lib/content/registry";

interface NavbarProps {
  items: { key: SectionKey; label: string }[];
  activeSection: SectionKey;
  setActiveSection: (section: SectionKey) => void;
}

export const Navbar = ({ items, setActiveSection, activeSection }: NavbarProps) => {
  return (
    <nav aria-label="Sections" className="fixed inset-x-0 top-4 z-50 flex justify-center px-3">
      <div className="glass-effect max-w-full rounded-full p-1.5">
        <div className="flex gap-1 overflow-x-auto scrollbar-hide">
          {items.map((item) => {
            const active = activeSection === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setActiveSection(item.key)}
                aria-current={active ? "page" : undefined}
                className={`relative whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-200 sm:px-5
                  ${active ? "text-foreground" : "text-muted hover:text-foreground"}`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-full bg-foreground/12 ring-1 ring-inset ring-foreground/15"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
