import { useState } from "react";
import { Button, Input } from "@/shared/ui";
import { initialPersonalDetails, type PersonalDetails } from "../data/settings-data";
import { ProfilePhoto } from "./profile-photo";
import { SettingsIcon } from "./settings-icon";

const PersonalDetailsForm = ({ onSave }: { onSave: (details: PersonalDetails) => void }) => {
  const [details, setDetails] = useState(initialPersonalDetails);
  const [savedDetails, setSavedDetails] = useState(initialPersonalDetails);
  const [saved, setSaved] = useState(false);
  const dirty = JSON.stringify(details) !== JSON.stringify(savedDetails);
  const update = (key: keyof PersonalDetails, value: string) => setDetails((current) => ({ ...current, [key]: value }));


  return (
    <section id="personal-details" aria-labelledby="personal-details-title" className="scroll-mt-42 lg:scroll-mt-25 rounded-card border border-line bg-surface p-5 sm:p-7">
      <h1 id="personal-details-title" className="font-editorial text-[28px] leading-8.5 tracking-[-0.01em]">Personal details</h1>
      <form onSubmit={(event) => { event.preventDefault(); setSavedDetails(details); onSave(details); setSaved(true); }}>
        <ProfilePhoto />
        <div className="mt-5 grid gap-x-4 gap-y-4 sm:grid-cols-2">
          <Input label="First name" name="given-name" autoComplete="given-name" required maxLength={100} value={details.firstName} onChange={(event) => update("firstName", event.target.value)} />
          <Input label="Last name" name="family-name" autoComplete="family-name" required maxLength={100} value={details.lastName} onChange={(event) => update("lastName", event.target.value)} />
          <Input label="Date of birth" type="date" name="bday" autoComplete="bday" required value={details.dateOfBirth} onChange={(event) => update("dateOfBirth", event.target.value)} />
          <div className="flex flex-col gap-1.5"><label htmlFor="account-sex" className="text-label-m">Sex</label><div className="relative"><select id="account-sex" value={details.sex} onChange={(event) => update("sex", event.target.value)} className="h-field w-full appearance-none rounded-control border border-line bg-surface pr-10 pl-3.5 outline-line-brand"><option>Female</option><option>Male</option><option>Prefer not to say</option></select><span className="pointer-events-none absolute top-3.5 right-3.5"><SettingsIcon name="chevron" /></span></div></div>
          <div className="relative"><Input label="Email address" type="email" name="email" autoComplete="email" required maxLength={254} className="pl-10.5" value={details.email} onChange={(event) => update("email", event.target.value)} /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><SettingsIcon name="email" /></span></div>
          <div className="relative"><Input label="Mobile number" type="tel" name="tel" autoComplete="tel" required maxLength={40} className="pl-10.5" value={details.mobile} onChange={(event) => update("mobile", event.target.value)} /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><SettingsIcon name="phone" /></span></div>
          <div className="relative sm:col-span-2"><Input label="Home address" name="street-address" autoComplete="street-address" required maxLength={500} className="pl-10.5" value={details.address} onChange={(event) => update("address", event.target.value)} /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><SettingsIcon name="address" /></span></div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3"><p role="status" className="text-body-s text-tertiary">{dirty ? "Unsaved changes" : saved ? "Preview saved on this page" : "Personal details preview"}</p><Button type="submit" disabled={!dirty}>Save changes</Button></div>
        {saved && <p className="mt-3 text-body-s text-secondary">Preview only. Personal detail fields are not saved to your clinic account yet. Your photo is saved separately.</p>}
      </form>
    </section>
  );
};

export { PersonalDetailsForm };
