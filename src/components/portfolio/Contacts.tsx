"use client";
import { useState, useRef } from "react";
import emailjs from "@emailjs/browser";
import { Icon } from "@/components/icons/Icon";
import { SectionHeading } from "./SectionHeading";
import { SmartLink } from "./SmartLink";
import type { SectionProps } from "./types";

const EMAILJS = {
  serviceId: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ?? "",
  templateId: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID ?? "",
  publicKey: process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY ?? "",
};

const inputClass =
  "w-full rounded-xl border border-foreground/10 bg-foreground/5 px-4 py-3 text-foreground placeholder:text-muted outline-none transition " +
  "hover:border-foreground/20 focus:border-primary focus:bg-foreground/[0.07] focus:ring-2 focus:ring-primary/25";

export const Contacts = ({ view }: SectionProps) => {
  const t = view.texts.contacts;
  const form = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");

  const sendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.current) return;
    setStatus("sending");

    emailjs.sendForm(EMAILJS.serviceId, EMAILJS.templateId, form.current, EMAILJS.publicKey).then(
      () => {
        setStatus("success");
        form.current?.reset();
        setTimeout(() => setStatus("idle"), 3000);
      },
      () => {
        setStatus("error");
        setTimeout(() => setStatus("idle"), 3000);
      },
    );
  };

  const buttonClasses = {
    sending: "cursor-not-allowed bg-foreground/15 text-muted",
    success: "bg-emerald-400 text-emerald-950",
    error: "bg-red-400 text-red-950",
    idle: "cursor-pointer bg-foreground text-pole shadow-lg shadow-black/20 hover:opacity-90",
  }[status];
  const buttonLabel = { sending: t.sendingLabel, success: t.successLabel, error: t.errorLabel, idle: t.submitLabel }[status];

  return (
    <div className="mx-auto max-w-5xl">
      <SectionHeading title={t.heading} tagline={t.tagline} />

      <div className={`grid gap-8 ${view.socialLinks.length > 0 ? "md:grid-cols-[2fr_3fr]" : "mx-auto max-w-2xl"}`}>
        {view.socialLinks.length > 0 && (
          <aside className="text-left">
            <p className="eyebrow mb-4">{t.socialHeading}</p>
            <ul className="space-y-2">
              {view.socialLinks.map((link, i) => (
                <li key={i}>
                  <SmartLink
                    href={link.url}
                    className={`glass-effect flex items-center gap-3 rounded-2xl px-4 py-3 text-muted transition duration-200 ${link.url ? "hover:border-primary/40 hover:text-primary" : ""}`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-foreground/5">
                      <Icon icon={link.icon} size={20} />
                    </span>
                    <span className="min-w-0 truncate font-medium">{link.label}</span>
                  </SmartLink>
                </li>
              ))}
            </ul>
          </aside>
        )}

        <form ref={form} onSubmit={sendEmail} className="glass-effect w-full space-y-4 rounded-2xl p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input type="text" name="name" aria-label={t.namePlaceholder} placeholder={t.namePlaceholder} autoComplete="name" required className={inputClass} />
            <input type="email" name="email" aria-label={t.emailPlaceholder} placeholder={t.emailPlaceholder} autoComplete="email" required className={inputClass} />
          </div>
          <textarea name="message" aria-label={t.messagePlaceholder} placeholder={t.messagePlaceholder} rows={6} required className={`${inputClass} resize-y`}></textarea>

          <button
            type="submit"
            disabled={status === "sending"}
            aria-live="polite"
            className={`w-full rounded-full py-3.5 font-semibold transition duration-200 ${buttonClasses}`}
          >
            {buttonLabel}
          </button>
        </form>
      </div>
    </div>
  );
};
