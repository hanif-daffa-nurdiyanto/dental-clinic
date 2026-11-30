"use client";

import { useEffect, useRef } from "react";
import { PortalShell } from "@/modules/portal";
import { PortalContentSkeleton } from "@/modules/portal/components/portal-content-skeleton";
import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "@/shared/api/fetch-api";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { catalogSchema } from "../contracts";
import type { z } from "zod";
import { useCreateBooking } from "../hooks/use-create-booking";
import { useLiveBooking } from "../hooks/use-live-booking";
import { BookingSelect } from "./booking-select";
import { BookingReview } from "./booking-review";
import { BookingConfirmation } from "./booking-confirmation";

const BookingScreen = () => {
  const scope = useQueryScope();
  const catalog = useQuery({ queryKey: scope ? [...queryKeys.session(scope), "booking-catalog"] : ["anonymous", "booking-catalog"], queryFn: ({ signal }) => fetchApi("/api/booking/catalog", { schema: catalogSchema, signal }), enabled: Boolean(scope), staleTime: 300_000 });
  if (!catalog.data || catalog.data.services.length === 0) return <PortalShell active="booking" title="Book an appointment">{!catalog.isError && !catalog.data ? <PortalContentSkeleton variant="booking" /> : <p role={catalog.isError ? "alert" : "status"} className="p-6">{catalog.isError ? "Could not load the clinic catalog. Refresh to try again." : "No services are currently available."}</p>}</PortalShell>;
  return <LiveBookingScreen key={JSON.stringify(catalog.data.services)} catalog={catalog.data} />;
};
const LiveBookingScreen = ({ catalog }: { catalog: z.infer<typeof catalogSchema> }) => {
  const base = useLiveBooking(catalog);
  const creation = useCreateBooking();
  const confirmBooking = () => {
    void creation.submit(() => {
      const slot = base.slots.find((row) => row.value === base.time);
      const service = catalog.services.find((row) => row.id === base.service.id)!;
      if (!slot?.startsAt) throw new Error("Choose an available time before confirming.");
      return { serviceId: service.id, dentistId: base.dentistValue || null, startsAt: slot.startsAt, quote: { durationMinutes: service.durationMinutes, priceType: service.priceType, priceMinor: service.priceMinor, currency: service.currency }, notes: base.notes, emailReminder: base.emailReminder, smsReminder: base.smsReminder };
    }).then(() => base.setStage("confirmed")).catch(() => { /* Mutation error is displayed on Review. */ });
  };
  const booking = { ...base, clinicName: catalog.clinicName, timezone: catalog.timezone, cancellationNoticeMinutes: catalog.cancellationNoticeMinutes, confirmBooking, confirmPending: creation.pending, confirmError: creation.error, confirmUncertain: creation.uncertain, receipt: creation.receipt };
  const main = useRef<HTMLElement>(null);
  const subtitles = { select: "Three quick choices: what you need, the day, and the time.", review: "Last step: check the details and confirm.", confirmed: "" };

  useEffect(() => {
    window.scrollTo({ top: 0 });
    main.current?.focus({ preventScroll: true });
  }, [booking.stage]);

  return (
    <PortalShell active="booking" title="Book an appointment" subtitle={subtitles[booking.stage]}>
      <main id="main-content" ref={main} tabIndex={-1} className="outline-none">
        {booking.stage === "select" && <BookingSelect booking={booking} />}
        {booking.stage === "review" && <BookingReview booking={booking} />}
        {booking.stage === "confirmed" && <BookingConfirmation booking={booking} />}
      </main>
    </PortalShell>
  );
};

export { BookingScreen };
