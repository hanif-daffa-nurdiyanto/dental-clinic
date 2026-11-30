const localParts = (instant: Date, timezone: string) => Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(instant).filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
const clinicDate = (instant: Date, timezone: string) => { const parts = localParts(instant, timezone); return `${parts.year}-${parts.month}-${parts.day}`; };
const addDays = (date: string, count: number) => new Date(Date.parse(`${date}T12:00:00Z`) + count * 86400_000).toISOString().slice(0, 10);
// Check surrounding offsets to reject nonexistent wall times and deterministically
// choose the earlier occurrence of an ambiguous wall time at DST transitions.
const clinicInstant = (date: string, minute: number, timezone: string): Date | null => {
  if (minute === 1440) return clinicInstant(addDays(date, 1), 0, timezone);
  const desired = Date.parse(`${date}T00:00:00Z`) + minute * 60_000;
  const offsets = new Set([-1, 0, 1].map((day) => {
    const sample = new Date(desired + day * 86400_000);
    const parts = localParts(sample, timezone);
    return Date.parse(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:00Z`) - sample.getTime();
  }));
  const candidates = [...offsets].map((offset) => new Date(desired - offset)).filter((instant) => {
    const parts = localParts(instant, timezone);
    return `${parts.year}-${parts.month}-${parts.day}` === date && Number(parts.hour) * 60 + Number(parts.minute) === minute;
  }).sort((a, b) => a.getTime() - b.getTime());
  return candidates[0] ?? null;
};

export { clinicDate, clinicInstant, addDays };
