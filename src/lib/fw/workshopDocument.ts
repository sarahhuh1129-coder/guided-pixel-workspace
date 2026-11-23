import { jsPDF } from 'jspdf';
import type { Project } from './types';
import { quotationLines } from './workshopDemo';

export function downloadDemoQuotation(project: Project) {
  if (!project.demoQuotation) return;
  const pdf = new jsPDF();
  pdf.setFont('helvetica');
  pdf.setFontSize(11);
  let y = 20;
  for (const line of quotationLines(project)) {
    const lines = pdf.splitTextToSize(line, 170) as string[];
    for (const row of lines) {
      if (y > 275) { pdf.addPage(); y = 20; }
      pdf.text(row, 20, y);
      y += 7;
    }
  }
  pdf.save(`Framewright-demo-${project.demoQuotation.id}.pdf`);
}