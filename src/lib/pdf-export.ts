import { jsPDF } from "jspdf";
import type { LearningUnit, Subject } from "./types";

export function exportUnitToPdf(unit: LearningUnit, subject?: Subject): void {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("Snacklearn", margin, y);
  y += 10;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120);
  doc.text(
    `Lerneinheit · ${unit.duration} Minuten${subject ? ` · ${subject.name}` : ""}`,
    margin,
    y
  );
  y += 12;

  doc.setTextColor(0);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  const titleLines = doc.splitTextToSize(unit.title, maxWidth) as string[];
  doc.text(titleLines, margin, y);
  y += titleLines.length * 8 + 4;

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80);
  const descLines = doc.splitTextToSize(unit.description, maxWidth) as string[];
  doc.text(descLines, margin, y);
  y += descLines.length * 6 + 8;

  doc.setDrawColor(200);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;

  doc.setTextColor(0);
  doc.setFontSize(12);
  const contentLines = doc.splitTextToSize(unit.content, maxWidth) as string[];
  for (const line of contentLines) {
    if (y > doc.internal.pageSize.getHeight() - margin) {
      doc.addPage();
      y = margin;
    }
    doc.text(line, margin, y);
    y += 7;
  }

  y += 6;
  if (y > doc.internal.pageSize.getHeight() - margin - 20) {
    doc.addPage();
    y = margin;
  }
  doc.setFontSize(9);
  doc.setTextColor(150);
  doc.text(
    `Erstellt am ${new Date(unit.createdAt).toLocaleDateString("de-DE")} · snacklearn`,
    margin,
    y
  );

  const filename = `${unit.title.replace(/[^a-z0-9äöüß]/gi, "-").toLowerCase()}.pdf`;
  doc.save(filename);
}
