import type { BookingIconName } from "../components/booking-icon";

type BookingService = { id: string; name: string; duration: number; price: string; description: string; icon: BookingIconName };
type BookingSlot = { label: string; value: string; period: "morning" | "afternoon"; available: boolean; startsAt?: string };
const services = [
  { id: "checkup", name: "Check-up & consultation", duration: 30, price: "₱800", description: "30 min · ₱800", icon: "service-checkup" },
  { id: "cleaning", name: "Cleaning & polish", duration: 45, price: "from ₱1,200", description: "45 min · from ₱1,200", icon: "service-cleaning" },
  { id: "filling", name: "Tooth filling", duration: 60, price: "from ₱1,500", description: "60 min · from ₱1,500", icon: "service-filling" },
  { id: "whitening", name: "Whitening", duration: 60, price: "₱6,500", description: "60 min · ₱6,500", icon: "service-whitening" },
  { id: "braces", name: "Braces consultation", duration: 30, price: "free", description: "30 min · free", icon: "service-braces" },
  { id: "pain", name: "Something hurts", duration: 30, price: "To be confirmed", description: "We’ll find the first slot", icon: "service-pain" },
] as const;

const timeSlots = [
  { label: "9:00 AM", value: "09:00", period: "morning", available: true },
  { label: "9:30 AM", value: "09:30", period: "morning", available: false },
  { label: "10:00 AM", value: "10:00", period: "morning", available: true },
  { label: "10:30 AM", value: "10:30", period: "morning", available: true },
  { label: "11:00 AM", value: "11:00", period: "morning", available: true },
  { label: "11:30 AM", value: "11:30", period: "morning", available: true },
  { label: "1:00 PM", value: "13:00", period: "afternoon", available: true },
  { label: "1:30 PM", value: "13:30", period: "afternoon", available: true },
  { label: "2:00 PM", value: "14:00", period: "afternoon", available: false },
  { label: "3:00 PM", value: "15:00", period: "afternoon", available: true },
  { label: "3:30 PM", value: "15:30", period: "afternoon", available: false },
  { label: "4:30 PM", value: "16:30", period: "afternoon", available: true },
] as const;

// All availability and the reference date are UI-kit fixtures, not live clinic data.
const referenceDate = "2026-10-02";
const dentists = ["Any available dentist", "Dr. Maria Santos"] as const;
type ServiceId = string;
type BookingStage = "select" | "review" | "confirmed";

const parseDate = (value: string) => new Date(`${value}T12:00:00Z`);
const dateKey = (date: Date) => date.toISOString().slice(0, 10);
const formatDate = (value: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(parseDate(value));
const shortDate = (value: string) => `${formatDate(value, { weekday: "short" })}, ${formatDate(value, { day: "numeric", month: "long" })}`;
const formatTime = (value: string) => {
  const [hour, minute] = value.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
};
const timeRange = (time: string | null, duration: number) => {
  if (!time) return "Choose a time";
  const [hour, minute] = time.split(":").map(Number);
  const endMinutes = hour * 60 + minute + duration;
  const end = formatTime(`${Math.floor(endMinutes / 60)}:${endMinutes % 60}`);
  const start = formatTime(time);
  return start.slice(-2) === end.slice(-2) ? `${start.slice(0, -3)} – ${end}` : `${start} – ${end}`;
};
const isAvailableDate = (value: string) => value >= referenceDate && parseDate(value).getUTCDay() !== 0 && !["2026-10-09", "2026-10-21"].includes(value);

export { services, timeSlots, referenceDate, dentists, parseDate, dateKey, formatDate, shortDate, formatTime, timeRange, isAvailableDate };
export type { ServiceId, BookingStage, BookingService, BookingSlot };
