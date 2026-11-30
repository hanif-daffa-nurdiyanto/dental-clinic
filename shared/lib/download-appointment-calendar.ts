const downloadAppointmentCalendar = ({ id, reference, startsAt, endsAt, serviceName, clinicName }: { id: string; reference: string; startsAt: string; endsAt: string; serviceName: string; clinicName: string }) => {
  const stamp = (value: string) => new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const escape = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[,;]/g, "\\$&");
  const calendar = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ToothTrackr//Patient Portal//EN", "BEGIN:VEVENT", `UID:${escape(id)}@toothtrackr.local`, `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${stamp(startsAt)}`, `DTEND:${stamp(endsAt)}`, `SUMMARY:${escape(serviceName)}`, `DESCRIPTION:${escape(`Booking reference: ${reference}`)}`, `LOCATION:${escape(clinicName)}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  const url = URL.createObjectURL(new Blob([calendar], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a"); link.href = url; link.download = "toothtrackr-appointment.ics"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export { downloadAppointmentCalendar };
