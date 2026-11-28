type HealthProfile = {
  doctorCare: string;
  surgery: string;
  surgeryDetails: string;
  medication: string;
  medicationName: string;
  medicationFrequency: string;
  allergies: string;
  allergyNote: string;
  conditions: string;
  conditionNote: string;
  contactName: string;
  contactRelationship: string;
  contactPhone: string;
};

const initialHealthProfile: HealthProfile = {
  doctorCare: "No",
  surgery: "Yes",
  surgeryDetails: "Appendectomy, June 2023. No complications.",
  medication: "Yes",
  medicationName: "Losartan 50 mg",
  medicationFrequency: "Once daily",
  allergies: "Penicillin",
  allergyNote: "Avoid penicillin-based antibiotics",
  conditions: "High blood pressure",
  conditionNote: "Managed with medication",
  contactName: "Jose Reyes",
  contactRelationship: "Spouse",
  contactPhone: "+63 917 555 0199",
};

type EditSection = "general" | "conditions" | "contact" | "all" | "finish";
const editTitles = {
  general: "Edit general health",
  conditions: "Edit medical conditions",
  contact: "Edit emergency contact",
  all: "Update my answers",
  finish: "Finish health check",
} as const;

export { initialHealthProfile, editTitles };
export type { HealthProfile, EditSection };
