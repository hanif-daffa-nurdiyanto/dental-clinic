type ToothStatus = "healthy" | "filling" | "watch" | "cavity" | "crown" | "missing";
type Tooth = { number: number; status: ToothStatus; quadrant: string };

const toothStatuses = {
  healthy: { label: "Healthy", count: 25, dot: "border-2 border-line-strong bg-surface" },
  filling: { label: "Filling", count: 3, dot: "bg-info" },
  watch: { label: "Keep an eye on", count: 2, dot: "border-2 border-warning bg-surface" },
  cavity: { label: "Cavity", count: 0, dot: "bg-danger" },
  crown: { label: "Crown", count: 0, dot: "bg-[#c9a227]" },
  missing: { label: "Missing / removed", count: 2, dot: "border-2 border-line-strong bg-surface" },
} as const;

const upperTeeth = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const lowerTeeth = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
const teeth: Tooth[] = [...upperTeeth, ...lowerTeeth].map((number) => ({
  number,
  status: [18, 28].includes(number) ? "missing" : [16, 26, 46].includes(number) ? "filling" : [36, 37].includes(number) ? "watch" : "healthy",
  quadrant: `${number < 30 ? "Upper" : "Lower"} ${[1, 4].includes(Math.floor(number / 10)) ? "right" : "left"}`,
}));

const tooth36History = [
  { date: "13 Apr 2026", description: "Wear first noted at check-up" },
  { date: "18 Oct 2025", description: "Healthy at cleaning" },
] as const;

type Treatment = { summaryHref?: string; id: string; date: string; title: string; description: string; tooth: string; dentist: string; cost: string };
const treatments: Treatment[] = [
  { id: "filling-26", summaryHref: "/dental-record/filling-may-2026", date: "4 May 2026", title: "Composite filling", description: "Tooth-coloured filling, upper left", tooth: "26", dentist: "Dr. Maria Santos", cost: "₱1,800" },
  { id: "checkup-xrays", date: "13 Apr 2026", title: "Check-up and X-rays", description: "2 bitewing X-rays taken", tooth: "All", dentist: "Dr. Maria Santos", cost: "₱1,400" },
];

// Counts are visible in the reference; unprovided entries/files are not invented.
const recordTabs = [
  { id: "treatments", label: "Treatments", count: 5 },
  { id: "files", label: "X-rays & files", count: 4 },
  { id: "prescriptions", label: "Prescriptions", count: 1 },
] as const;
type RecordTab = (typeof recordTabs)[number]["id"];

export { teeth, upperTeeth, lowerTeeth, toothStatuses, tooth36History, treatments, recordTabs };
export type { Tooth, ToothStatus, Treatment, RecordTab };
