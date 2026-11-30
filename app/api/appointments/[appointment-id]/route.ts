import { getAppointment } from "@/modules/appointments/server/appointment-service";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request, { params }: { params: Promise<{ "appointment-id": string }> }) => {
  try { const record = await getAppointment((await params)["appointment-id"], request.headers); return record ? apiSuccess(record) : Response.json({ error: { code: "APPOINTMENT_NOT_FOUND", message: "Appointment not found." } }, { status: 404, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } }); }
  catch (error) { return apiFailure(error); }
};

export { GET };
