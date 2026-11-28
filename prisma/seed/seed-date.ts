// The seed clinic is fixed to Asia/Manila (UTC+8, no daylight saving time).
const seedClinicMoment = (anchor: Date, dayOffset: number, hour = 9, minute = 0, workingDay = true) => {
  const parts = new Intl.DateTimeFormat("en", { timeZone: "Asia/Manila", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(anchor);
  const part = (type: string) => Number(parts.find((entry) => entry.type === type)?.value);
  const localDay = new Date(Date.UTC(part("year"), part("month") - 1, part("day") + dayOffset));
  if (workingDay && localDay.getUTCDay() === 0) localDay.setUTCDate(localDay.getUTCDate() + 1);
  return new Date(Date.UTC(localDay.getUTCFullYear(), localDay.getUTCMonth(), localDay.getUTCDate(), hour - 8, minute));
};

export { seedClinicMoment };
