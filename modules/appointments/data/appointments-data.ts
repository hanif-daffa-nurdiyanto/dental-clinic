type AppointmentStatus = "upcoming" | "completed" | "cancelled" | "no-show" | "overdue";
type Appointment = {
  id: string;
  title: string;
  date: string;
  time: string | null;
  dentist: string | null;
  status: AppointmentStatus;
};

const appointments: Appointment[] = [
  { id: "cleaning-oct-2026", title: "Cleaning & polish", date: "2026-10-14", time: "10:30 AM", dentist: "Dr. Maria Santos", status: "upcoming" },
  { id: "filling-may-2026", title: "Filling, tooth 26", date: "2026-05-04", time: "2:00 PM", dentist: "Dr. Maria Santos", status: "completed" },
  { id: "checkup-apr-2026", title: "Check-up and X‑rays", date: "2026-04-13", time: "9:30 AM", dentist: "Dr. Maria Santos", status: "completed" },
  { id: "whitening-feb-2026", title: "Whitening", date: "2026-02-20", time: "4:00 PM", dentist: "Dr. Paolo Lim", status: "cancelled" },
  { id: "cleaning-oct-2025", title: "Cleaning & polish", date: "2025-10-18", time: "11:00 AM", dentist: "Dr. Paolo Lim", status: "completed" },
  // Below the SVG viewport: title/date are known from cached frame metadata.
  // Time and dentist were not provided, so leave them unset.
  { id: "checkup-jun-2025", title: "Check-up & consultation", date: "2025-06-07", time: null, dentist: null, status: "completed" },
];

const filters = [
  { id: "all", label: "All" },
  { id: "upcoming", label: "Upcoming" },
  { id: "completed", label: "Past" },
  { id: "cancelled", label: "Cancelled" },
] as const;

type AppointmentFilter = (typeof filters)[number]["id"];

const appointmentDate = (value: string, options: Intl.DateTimeFormatOptions) => (
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`))
);

const statusLabels = { upcoming: "Confirmed", completed: "Completed", cancelled: "Cancelled", "no-show": "No-show", overdue: "Confirmed · elapsed" } as const;
const statusTones = { upcoming: "brand", completed: "success", cancelled: "neutral", "no-show": "neutral", overdue: "neutral" } as const;

export { appointments, filters, appointmentDate, statusLabels, statusTones };
export type { Appointment, AppointmentStatus, AppointmentFilter };
