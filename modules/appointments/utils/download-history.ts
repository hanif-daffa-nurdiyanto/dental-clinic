import { statusLabels, type Appointment } from "../data/appointments-data";

const downloadHistory = (appointments: Appointment[]) => {
  const csvCell = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const rows = [["Service", "Date", "Time", "Dentist", "Status"], ...appointments.map((item) => [item.title, item.date, item.time ?? "", item.dentist ?? "", statusLabels[item.status]])];
  const url = URL.createObjectURL(new Blob(["\ufeff", rows.map((row) => row.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "appointment-history-preview.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export { downloadHistory };
