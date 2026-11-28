import Link from "next/link";
import { PortalShell } from "@/modules/portal";
import type { Appointment } from "../data/appointments-data";
import type { VisitDetail } from "../data/appointment-detail-data";
import { VisitHeader } from "./visit-header";
import { VisitIcon } from "./visit-icon";
import { VisitOverview } from "./visit-overview";
import { VisitPreparation } from "./visit-preparation";
import { VisitStatus } from "./visit-status";
import { VisitManagement } from "./visit-management";

const AppointmentDetailScreen = ({ appointment, details }: { appointment: Appointment; details?: VisitDetail }) => (
  <PortalShell active="appointments" title="My appointments" subtitle="">
    <main id="main-content" className="space-y-6 px-4 pt-7 pb-12 sm:px-6 xl:px-10">
      <Link href="/my-appointments" className="inline-flex items-center gap-1.5 text-label-m text-brand-foreground hover:underline"><VisitIcon name="back" />All appointments</Link>
      <VisitHeader appointment={appointment} details={details} />
      <div className={`grid items-start gap-6 ${details ? "min-[90rem]:grid-cols-[minmax(0,1fr)_360px]" : ""}`}>
        <div className="min-w-0 space-y-6"><VisitOverview appointment={appointment} details={details} />{details && <VisitPreparation />}</div>
        {details && <aside aria-label="Visit status and management" className="min-w-0 space-y-4"><VisitStatus details={details} /><VisitManagement appointment={appointment} details={details} /></aside>}
      </div>
    </main>
  </PortalShell>
);

export { AppointmentDetailScreen };
