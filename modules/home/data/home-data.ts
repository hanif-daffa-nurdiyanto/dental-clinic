import type { HomeData } from "../contracts";
const homeDate = (date: string, timezone: string, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) => new Intl.DateTimeFormat("en-GB", { timeZone: timezone, ...options }).format(new Date(date));
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
const healthDescription = (data: HomeData) => data.health ? `${data.health.answered} answered · ${data.health.skipped} skipped · Updated ${homeDate(data.health.updatedAt, data.timezone)}` : "No health details recorded yet";
export { homeDate, initials, healthDescription };
