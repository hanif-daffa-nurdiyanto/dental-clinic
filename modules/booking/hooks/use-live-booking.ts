"use client";

import { useQuery } from "@tanstack/react-query";
import type { z } from "zod";
import { fetchApi } from "@/shared/api/fetch-api";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { availabilitySchema, catalogSchema } from "../contracts";
import { formatTime, type BookingService, type BookingSlot } from "../data/booking-data";
import { useBooking, type BookingInitialValues } from "./use-booking";
import type { BookingIconName } from "../components/booking-icon";

const iconNames = new Set(["service-checkup", "service-cleaning", "service-filling", "service-whitening", "service-braces", "service-pain"]);
const useLiveBooking = (catalog: z.infer<typeof catalogSchema>, options?: { initial?: BookingInitialValues; appointmentId: string }) => {
  const scope = useQueryScope();
  const services: BookingService[] = catalog.services.map((row) => {
    const amount = new Intl.NumberFormat("en-PH", { style: "currency", currency: row.currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format((row.priceMinor ?? 0) / 100);
    const price = row.priceType === "FREE" ? "free" : row.priceType === "QUOTE" ? "To be confirmed" : `${row.priceType === "FROM" ? "from " : ""}${amount}`;
    return { id: row.id, name: row.name, duration: row.durationMinutes, price, description: `${row.durationMinutes} min · ${price}`, icon: (iconNames.has(row.iconKey ?? "") ? row.iconKey : "service-checkup") as BookingIconName };
  });
  const base = useBooking({ serviceId: catalog.services.find((row) => row.slug === "cleaning")?.id ?? services[0].id, date: catalog.today, time: null, dentist: "", emailReminder: catalog.reminders.email, smsReminder: catalog.reminders.sms, ...options?.initial }, services);
  const eligible = catalog.dentists.filter((row) => row.serviceIds.includes(base.service.id));
  const dentistId = eligible.some((row) => row.id === base.dentist) ? base.dentist : "";
  const query = useQuery({ queryKey: scope ? queryKeys.availability(scope, catalog.clinicId, { date: base.date, serviceId: base.service.id, dentistId: dentistId || null, ...(options && { appointmentId: options.appointmentId }) }) : ["anonymous", "availability"], queryFn: async ({ signal }) => { const result = await fetchApi(`${options ? `/api/appointments/${encodeURIComponent(options.appointmentId)}/reschedule/availability` : "/api/booking/availability"}?${new URLSearchParams({ date: base.date, ...(!options && { serviceId: base.service.id }), ...(dentistId && { dentistId }) })}`, { schema: availabilitySchema, signal }); if (!signal.aborted) base.setTime((current) => result.slots.some((slot) => slot.time === current) ? current : null); return result; }, enabled: Boolean(scope), staleTime: 15_000 });
  const slots: BookingSlot[] = (query.data?.slots ?? []).map((slot) => ({ label: formatTime(slot.time), value: slot.time, period: Number(slot.time.slice(0, 2)) < 12 ? "morning" : "afternoon", available: true, startsAt: slot.startsAt }));
  const time = !query.isFetching && !query.isError && slots.some((slot) => slot.value === base.time) ? base.time : null;
  return { ...base, dentistAsset: eligible.find((row) => row.id === dentistId)?.asset ?? null, service: services.find((row) => row.id === base.service.id)!, services, dentist: eligible.find((row) => row.id === dentistId)?.name ?? "Any available dentist", dentistValue: dentistId, dentistOptions: [{ id: "", name: "Any available dentist" }, ...eligible.map((row) => ({ id: row.id, name: row.name }))], selectService: (id: string) => { base.selectService(id); base.selectDentist(""); }, time, slots, availabilityLoading: query.isFetching || query.isPending, availabilityError: query.isError ? "Could not load available times. Try another date or refresh." : "", live: true, minDate: catalog.today, maxDate: catalog.maxDate };
};

export { useLiveBooking };
