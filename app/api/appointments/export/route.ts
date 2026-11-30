import { exportAppointments, HistoryExportError } from "@/modules/appointments/server/appointment-service";
import { apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request) => {
  try { return new Response(await exportAppointments(Object.fromEntries(new URL(request.url).searchParams), request.headers), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="appointment-history.csv"', "Cache-Control": "private, no-store", Vary: "Cookie", "X-Content-Type-Options": "nosniff" } }); }
  catch (error) { return error instanceof HistoryExportError ? Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } }) : apiFailure(error); }
};

export { GET };
