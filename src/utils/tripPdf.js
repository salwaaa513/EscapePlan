import { jsPDF } from 'jspdf';

// PDF ditulis sebagai teks (bukan tangkapan layar) supaya tidak terpotong dan ukuran huruf tetap.
const TEAL = '#0F5C5C';
const SAGE = '#E3EFEA';
const PEACH = '#FDEEE4';
const INK = '#0F172A';
const MUTED = '#475569';
const LINE = '#E2E8F0';

const LEFT = 16;
const RIGHT = 194;
const BOTTOM = 280;

export function buildTripPdf({ title, subtitle, packageLabel, groupSize, days, transport, distance, costs, total, perPerson, totalLabel, perPersonLabel, note }) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = 16;

  const text = (value, x, { size = 10, color = INK, bold = false, align = 'left' } = {}) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(size);
    pdf.setTextColor(color);
    pdf.text(value, x, y, { align });
  };
  const box = (color, height) => {
    pdf.setFillColor(color);
    pdf.roundedRect(LEFT, y, RIGHT - LEFT, height, 2.5, 2.5, 'F');
  };
  const rule = () => {
    pdf.setDrawColor(LINE);
    pdf.line(LEFT, y, RIGHT, y);
  };
  const ensure = (height) => {
    if (y + height <= BOTTOM) return false;
    pdf.addPage();
    y = 18;
    return true;
  };
  const tableHead = () => {
    text('No', LEFT, { size: 9, color: MUTED });
    text('Destinasi', LEFT + 12, { size: 9, color: MUTED });
    text('Tiket', RIGHT, { size: 9, color: MUTED, align: 'right' });
    y += 2.5;
    rule();
    y += 6;
  };

  box(TEAL, 22);
  y += 9;
  text(title, LEFT + 6, { size: 15, color: '#FFFFFF', bold: true });
  text(packageLabel, RIGHT - 6, { color: '#FFFFFF', align: 'right' });
  y += 7;
  text(subtitle, LEFT + 6, { color: '#FFFFFF' });
  text(`${groupSize} orang`, RIGHT - 6, { color: '#FFFFFF', align: 'right' });
  y += 15;
  tableHead();

  days.forEach(({ label, items }) => {
    if (label) {
      if (ensure(20)) tableHead();
      text(label, LEFT, { color: TEAL, bold: true });
      y += 6;
    }
    items.forEach((item, index) => {
      pdf.setFontSize(10);
      const name = pdf.splitTextToSize(item.name, 135);
      const height = name.length * 4.5 + 8;
      if (ensure(height)) tableHead();
      text(String(index + 1), LEFT);
      text(item.price, RIGHT, { color: TEAL, bold: true, align: 'right' });
      name.forEach((line) => {
        text(line, LEFT + 12);
        y += 4.5;
      });
      text(item.detail, LEFT + 12, { size: 8.5, color: MUTED });
      y += 3;
      rule();
      y += 5.5;
    });
  });

  // Ringkasan biaya dijaga tetap satu blok
  ensure(14 + costs.length * 6 + 34);
  if (transport) {
    box(SAGE, 9);
    y += 6;
    text(transport, LEFT + 5, { color: TEAL });
    text(distance, RIGHT - 5, { color: TEAL, bold: true, align: 'right' });
    y += 11;
  }
  costs.forEach(([label, value]) => {
    text(label, LEFT, { color: MUTED });
    text(value, RIGHT, { align: 'right' });
    y += 6;
  });
  if (costs.length) {
    y -= 2;
    rule();
    y += 6;
  }
  text(totalLabel, LEFT, { size: 11, bold: true });
  text(total, RIGHT, { size: 11, bold: true, align: 'right' });
  y += 5;
  box(PEACH, 15);
  y += 9.5;
  text(perPersonLabel, LEFT + 5);
  text(perPerson, RIGHT - 5, { size: 15, color: TEAL, bold: true, align: 'right' });
  y += 12;
  text(note, LEFT, { size: 8, color: MUTED });

  return pdf;
}
