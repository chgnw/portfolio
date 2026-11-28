"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FiX } from "react-icons/fi";

/**
 * Modal layer for the project details sheet and the certificate viewer:
 * ink scrim, Escape and scrim click close it, focus moves to the close button
 * and back to whatever opened it, and the page underneath stops scrolling.
 */
export function Overlay({
  open,
  onClose,
  label,
  closeLabel,
  variant,
  toolbar,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Accessible name of the dialog. */
  label: string;
  closeLabel: string;
  /** "sheet" slides in from the right; "center" pops in the middle. */
  variant: "sheet" | "center";
  /** Extra controls shown left of the close button. */
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [open]);

  const sheet = variant === "sheet";
  const panel = sheet
    ? { initial: reduce ? { opacity: 0 } : { x: 48, opacity: 0 }, animate: { x: 0, opacity: 1 }, exit: reduce ? { opacity: 0 } : { x: 48, opacity: 0 } }
    : { initial: reduce ? { opacity: 0 } : { y: 12, scale: 0.98, opacity: 0 }, animate: { y: 0, scale: 1, opacity: 1 }, exit: reduce ? { opacity: 0 } : { y: 8, scale: 0.98, opacity: 0 } };

  return (
    <AnimatePresence>
      {open && (
        <div className={`fixed inset-0 z-[70] ${sheet ? "" : "flex items-center justify-center p-4 sm:p-8"}`} role="dialog" aria-modal="true" aria-label={label}>
          <motion.div
            className="absolute inset-0 bg-ink/40"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
          <motion.div
            {...panel}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={
              sheet
                ? "absolute inset-y-0 right-0 flex w-full max-w-[760px] flex-col bg-paper shadow-[0_0_60px_-20px_rgb(29_28_26/0.5)]"
                : "relative flex max-h-full w-full max-w-[920px] flex-col rounded-3xl bg-paper p-3 shadow-[0_40px_80px_-30px_rgb(29_28_26/0.6)] sm:p-4"
            }
          >
            <div className={`flex items-center gap-3 ${sheet ? "border-b border-line px-5 py-4 sm:px-10" : "px-2 pb-3 pt-1 sm:px-3"}`}>
              <div className="min-w-0 flex-1">{toolbar}</div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-sand px-4 py-2 text-sm font-semibold transition-colors hover:bg-sand-deep"
              >
                <FiX aria-hidden />
                {closeLabel}
              </button>
            </div>
            <div className={`min-h-0 flex-1 overflow-y-auto ${sheet ? "px-5 pb-16 pt-8 sm:px-10 sm:pt-10" : ""}`}>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
