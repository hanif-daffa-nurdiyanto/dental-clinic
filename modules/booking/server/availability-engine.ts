import { clinicInstant } from "./clinic-time";

type Interval = { startsAt: Date; endsAt: Date };
type AvailabilityInput = {
  date: string; timezone: string; now: Date; duration: number; before: number; after: number;
  dentists: { id: string }[];
  rules: { dentistId: string; startMinute: number; endMinute: number; slotIntervalMinutes: number }[];
  exceptions: (Interval & { dentistId: string | null; type: "BLOCKED" | "AVAILABLE" })[];
  appointments: { dentistId: string; blockedStartsAt: Date; blockedEndsAt: Date }[];
};
const overlaps = (start: number, end: number, interval: Interval) => start < interval.endsAt.getTime() && end > interval.startsAt.getTime();
const calculateAvailability = (input: AvailabilityInput) => {
  const slots = new Map<string, { time: string; startsAt: string; endsAt: string; dentistIds: string[] }>();
  const dayStart = clinicInstant(input.date, 0, input.timezone);
  const dayEnd = clinicInstant(input.date, 1440, input.timezone);
  if (!dayStart || !dayEnd) return [];
  for (const dentist of input.dentists) {
    const windows: (Interval & { step: number })[] = input.rules.filter((rule) => rule.dentistId === dentist.id).flatMap((rule) => {
      const startsAt = clinicInstant(input.date, rule.startMinute, input.timezone);
      const endsAt = clinicInstant(input.date, rule.endMinute, input.timezone);
      return startsAt && endsAt ? [{ startsAt, endsAt, step: rule.slotIntervalMinutes }] : [];
    });
    for (const exception of input.exceptions.filter((row) => row.type === "AVAILABLE" && row.dentistId === dentist.id)) windows.push({ startsAt: new Date(Math.max(dayStart.getTime(), exception.startsAt.getTime())), endsAt: new Date(Math.min(dayEnd.getTime(), exception.endsAt.getTime())), step: 30 });
    const coverage: Interval[] = [];
    for (const window of [...windows].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())) {
      const last = coverage[coverage.length - 1];
      if (last && window.startsAt <= last.endsAt) last.endsAt = new Date(Math.max(last.endsAt.getTime(), window.endsAt.getTime()));
      else coverage.push({ startsAt: window.startsAt, endsAt: window.endsAt });
    }
    const blocked = input.exceptions.filter((row) => row.type === "BLOCKED" && (!row.dentistId || row.dentistId === dentist.id));
    const bookings = input.appointments.filter((row) => row.dentistId === dentist.id).map((row) => ({ startsAt: row.blockedStartsAt, endsAt: row.blockedEndsAt }));
    for (const window of windows) for (let start = window.startsAt.getTime(); start < window.endsAt.getTime(); start += window.step * 60_000) {
      const end = start + input.duration * 60_000;
      const blockedStart = start - input.before * 60_000;
      const blockedEnd = end + input.after * 60_000;
      if (start <= input.now.getTime() || !coverage.some((interval) => blockedStart >= interval.startsAt.getTime() && blockedEnd <= interval.endsAt.getTime()) || [...blocked, ...bookings].some((interval) => overlaps(blockedStart, blockedEnd, interval))) continue;
      const instant = new Date(start);
      const time = new Intl.DateTimeFormat("en-GB", { timeZone: input.timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(instant);
      const found = slots.get(time);
      const existing = found && found.startsAt <= instant.toISOString() ? found : undefined;
      // A wall-clock label is offered once; choose its earliest valid UTC occurrence.
      if (existing && existing.startsAt !== instant.toISOString()) continue;
      const slot = existing ?? { time, startsAt: instant.toISOString(), endsAt: new Date(end).toISOString(), dentistIds: [] };
      if (!slot.dentistIds.includes(dentist.id)) slot.dentistIds.push(dentist.id);
      slots.set(time, slot);
    }
  }
  return [...slots.values()].map((slot) => ({ ...slot, dentistIds: slot.dentistIds.sort() })).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
};

export { calculateAvailability };
export type { AvailabilityInput };
