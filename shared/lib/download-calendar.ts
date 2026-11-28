const downloadCalendar = ({ date, time, duration, service }: { date: string; time: string; duration: number; service: string }) => {
  const start = new Date(`${date}T${time}:00+08:00`);
  const end = new Date(start.getTime() + duration * 60000);
  const stamp = (value: Date) => value.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const escapeText = (value: string) => value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, "\\$&");
  const calendar = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ToothTrackr//Booking Preview//EN", "BEGIN:VEVENT", `UID:preview-${date}-${time.replace(":", "")}@toothtrackr.local`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${escapeText(`[Preview] ${service}`)}`, "DESCRIPTION:Booking preview only. No appointment has been submitted to the clinic.", `LOCATION:${escapeText("2F Arcadia Building, Katipunan Ave, Quezon City")}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  const url = URL.createObjectURL(new Blob([calendar], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "toothtrackr-preview.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export { downloadCalendar };
