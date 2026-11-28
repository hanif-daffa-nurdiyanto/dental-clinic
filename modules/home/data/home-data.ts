import type { PortalIconName } from "@/shared/ui/portal-icon";

const quickActions = [
  { title: "Book an appointment", description: "Pick a service, day and time", icon: "book-appointment", action: "booking" },
  { title: "See my dental record", description: "Chart, treatments and X‑rays", icon: "dental-record", action: "record" },
  { title: "Update health details", description: "Last updated today", icon: "health-profile", action: "profile" },
] as const satisfies readonly { title: string; description: string; icon: PortalIconName; action: string }[];

const smileStats = [
  { value: "25", unit: "of 30", label: "Healthy teeth", tone: "success" },
  { value: "2", unit: "teeth", label: "To keep an eye on", tone: "warning" },
  { value: "3", unit: "", label: "Fillings in place", tone: "info" },
  { value: "6", unit: "months", label: "Since last cleaning", tone: "neutral" },
] as const;

const treatmentSteps = [
  { title: "Check-up and X‑rays", description: "13 Apr 2026 · Dr. Santos", state: "done" },
  { title: "Filling, tooth 26", description: "4 May 2026 · Dr. Santos", state: "done" },
  { title: "Cleaning & polish", description: "Booked for 14 Oct, 10:30 AM", state: "booked" },
  { title: "Re-check tooth 36", description: "To be scheduled after cleaning", state: "upcoming" },
] as const;

const reminders = [
  { title: "Health check completed", description: "Updated today", done: true },
  { title: "Clinic agreement signed", description: "2 October 2026", done: true },
  { title: "Bring a valid ID and HMO card", description: "If you’re using insurance", done: false },
] as const;

const recentVisits = [
  { title: "Filling, tooth 26", date: "4 May" },
  { title: "Check-up and X‑rays", date: "13 Apr" },
  { title: "Cleaning & polish", date: "18 Oct 2025" },
] as const;

export { quickActions, smileStats, treatmentSteps, reminders, recentVisits };
