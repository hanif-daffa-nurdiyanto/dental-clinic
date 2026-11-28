"use client";

import { useEffect, useRef } from "react";
import { PortalShell } from "@/modules/portal";
import { useBooking } from "../hooks/use-booking";
import { BookingSelect } from "./booking-select";
import { BookingReview } from "./booking-review";
import { BookingConfirmation } from "./booking-confirmation";

const BookingScreen = () => {
  const booking = useBooking();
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
