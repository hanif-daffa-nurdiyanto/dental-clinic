type AccountDraft = { firstName: string; lastName: string; dateOfBirth: string; mobile: string; email: string };
type YesNo = "Yes" | "No" | null;
type HealthDraft = { care: YesNo; surgery: YesNo; surgeryDetails: string; medication: YesNo; medicationDetails: string; allergies: string[]; conditions: string[]; smoking: YesNo; alcohol: string; pregnancy: YesNo; lastVisit: string; bleeding: YesNo; nervous: YesNo };
type AgreementDraft = { agreement: boolean; examination: boolean; reminders: boolean; signature: string };

const initialAccount: AccountDraft = { firstName: "Andrea", lastName: "Reyes", dateOfBirth: "1994-03-14", mobile: "+63 917 555 0142", email: "andrea.reyes@gmail.com" };
const initialAgreement: AgreementDraft = { agreement: false, examination: false, reminders: false, signature: "Andrea M. Reyes" };
const initialHealth: HealthDraft = { care: "No", surgery: "Yes", surgeryDetails: "Appendectomy, June 2023. No complications.", medication: "Yes", medicationDetails: "Losartan 50 mg, once daily", allergies: ["Penicillin"], conditions: ["High blood pressure"], smoking: "No", alcohol: "Occasionally", pregnancy: null, lastVisit: "", bleeding: null, nervous: null };
const agreementSummary = [
  { title: "Give 24 hours’ notice", description: "Cancel or reschedule at least a day ahead so another patient can take the slot.", icon: "clock" },
  { title: "You consent to exams", description: "Check-ups, X-rays and cleaning. Anything further is explained and agreed first.", icon: "reference" },
  { title: "Your records stay private", description: "Only your dental team can see them. You can request a copy any time.", icon: "shield" },
  { title: "Payment at each visit", description: "You get a written estimate before any treatment begins.", icon: "cost" },
] as const;
const agreementText = [
  { title: "1. Appointments and cancellations", body: "Appointments are reserved for you. If you cannot attend, please cancel or reschedule at least 24 hours before your visit through this portal or by calling the clinic. Repeated missed appointments without notice may require a deposit for future bookings." },
  { title: "2. Consent to examination and treatment", body: "You consent to a dental examination, diagnostic X-rays where clinically needed, and routine cleaning. Your dentist will explain any further treatment, its risks, alternatives and cost, and will ask for your consent before starting." },
  { title: "3. Privacy and your dental record", body: "We keep your personal and health information confidential in line with the Data Privacy Act of 2012. Your record is shared only with the clinicians treating you. You may view it here or request a copy at any time." },
] as const;
const allergyOptions = ["Penicillin", "Latex", "Local anesthetic", "Aspirin / NSAIDs", "Other", "No known allergies"];
const conditionOptions = ["High blood pressure", "Diabetes", "Heart condition", "Asthma", "Bleeding disorder", "Hepatitis", "Epilepsy", "Thyroid problem", "Kidney disease", "None of these"];
const healthGroups = [{ id: "general-health", title: "General health", total: 4 }, { id: "medical-conditions", title: "Medical conditions", total: 1 }, { id: "lifestyle", title: "Lifestyle", total: 3 }, { id: "teeth-gums", title: "Your teeth and gums", total: 3 }] as const;
const getHealthCounts = (health: HealthDraft) => [
  [health.care !== null, health.surgery !== null, health.medication !== null, health.allergies.length > 0].filter(Boolean).length,
  Number(health.conditions.length > 0),
  [health.smoking !== null, health.alcohol !== "", health.pregnancy !== null].filter(Boolean).length,
  [health.lastVisit !== "", health.bleeding !== null, health.nervous !== null].filter(Boolean).length,
];

export { initialAccount, initialAgreement, initialHealth, agreementSummary, agreementText, allergyOptions, conditionOptions, healthGroups, getHealthCounts };
export type { AccountDraft, HealthDraft, AgreementDraft, YesNo };
