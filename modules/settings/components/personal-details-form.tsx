import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button, Input } from "@/shared/ui";
import { initialPersonalDetails, type PersonalDetails } from "../data/settings-data";
import { SettingsIcon } from "./settings-icon";

const PersonalDetailsForm = ({ onSave }: { onSave: (details: PersonalDetails) => void }) => {
  const [details, setDetails] = useState(initialPersonalDetails);
  const [savedDetails, setSavedDetails] = useState(initialPersonalDetails);
  const [photo, setPhoto] = useState<File | null>(null);
  const [savedPhoto, setSavedPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [saved, setSaved] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const currentPhotoUrl = useRef("");
  const photoRequest = useRef(0);
  const dirty = JSON.stringify(details) !== JSON.stringify(savedDetails) || photo !== savedPhoto;
  const update = (key: keyof PersonalDetails, value: string) => setDetails((current) => ({ ...current, [key]: value }));

  useEffect(() => () => {
    photoRequest.current += 1;
    if (currentPhotoUrl.current) URL.revokeObjectURL(currentPhotoUrl.current);
  }, []);

  return (
    <section id="personal-details" aria-labelledby="personal-details-title" className="scroll-mt-42 lg:scroll-mt-25 rounded-card border border-line bg-surface p-5 sm:p-7">
      <h1 id="personal-details-title" className="font-editorial text-[28px] leading-8.5 tracking-[-0.01em]">Personal details</h1>
      <form onSubmit={(event) => { event.preventDefault(); setSavedDetails(details); setSavedPhoto(photo); onSave(details); setSaved(true); }}>
        <div className="mt-5 flex flex-wrap items-center gap-4"><div className="flex size-22 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#d9eeee] font-editorial text-[28px] text-brand-foreground">{photoUrl ? <Image src={photoUrl} width={88} height={88} alt="Profile photo preview" unoptimized className="size-full object-cover" /> : `${savedDetails.firstName.charAt(0)}${savedDetails.lastName.charAt(0)}`}</div><div className="min-w-0 flex-1"><h2 className="wrap-break-word text-heading-3">{savedDetails.firstName} {savedDetails.lastName}</h2><p className="mt-1 text-body-s text-secondary">Patient ID TT-20418 · Patient since June 2025</p></div><Button size="sm" variant="secondary" onClick={() => fileInput.current?.click()}>Change photo</Button><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose profile photo" className="hidden" onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) { setPhotoError("Choose a JPG, PNG, or WebP image up to 5 MB."); return; }
          const request = ++photoRequest.current;
          const url = URL.createObjectURL(file);
          const preview = document.createElement("img");
          preview.src = url;
          try {
            await preview.decode();
            if (request !== photoRequest.current) { URL.revokeObjectURL(url); return; }
            if (currentPhotoUrl.current) URL.revokeObjectURL(currentPhotoUrl.current);
            currentPhotoUrl.current = url;
            setPhotoUrl(url);
            setPhotoError("");
            setPhoto(file);
          } catch {
            URL.revokeObjectURL(url);
            if (request === photoRequest.current) setPhotoError("This image could not be displayed. Please choose another image.");
          }
        }} /></div>
        {photoError && <p role="alert" className="mt-3 text-body-s text-danger-foreground">{photoError}</p>}
        <div className="mt-5 grid gap-x-4 gap-y-4 sm:grid-cols-2">
          <Input label="First name" name="given-name" autoComplete="given-name" required maxLength={100} value={details.firstName} onChange={(event) => update("firstName", event.target.value)} />
          <Input label="Last name" name="family-name" autoComplete="family-name" required maxLength={100} value={details.lastName} onChange={(event) => update("lastName", event.target.value)} />
          <Input label="Date of birth" type="date" name="bday" autoComplete="bday" required value={details.dateOfBirth} onChange={(event) => update("dateOfBirth", event.target.value)} />
          <div className="flex flex-col gap-1.5"><label htmlFor="account-sex" className="text-label-m">Sex</label><div className="relative"><select id="account-sex" value={details.sex} onChange={(event) => update("sex", event.target.value)} className="h-field w-full appearance-none rounded-control border border-line bg-surface pr-10 pl-3.5 outline-line-brand"><option>Female</option><option>Male</option><option>Prefer not to say</option></select><span className="pointer-events-none absolute top-3.5 right-3.5"><SettingsIcon name="chevron" /></span></div></div>
          <div className="relative"><Input label="Email address" type="email" name="email" autoComplete="email" required maxLength={254} className="pl-10.5" value={details.email} onChange={(event) => update("email", event.target.value)} /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><SettingsIcon name="email" /></span></div>
          <div className="relative"><Input label="Mobile number" type="tel" name="tel" autoComplete="tel" required maxLength={40} className="pl-10.5" value={details.mobile} onChange={(event) => update("mobile", event.target.value)} /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><SettingsIcon name="phone" /></span></div>
          <div className="relative sm:col-span-2"><Input label="Home address" name="street-address" autoComplete="street-address" required maxLength={500} className="pl-10.5" value={details.address} onChange={(event) => update("address", event.target.value)} /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><SettingsIcon name="address" /></span></div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3"><p role="status" className="text-body-s text-tertiary">{dirty ? "Unsaved changes" : saved ? "Preview saved on this page" : "All changes saved"}</p><Button type="submit" disabled={!dirty}>Save changes</Button></div>
        {saved && <p className="mt-3 text-body-s text-secondary">Preview only. Your clinic account has not been changed.</p>}
      </form>
    </section>
  );
};

export { PersonalDetailsForm };
