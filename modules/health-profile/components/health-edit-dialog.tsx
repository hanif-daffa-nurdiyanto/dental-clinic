import { useEffect, useRef, useState } from "react";
import { Button, Input } from "@/shared/ui";
import { editTitles, type EditSection, type HealthProfile } from "../data/health-profile-data";

type HealthEditDialogProps = { section: EditSection; profile: HealthProfile; onClose: () => void; onSave: (profile: HealthProfile) => void };

const HealthEditDialog = ({ section, profile, onClose, onSave }: HealthEditDialogProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(profile);
  const showAll = section === "all" || section === "finish";
  const update = (key: keyof HealthProfile, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog ref={dialog} aria-labelledby="health-edit-title" aria-describedby="health-edit-description" onClose={onClose} className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-xl overflow-y-auto rounded-card border border-line bg-surface p-5 text-foreground shadow-dialog backdrop:bg-inverse/40 sm:p-7">
      <form className="space-y-6" onSubmit={(event) => { event.preventDefault(); onSave(draft); dialog.current?.close(); }}>
        <div><h2 id="health-edit-title" className="text-heading-2">{editTitles[section]}</h2><p id="health-edit-description" className="mt-2 text-body-s text-secondary">{section === "finish" ? "The four remaining questions are not included in this design preview. You can review the available answers below; this will not complete the health check." : "Changes apply to this page only and reset when you leave or refresh. No clinic health profile will be updated."}</p></div>
        {(section === "general" || showAll) && <fieldset className="space-y-4"><legend className="mb-3 text-heading-3">General health</legend>
          {([{ key: "doctorCare", label: "Under a doctor’s care" }, { key: "surgery", label: "Hospitalized or surgery in the past 5 years" }, { key: "medication", label: "Medication or supplements" }] as const).map((item) => <div key={item.key} className="space-y-1.5"><label htmlFor={`health-${item.key}`} className="text-label-m">{item.label}</label><select id={`health-${item.key}`} value={draft[item.key]} onChange={(event) => update(item.key, event.target.value)} className="h-field w-full rounded-control border border-line bg-surface px-3.5 outline-line-brand"><option>No</option><option>Yes</option></select></div>)}
          {draft.surgery === "Yes" && <Input label="Surgery details" value={draft.surgeryDetails} onChange={(event) => update("surgeryDetails", event.target.value)} maxLength={500} />}
          {draft.medication === "Yes" && <div className="grid gap-4 sm:grid-cols-2"><Input label="Medication name and dose" required value={draft.medicationName} onChange={(event) => update("medicationName", event.target.value)} maxLength={200} /><Input label="How often" value={draft.medicationFrequency} onChange={(event) => update("medicationFrequency", event.target.value)} maxLength={200} /></div>}
          <Input label="Allergies" required helperText="Use None reported if you have no known allergies." value={draft.allergies} onChange={(event) => update("allergies", event.target.value)} maxLength={200} />
          <Input label="Allergy note" value={draft.allergyNote} onChange={(event) => update("allergyNote", event.target.value)} maxLength={500} />
        </fieldset>}
        {(section === "conditions" || showAll) && <fieldset className="space-y-4"><legend className="mb-3 text-heading-3">Medical conditions</legend><Input label="Diagnosed conditions" required helperText="Use None reported if you have no diagnosed conditions." value={draft.conditions} onChange={(event) => update("conditions", event.target.value)} maxLength={200} /><Input label="Condition note" value={draft.conditionNote} onChange={(event) => update("conditionNote", event.target.value)} maxLength={500} /></fieldset>}
        {(section === "contact" || showAll) && <fieldset className="space-y-4"><legend className="mb-3 text-heading-3">Emergency contact</legend><Input label="Contact name" required value={draft.contactName} onChange={(event) => update("contactName", event.target.value)} maxLength={100} /><Input label="Relationship" required value={draft.contactRelationship} onChange={(event) => update("contactRelationship", event.target.value)} maxLength={100} /><Input label="Phone number" type="tel" required value={draft.contactPhone} onChange={(event) => update("contactPhone", event.target.value)} maxLength={40} /></fieldset>}
        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5"><Button variant="secondary" onClick={() => dialog.current?.close()}>Cancel</Button><Button type="submit">Save preview</Button></div>
      </form>
    </dialog>
  );
};

export { HealthEditDialog };
