import type { ServiceId } from "@/modules/booking";

type VisitDetail = {
  serviceId: ServiceId;
  duration: number;
  startTime: string;
  timeRange: string;
  relativeDate: string;
  dentistTitle: string;
  dentistDescription: string;
  dentistInitials: string;
  location: string;
  address: string;
  cost: string;
  reference: string;
  bookedOn: string;
  cancelDeadline: string;
  timeline: { title: string; description: string; done: boolean }[];
};

// Reference-screen fixtures. These do not represent a live clinic reservation.
const visitDetails: Partial<Record<string, VisitDetail>> = {
  "cleaning-oct-2026": {
    serviceId: "cleaning",
    duration: 45,
    startTime: "10:30",
    timeRange: "10:30 – 11:15 AM",
    relativeDate: "In 12 days",
    dentistTitle: "Dr. Maria Santos, DMD",
    dentistDescription: "General dentistry · 11 years with the clinic",
    dentistInitials: "MS",
    location: "ToothTrackr Dental Clinic, Room 2",
    address: "2F Arcadia Building, Katipunan Ave, Quezon City",
    cost: "From ₱1,200",
    reference: "TT-A7K2-1014",
    bookedOn: "Booked on 2 October 2026",
    cancelDeadline: "Free to cancel until Tue, 13 Oct at 10:30 AM.",
    timeline: [
      { title: "Booked", description: "2 Oct, 9:41 AM", done: true },
      { title: "Confirmed by the clinic", description: "2 Oct, 9:42 AM", done: true },
      { title: "Reminder email", description: "13 Oct", done: false },
      { title: "Your visit", description: "14 Oct, 10:30 AM", done: false },
    ],
  },
};

const preparationItems = [
  { title: "Health check is up to date", description: "Updated 2 October 2026", done: true },
  { title: "Clinic agreement signed", description: "", done: true },
  { title: "Brush and floss before your visit", description: "It helps your dentist see clearly", done: false },
  { title: "Bring a valid ID and your HMO card", description: "Only if you’re using insurance", done: false },
] as const;

export { visitDetails, preparationItems };
export type { VisitDetail };
