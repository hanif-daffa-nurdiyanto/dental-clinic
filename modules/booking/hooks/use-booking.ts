"use client";

import { useState } from "react";
import { services, type BookingStage, type ServiceId } from "../data/booking-data";

type BookingInitialValues = {
  serviceId?: ServiceId;
  date?: string;
  time?: string | null;
  dentist?: string;
};

const useBooking = (initial: BookingInitialValues = {}) => {
  const [stage, setStage] = useState<BookingStage>("select");
  const [serviceId, setServiceId] = useState<ServiceId>(initial.serviceId ?? "cleaning");
  const [date, setDate] = useState(initial.date ?? "2026-10-14");
  const [time, setTime] = useState<string | null>(initial.time === undefined ? "10:30" : initial.time);
  const [dentist, setDentist] = useState(initial.dentist ?? "Any available dentist");
  const [notes, setNotes] = useState("");
  const [emailReminder, setEmailReminder] = useState(true);
  const [smsReminder, setSmsReminder] = useState(true);
  const service = services.find((item) => item.id === serviceId) ?? services[1];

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

  return { stage, setStage, service, selectService, date, selectDate, time, setTime, dentist, selectDentist, notes, setNotes, emailReminder, setEmailReminder, smsReminder, setSmsReminder };
};

type BookingState = ReturnType<typeof useBooking>;

export { useBooking };
export type { BookingState, BookingInitialValues };
