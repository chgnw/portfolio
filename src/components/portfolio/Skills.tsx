"use client";

import { useState } from "react";
import { FiAward } from "react-icons/fi";
import { Icon } from "@/components/icons/Icon";
import { CertificateModal } from "./CertificateModal";
import { Empty, SectionHeading } from "./SectionHeading";
import type { SectionProps } from "./types";

/** Skills as warm sand chips; a skill with a certificate carries a link that opens it. */
export const Skills = ({ view }: SectionProps) => {
  const t = view.texts.skills;
  const [open, setOpen] = useState<{ name: string; url: string } | null>(null);

  return (
    <>
      <SectionHeading title={t.heading} tagline={t.tagline} />
      {view.skills.length === 0 && <Empty>{t.empty}</Empty>}

      <ul className="flex flex-wrap gap-2 md:gap-3">
        {view.skills.map((skill) => (
          <li key={skill.id} className="flex items-center gap-2.5 rounded-full bg-sand py-2.5 pl-3 pr-4 text-[15px] font-medium md:gap-3 md:py-3 md:pl-3.5 md:pr-5 md:text-[17px]">
            <Icon icon={skill.icon} label={skill.name} className="text-[22px] md:text-[26px]" />
            <span>{skill.name}</span>
            {skill.certificateUrl && (
              <button
                type="button"
                onClick={() => setOpen({ name: skill.name, url: skill.certificateUrl! })}
                className="-my-1 ml-0.5 flex items-center gap-1.5 rounded-full border-l border-ink/15 py-1 pl-3 pr-1 text-[13px] font-semibold text-signal-ink transition-colors hover:text-ink md:ml-1 md:pl-3.5 md:text-sm"
                aria-label={`${t.certificateCta}: ${skill.name}`}
              >
                <FiAward aria-hidden />
                {t.certificateCta}
              </button>
            )}
          </li>
        ))}
      </ul>

      <CertificateModal skill={open?.name ?? null} imageSrc={open?.url ?? null} closeLabel={t.closeLabel} onClose={() => setOpen(null)} />
    </>
  );
};
