const fillingVisit = {
  id: "filling-may-2026",
  title: "Composite filling, tooth 26",
  date: "Monday, 4 May 2026",
  time: "2:00 – 3:00 PM",
  dentist: "Dr. Maria Santos",
  description: "A small cavity on the chewing surface of your upper left first molar was cleaned and filled with a tooth-coloured composite. The tooth was numbed with a local anesthetic (no penicillin-based medication was used).",
  details: [
    { label: "Tooth", value: "26 · upper left" },
    { label: "Material", value: "Composite resin, shade A2" },
    { label: "Anesthetic", value: "Lidocaine 2%" },
  ],
  note: "The filling went smoothly and the bite feels even. Tooth 36 is showing early wear, so let’s look at it again at your cleaning in October.",
  aftercare: [
    { title: "Wait until the numbness wears off before eating", description: "Usually 2–3 hours" },
    { title: "Some sensitivity to hot and cold is normal", description: "It should settle within a week" },
    { title: "Brush and floss as usual", description: "" },
  ],
  costs: [
    { label: "Composite filling (1 surface)", amount: "₱1,500" },
    { label: "Local anesthetic", amount: "₱300" },
  ],
  total: "₱1,800",
} as const;

export { fillingVisit };
