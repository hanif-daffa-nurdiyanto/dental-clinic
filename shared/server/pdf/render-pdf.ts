import "server-only";
import PDFDocument from "pdfkit";
import { readFileSync } from "node:fs";
import { join } from "node:path";

type PdfSection = { title: string; paragraphs?: string[]; rows?: [string, string][]; grid?: string[][] };
type PatientPdf = { title: string; clinic: string; patient: string; patientNumber: string; issuedAt: string; synthetic: boolean; sections: PdfSection[] };
class PdfCapacityError extends Error { constructor() { super("This record is too large for an immediate PDF. Please contact your clinic for an export."); } }
const clean = (text: string) => text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[\u2010-\u2015]/g, "-");
const renderPatientPdf = (input: PatientPdf): Promise<Buffer> => new Promise((resolve, reject) => {
  const doc = new PDFDocument({ size: "A4", font: join(process.cwd(), "shared/server/pdf/fonts/noto-sans-regular.ttf"), margins: { top: 86, bottom: 58, left: 44, right: 44 }, bufferPages: true, autoFirstPage: false, info: { Title: input.title, Author: input.clinic, Subject: input.synthetic ? "Synthetic demonstration document" : "Private patient document", Creator: "Patient portal PDF service" } });
  const chunks: Buffer[] = []; let pageCount = 0;
  doc.on("data", (chunk: Buffer) => chunks.push(chunk)); doc.on("error", reject); doc.on("end", () => resolve(Buffer.concat(chunks)));
  try {
    doc.registerFont("regular", readFileSync(join(process.cwd(), "shared/server/pdf/fonts/noto-sans-regular.ttf")));
    doc.registerFont("bold", readFileSync(join(process.cwd(), "shared/server/pdf/fonts/noto-sans-bold.ttf")));
    const width = 507;
    const header = () => {
      doc.save(); doc.font("bold").fontSize(10).fillColor("#103f3b").text(clean(input.clinic), 44, 23, { width, lineBreak: false });
      doc.font("regular").fontSize(8).fillColor("#52615f").text(input.synthetic ? "SYNTHETIC DEMO - NOT A REAL PATIENT DOCUMENT" : "PRIVATE PATIENT COPY", 44, 43, { width, lineBreak: false });
      doc.moveTo(44, 65).lineTo(551, 65).strokeColor("#dce5e3").stroke(); doc.restore(); doc.font("regular").fontSize(10).fillColor("#172220"); doc.x = 44; doc.y = 86;
    };
    doc.on("pageAdded", () => { pageCount++; if (pageCount > 200) throw new PdfCapacityError(); }); doc.addPage();
    const room = (height: number) => { if (doc.y + height > doc.page.height - 58) doc.addPage(); };
    const paragraph = (text: string, bold = false) => { doc.font(bold ? "bold" : "regular").fontSize(10).fillColor("#172220"); doc.text(clean(text), 44, doc.y, { width, lineGap: 3, paragraphGap: 5 }); doc.y += 6; };
    const row = (label: string, value: string) => {
      doc.font("regular").fontSize(9);
      const height = Math.max(doc.heightOfString(clean(label), { width: 320 }), doc.heightOfString(clean(value), { width: 167 })) + 14;
      if (height > 400) { paragraph(`${label}: ${value}`); return; }
      room(height); const top = doc.y;
      doc.fillColor("#52615f").text(clean(label), 44, top + 5, { width: 320, lineGap: 2 });
      doc.fillColor("#172220").text(clean(value), 384, top + 5, { width: 167, align: "right", lineGap: 2 });
      doc.moveTo(44, top + height - 3).lineTo(551, top + height - 3).strokeColor("#edf0ef").stroke(); doc.y = top + height;
    };
    doc.font("bold").fontSize(24).fillColor("#103f3b").text(clean(input.title), 44, doc.y, { width }); doc.y += 12;
    paragraph(input.patient, true); paragraph(`Patient ${input.patientNumber} | Generated ${input.issuedAt}`);
    if (input.synthetic) paragraph("Synthetic demonstration only. Treatment, prescriptions, payments and signatures in this document are examples.");
    for (const section of input.sections) {
      room(70); doc.y += 10; doc.font("bold").fontSize(13).fillColor("#103f3b").text(clean(section.title), 44, doc.y, { width }); doc.y += 9;
      for (const text of section.paragraphs ?? []) paragraph(text);
      for (const [label, value] of section.rows ?? []) row(label, value);
      for (const cells of section.grid ?? []) { room(32); const top = doc.y; const cellWidth = width / cells.length; cells.forEach((cell, index) => { doc.font("regular").fontSize(9).fillColor("#172220").text(clean(cell), 44 + index * cellWidth, top, { width: cellWidth - 8 }); }); doc.y = top + 30; }
    }
    const range = doc.bufferedPageRange();
    for (let index = 0; index < range.count; index++) {
      doc.switchToPage(index); doc.page.margins.bottom = 0; header();
      doc.font("regular").fontSize(8).fillColor("#52615f").text(`Private copy | ${index + 1} / ${range.count}`, 44, doc.page.height - 32, { width, lineBreak: false, align: "right" });
    }
    doc.end();
  } catch (error) { doc.destroy(); reject(error); }
});

export { renderPatientPdf, PdfCapacityError };
export type { PatientPdf, PdfSection };
