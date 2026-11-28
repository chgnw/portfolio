"use client";

import { Overlay } from "./Overlay";

/** Shows a skill's certificate image in a centred viewer. */
export const CertificateModal = ({ skill, imageSrc, closeLabel, onClose }: {
  skill: string | null;
  imageSrc: string | null;
  closeLabel: string;
  onClose: () => void;
}) => (
  <Overlay
    open={!!(skill && imageSrc)}
    onClose={onClose}
    label={`${skill ?? ""} certificate`}
    closeLabel={closeLabel}
    variant="center"
    toolbar={<p className="truncate text-[17px] font-semibold">{skill}</p>}
  >
    <div className="rounded-2xl bg-sand p-3 sm:p-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- certificates are any size and may live on another host */}
      {imageSrc && <img src={imageSrc} alt={`${skill} certificate`} className="mx-auto max-h-[72vh] w-auto rounded-md object-contain" />}
    </div>
  </Overlay>
);
