const toothStatuses = {
  HEALTHY: { label: "Healthy", dot: "border-2 border-line-strong bg-surface" },
  FILLING: { label: "Filling", dot: "bg-info" },
  WATCH: { label: "Keep an eye on", dot: "border-2 border-warning bg-surface" },
  CAVITY: { label: "Cavity", dot: "bg-danger" },
  CROWN: { label: "Crown", dot: "bg-warning" },
  MISSING: { label: "Missing / removed", dot: "border-2 border-line-strong bg-surface" },
  unrecorded: { label: "Not recorded", dot: "bg-muted" },
} as const;
const upperTeeth = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const lowerTeeth = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
const recordTabs = [{ id: "treatments", label: "Treatments" }, { id: "files", label: "X-rays & files" }, { id: "prescriptions", label: "Prescriptions" }] as const;

export { toothStatuses, upperTeeth, lowerTeeth, recordTabs };
