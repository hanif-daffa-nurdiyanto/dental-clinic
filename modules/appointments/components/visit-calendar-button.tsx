"use client";

import { Button } from "@/shared/ui";
import { downloadCalendar } from "@/shared/lib/download-calendar";
import type { Appointment } from "../data/appointments-data";
import type { VisitDetail } from "../data/appointment-detail-data";
import { VisitIcon } from "./visit-icon";

const VisitCalendarButton = ({ appointment, details }: { appointment: Appointment; details: VisitDetail }) => (
  <Button variant="secondary" onClick={() => downloadCalendar({ date: appointment.date, time: details.startTime, duration: details.duration, service: appointment.title })}><VisitIcon name="calendar" />Add to calendar</Button>
);

export { VisitCalendarButton };
