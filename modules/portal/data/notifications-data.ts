const notifications = [
  { id: "appointment", title: "Appointment confirmed", description: "Cleaning & polish on Wed, 14 October at 10:30 AM.", time: "2 min ago", unread: true, href: "/my-appointments/cleaning-oct-2026" },
  { id: "health", title: "Finish your health check", description: "4 questions left. It takes about a minute.", time: "Today", unread: true, href: "/health-profile" },
  { id: "record", title: "Your dental record was updated", description: "Dr. Santos added a visit summary for your filling.", time: "4 May", unread: false, href: "/dental-record/filling-may-2026" },
  { id: "receipt", title: "Receipt ready", description: "₱1,800 paid for composite filling.", time: "4 May", unread: false, href: "/dental-record/filling-may-2026#visit-summary-cost" },
] as const;

export { notifications };
