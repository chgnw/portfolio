"use client";

import { useState } from "react";
import { FiAward } from "react-icons/fi";
import { Icon } from "@/components/icons/Icon";
import { CertificateModal } from "./CertificateModal";
import { SectionHeading } from "./SectionHeading";
import type { SectionProps } from "./types";

export const Skills = ({ view }: SectionProps) => {
  const t = view.texts.skills;
  const [selectedCertificate, setSelectedCertificate] = useState<string | null>(null);

  return (
    <>
      <div className="mx-auto max-w-5xl">
        <SectionHeading title={t.heading} tagline={t.tagline} />
        {view.skills.length === 0 && <p className="text-center italic text-muted">{t.empty}</p>}

        <ul className="flex flex-wrap justify-center gap-3 md:gap-4">
          {view.skills.map((skill) => (
            <li
              key={skill.id}
              className="glass-effect group flex w-[8.25rem] flex-col items-center rounded-2xl px-3 py-5 text-center
                         transition duration-200 hover:-translate-y-1 hover:border-primary/40 md:w-40"
            >
              <Icon icon={skill.icon} label={skill.name} className="mb-3 text-[2.75rem] md:text-5xl" />
              <p className="text-sm font-semibold md:text-base">{skill.name}</p>

              {skill.certificateUrl && (
                <button
                  onClick={() => setSelectedCertificate(skill.certificateUrl)}
                  className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
                >
                  <FiAward /> {t.certificateCta}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      <CertificateModal
        isOpen={selectedCertificate !== null}
        onClose={() => setSelectedCertificate(null)}
        imageSrc={selectedCertificate}
      />
    </>
  );
};
