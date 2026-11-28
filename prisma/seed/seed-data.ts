import { healthAnswersSchema } from "../../modules/onboarding/contracts";
import { demoTemplateClinicId } from "../../shared/config/demo";

const seedId = (key: string) => `seed-core-${key}`;
const seedClinicId = demoTemplateClinicId;
const seedPeople = [
  { key: "andrea", firstName: "Andrea", lastName: "Reyes", email: "andrea.demo@example.invalid", mobile: "+63 917 555 0142", status: "COMPLETED" },
  { key: "alex", firstName: "Alex", lastName: "Demo", email: "alex.demo@example.invalid", mobile: "+63 900 000 0001", status: "ACCOUNT_CREATED" },
  { key: "jamie", firstName: "Jamie", lastName: "Demo", email: "jamie.demo@example.invalid", mobile: "+63 900 000 0002", status: "COMPLETED" },
] as const;
const seedDentists = [{ slug: "maria-santos", name: "Dr. Maria Santos" }, { slug: "paolo-lim", name: "Dr. Paolo Lim" }] as const;
const seedServices = [
  { slug: "checkup", name: "Check-up & consultation", durationMinutes: 30, priceType: "FIXED", priceMinor: 80000, iconKey: "service-checkup" },
  { slug: "cleaning", name: "Cleaning & polish", durationMinutes: 45, priceType: "FROM", priceMinor: 120000, iconKey: "service-cleaning" },
  { slug: "filling", name: "Tooth filling", durationMinutes: 60, priceType: "FROM", priceMinor: 150000, iconKey: "service-filling" },
  { slug: "whitening", name: "Whitening", durationMinutes: 60, priceType: "FIXED", priceMinor: 650000, iconKey: "service-whitening" },
  { slug: "braces", name: "Braces consultation", durationMinutes: 30, priceType: "FREE", priceMinor: 0, iconKey: "service-braces" },
  { slug: "pain", name: "Something hurts", durationMinutes: 30, priceType: "QUOTE", priceMinor: null, iconKey: "service-pain" },
] as const;
const seedAgreement = [
  { title: "1. Appointments and cancellations", body: "Appointments are reserved for you. If you cannot attend, please cancel or reschedule at least 24 hours before your visit through this portal or by calling the clinic. Repeated missed appointments without notice may require a deposit for future bookings." },
  { title: "2. Consent to examination and treatment", body: "You consent to a dental examination, diagnostic X-rays where clinically needed, and routine cleaning. Your dentist will explain any further treatment, its risks, alternatives and cost, and will ask for your consent before starting." },
  { title: "3. Privacy and your dental record", body: "We keep your personal and health information confidential in line with the Data Privacy Act of 2012. Your record is shared only with the clinicians treating you. You may view it here or request a copy at any time." },
];
const partialHealth = healthAnswersSchema.parse({ underDoctorCare: false, hadSurgery: true, surgeryDetails: "Appendectomy, June 2023. No complications. (Synthetic demo data)", takesMedication: true, medicationDetails: "Losartan 50 mg, once daily (Synthetic demo data)", allergies: ["PENICILLIN"], conditions: ["HIGH_BLOOD_PRESSURE"], smokesOrVapes: false, alcoholFrequency: "OCCASIONALLY", skippedQuestions: ["PREGNANCY", "LAST_VISIT", "BLEEDING_GUMS", "DENTAL_ANXIETY"] });
const completeHealth = healthAnswersSchema.parse({ underDoctorCare: false, hadSurgery: false, takesMedication: false, allergies: ["NONE"], conditions: ["NONE"], smokesOrVapes: false, alcoholFrequency: "NEVER", pregnantOrNursing: false, lastDentalVisit: "WITHIN_6_MONTHS", bleedingGums: false, dentalAnxiety: false });
const seedBookings = [
  { key: "upcoming-cleaning", service: "cleaning", dentist: "maria-santos", offset: 12, hour: 10, minute: 30, status: "CONFIRMED", anyAvailableDentist: true },
  { key: "upcoming-checkup", service: "checkup", dentist: "paolo-lim", offset: 3, hour: 9, minute: 0, status: "CONFIRMED", anyAvailableDentist: false },
  { key: "past-filling", service: "filling", dentist: "maria-santos", offset: -150, hour: 14, minute: 0, status: "COMPLETED", anyAvailableDentist: false },
  { key: "past-cleaning", service: "cleaning", dentist: "paolo-lim", offset: -45, hour: 11, minute: 0, status: "COMPLETED", anyAvailableDentist: false },
  { key: "cancelled-whitening", service: "whitening", dentist: "paolo-lim", offset: -90, hour: 16, minute: 0, status: "CANCELLED", anyAvailableDentist: false },
  { key: "missed-checkup", service: "checkup", dentist: "maria-santos", offset: -15, hour: 9, minute: 30, status: "NO_SHOW", anyAvailableDentist: false },
] as const;

export { seedId, seedClinicId, seedPeople, seedDentists, seedServices, seedAgreement, seedBookings, partialHealth, completeHealth };
