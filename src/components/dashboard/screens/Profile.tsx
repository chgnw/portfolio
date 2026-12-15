"use client";

import { PROFILE_FALLBACK } from "@/lib/content/registry";
import { useEditor } from "../EditorContext";
import { Card, PageHeader, TextArea, TextInput } from "../fields";
import { MediaPicker } from "../MediaPicker";

export function Profile() {
  const { doc, update } = useEditor();
  const p = doc.profile;
  const set = (patch: Partial<typeof p>) => update((d) => { Object.assign(d.profile, patch); });

  return (
    <div>
      <PageHeader title="Profile" description="Who you are. Shown in the hero on Home and at the top of About. Empty fields fall back to the grey placeholder text." />
      <div className="space-y-5">
        <Card title="Identity" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Full name" value={p.fullName} placeholder={PROFILE_FALLBACK.fullName} maxLength={150} onChange={(fullName) => set({ fullName })} />
            <TextInput label="Job title" value={p.jobTitle} placeholder={PROFILE_FALLBACK.jobTitle} maxLength={150} onChange={(jobTitle) => set({ jobTitle })} />
          </div>
        </Card>
        <Card title="Bio" className="space-y-4">
          <TextArea label="Short bio" hint="One or two sentences under your name on Home." rows={4} value={p.shortBio} placeholder={PROFILE_FALLBACK.shortBio} onChange={(shortBio) => set({ shortBio })} />
          <TextArea label="About description" hint="The longer introduction at the top of About. Line breaks are kept." rows={7} value={p.aboutDescription} placeholder={PROFILE_FALLBACK.aboutDescription} onChange={(aboutDescription) => set({ aboutDescription })} />
        </Card>
        <Card title="CV" description="Adds a download button to Home. Without a file the button is hidden.">
          <div className="grid gap-4 sm:grid-cols-2">
            <MediaPicker label="CV file (PDF)" accept="pdf" value={p.cvMediaId} onChange={(cvMediaId) => set({ cvMediaId })} hint="No CV — the download button is hidden" />
            <TextInput label="Download file name" value={p.cvFileName} placeholder={PROFILE_FALLBACK.cvFileName} maxLength={200}
              hint={`The name the file is saved under when a visitor downloads it; ${PROFILE_FALLBACK.cvFileName} when empty. Files added by URL keep their own name.`} onChange={(cvFileName) => set({ cvFileName })} />
          </div>
        </Card>
      </div>
    </div>
  );
}
