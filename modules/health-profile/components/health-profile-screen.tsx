"use client";

import { useState } from "react";
import { PortalShell } from "@/modules/portal";
import { Button } from "@/shared/ui";
import { initialHealthProfile, type EditSection } from "../data/health-profile-data";
import { HealthHighlights } from "./health-highlights";
import { HealthAnswers } from "./health-answers";
import { HealthProfileAside } from "./health-profile-aside";
import { HealthEditDialog } from "./health-edit-dialog";
import { HealthIcon } from "./health-icon";

const HealthProfileScreen = () => {
  const [profile, setProfile] = useState(initialHealthProfile);
  const [editing, setEditing] = useState<EditSection | null>(null);
  const [saved, setSaved] = useState(false);

  return (
    <PortalShell active="profile" title="Health profile" subtitle="What your dental team knows about your health.">
      <main id="main-content" className="mx-auto max-w-[1600px] space-y-6 px-4 pt-7 pb-12 sm:px-6 xl:px-10">
        <div className="flex flex-wrap items-end justify-between gap-5"><div><h1 className="font-editorial text-[36px] leading-[42px] tracking-[-0.02em]">Your health profile</h1><p className="mt-1 text-secondary">{saved ? "Preview updated just now" : "Last updated today, 2 October 2026"} · 7 of 11 questions answered</p></div><Button onClick={() => setEditing("all")}><HealthIcon name="edit" />Update my answers</Button></div>
        {saved && <p role="status" className="rounded-control border border-line-brand bg-brand-subtle px-4 py-3 text-brand-foreground">Preview updated. Your clinic profile has not been changed.</p>}
        <HealthHighlights profile={profile} />
        <div className="grid items-start gap-6 min-[90rem]:grid-cols-[minmax(0,1fr)_340px]"><HealthAnswers profile={profile} onEdit={setEditing} /><HealthProfileAside profile={profile} onEdit={setEditing} /></div>
        <p className="text-caption text-tertiary">Design preview. Changes stay on this page until you leave or refresh; no health information is sent to a clinic.</p>
      </main>
      {editing && <HealthEditDialog section={editing} profile={profile} onClose={() => setEditing(null)} onSave={(next) => { setProfile(next); setSaved(true); }} />}
    </PortalShell>
  );
};

export { HealthProfileScreen };
