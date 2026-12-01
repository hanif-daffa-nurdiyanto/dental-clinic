"use client";

import type { DemoAsset } from "@/modules/demo-assets/contracts";
import { useState } from "react";
import { services, dentists, timeSlots, referenceDate, type BookingStage, type ServiceId, type BookingService, type BookingSlot } from "../data/booking-data";
import type { BookingReceipt } from "../create-contracts";

type BookingInitialValues = {
  serviceId?: ServiceId;
  date?: string;
  time?: string | null;
  dentist?: string;
  emailReminder?: boolean;
  smsReminder?: boolean;
};

const useBooking = (initial: BookingInitialValues = {}, catalog?: BookingService[]) => {
  const [stage, setStage] = useState<BookingStage>("select");
  const [serviceId, setServiceId] = useState<ServiceId>(initial.serviceId ?? "cleaning");
  const [date, setDate] = useState(initial.date ?? "2026-10-14");
  const [time, setTime] = useState<string | null>(initial.time === undefined ? "10:30" : initial.time);
  const [dentist, setDentist] = useState(initial.dentist ?? "Any available dentist");
  const [notes, setNotes] = useState("");
  const [emailReminder, setEmailReminder] = useState(initial.emailReminder ?? true);
  const [smsReminder, setSmsReminder] = useState(initial.smsReminder ?? true);
  const availableServices: readonly BookingService[] = catalog ?? services;
  const service = availableServices.find((item) => item.id === serviceId) ?? availableServices[0];

  const dentistOptions: { id: string; name: string }[] = dentists.map((name) => ({ id: name, name }));
  const selectService = (id: ServiceId) => {
    setServiceId(id);
    setTime(null);
  };
  const selectDate = (value: string) => {
    setDate(value);
    setTime(null);
  };
  const selectDentist = (value: string) => {
    setDentist(value);
    setTime(null);
  };

  return { dentistAsset: null as DemoAsset | null, stage, setStage, service, services: availableServices, selectService, date, selectDate, time, setTime, dentist, dentistValue: dentist, dentistOptions, selectDentist, notes, setNotes, emailReminder, setEmailReminder, smsReminder, setSmsReminder, slots: timeSlots as readonly BookingSlot[], availabilityLoading: false as boolean, availabilityError: "", minDate: referenceDate, maxDate: undefined as string | undefined, live: false as boolean, clinicName: "ToothTrackr Dental Clinic", timezone: "Asia/Manila", cancellationNoticeMinutes: 1440, confirmBooking: undefined as (() => void) | undefined, confirmPending: false as boolean, confirmError: "", confirmUncertain: false as boolean, receipt: undefined as BookingReceipt | undefined };
};

type BookingState = ReturnType<typeof useBooking>;

export { useBooking };
export type { BookingState, BookingInitialValues };
