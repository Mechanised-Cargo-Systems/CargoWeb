import type { jsPDF } from "jspdf";
import { company, baseURL } from "@/content/site";

/**
 * Branded client-side PDF generation, styled after commercial freight
 * quotations: red masthead with truck line-art, a reference/validity block,
 * ruled itemised tables with a totals band, a faint watermark, and a
 * signature/stamp area. jsPDF is lazy-imported on the first download click,
 * so it adds nothing to any page's initial bundle, and documents are built
 * entirely in the browser — nothing the user typed leaves their machine.
 */

export interface PdfTable {
  head: string[];
  rows: string[][];
  /** Column widths in mm; the first column absorbs the remainder. */
  widths?: number[];
  /** Red totals band drawn under the table. */
  total?: [label: string, value: string];
}

export interface PdfSection {
  /** Small red eyebrow heading with a rule, e.g. "SHIPMENT DETAILS". */
  heading?: string;
  /** Key/value rows rendered as a two-column list. */
  rows?: [string, string][];
  /** Bullet items; `sub` renders as muted detail under the bullet. */
  items?: { text: string; sub?: string }[];
  /** Ruled, zebra-striped table. */
  table?: PdfTable;
  /** A single large standout value. */
  big?: string;
  /** Italic note under the section. */
  note?: string;
}

export interface PdfDocumentInput {
  /** Document title under the masthead, e.g. "Freight Estimate". */
  title: string;
  /** Saved file name, without extension. */
  filename: string;
  /** Reference prefix, e.g. "EST" → MCS-EST-20261113-4821. */
  referencePrefix: string;
  /** Days the document is presented as valid for (omit to hide the row). */
  validityDays?: number;
  /** Large faint diagonal watermark word, e.g. "INDICATIVE". */
  watermark?: string;
  sections: PdfSection[];
  /** Footer disclaimer line. */
  disclaimer: string;
  /** Draw the "Prepared for / Authorized stamp" signature area at the end. */
  signoff?: boolean;
}

// Brand palette (print is always "light mode").
const RED: [number, number, number] = [200, 35, 26];
const RED_DARK: [number, number, number] = [168, 27, 20];
const INK: [number, number, number] = [18, 17, 16];
const MUTE: [number, number, number] = [103, 98, 94];
const HAIR: [number, number, number] = [217, 214, 211];
const WASH: [number, number, number] = [251, 235, 234];

const PAGE_W = 210;
const MARGIN = 18;
const CONTENT_W = PAGE_W - MARGIN * 2;
const MASTHEAD_H = 34;
const FOOTER_H = 26;

/** Container-truck line art drawn with primitives (cab on the right = driving forward). */
function drawTruck(doc: jsPDF, x: number, y: number, scale: number, color: [number, number, number], lineWidth = 0.5) {
  doc.setDrawColor(...color);
  doc.setLineWidth(lineWidth * scale);
  const s = (n: number) => n * scale;
  // trailer
  doc.roundedRect(x, y, s(52), s(24), s(2), s(2), "S");
  // corrugation
  for (const cx of [8, 16, 24, 32, 40]) {
    doc.line(x + s(cx), y, x + s(cx), y + s(24));
  }
  // cab: vertical back, roof, windscreen slope, bonnet
  doc.lines(
    [
      [0, -s(15)],
      [s(10.5), 0],
      [s(6.5), s(8.5)],
      [0, s(6.5)],
    ],
    x + s(56),
    y + s(24),
    [1, 1],
    "S",
    false,
  );
  // chassis link
  doc.line(x + s(52), y + s(24), x + s(56), y + s(24));
  // wheels
  for (const cx of [10, 20, 62]) {
    doc.circle(x + s(cx), y + s(26.5), s(3.4), "S");
  }
}

function drawWatermark(doc: jsPDF, pageH: number, word: string) {
  // Giant faint truck + diagonal word behind the content.
  drawTruck(doc, 40, pageH / 2 - 10, 1.9, [243, 241, 239], 0.8);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(64);
  doc.setTextColor(246, 243, 242);
  doc.text(word, PAGE_W / 2, pageH / 2 + 40, { angle: 30, align: "center" });
}

function buildReference(prefix: string): string {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `MCS-${prefix}-${ymd}-${rand}`;
}

export async function downloadPdf(input: PdfDocumentInput): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageH = doc.internal.pageSize.getHeight();
  const reference = buildReference(input.referencePrefix);
  let y = 0;

  const newPage = () => {
    doc.addPage();
    if (input.watermark) drawWatermark(doc, pageH, input.watermark);
    y = MARGIN + 4;
  };
  const ensureRoom = (needed: number) => {
    if (y + needed > pageH - FOOTER_H) newPage();
  };

  if (input.watermark) drawWatermark(doc, pageH, input.watermark);

  // ── Masthead: red band, company identity left, truck art right ──────────
  doc.setFillColor(...RED);
  doc.rect(0, 0, PAGE_W, MASTHEAD_H, "F");
  doc.setFillColor(...RED_DARK);
  doc.rect(0, MASTHEAD_H - 2.5, PAGE_W, 2.5, "F");
  drawTruck(doc, PAGE_W - 72, 8, 0.72, [255, 255, 255], 0.55);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(company.name, MARGIN, 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("Seamless Cargo, Global Reach.", MARGIN, 20.5);
  doc.setFontSize(7.5);
  doc.text(`${company.location}  ·  ${company.email}  ·  ${baseURL.replace(/^https?:\/\//, "")}`, MARGIN, 27);

  // ── Title + document meta box ───────────────────────────────────────────
  y = MASTHEAD_H + 14;
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text(input.title, MARGIN, y);

  const metaRows: [string, string][] = [
    ["Reference", reference],
    ["Date", new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })],
    ...(input.validityDays ? ([["Valid until", new Date(Date.now() + input.validityDays * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })]] as [string, string][]) : []),
  ];
  const metaW = 64;
  const metaX = PAGE_W - MARGIN - metaW;
  const metaH = metaRows.length * 5.5 + 5;
  doc.setFillColor(...WASH);
  doc.setDrawColor(...RED);
  doc.setLineWidth(0.3);
  doc.roundedRect(metaX, y - 7, metaW, metaH, 1.5, 1.5, "FD");
  let metaY = y - 2;
  doc.setFontSize(8);
  for (const [key, value] of metaRows) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...MUTE);
    doc.text(key, metaX + 4, metaY);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...RED_DARK);
    doc.text(value, metaX + metaW - 4, metaY, { align: "right" });
    metaY += 5.5;
  }
  y += Math.max(12, metaH - 2);

  // ── Sections ────────────────────────────────────────────────────────────
  for (const section of input.sections) {
    if (section.heading) {
      ensureRoom(12);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...RED);
      doc.text(section.heading.toUpperCase(), MARGIN, y);
      const headingW = doc.getTextWidth(section.heading.toUpperCase());
      doc.setDrawColor(...HAIR);
      doc.setLineWidth(0.3);
      doc.line(MARGIN + headingW + 4, y - 1.2, PAGE_W - MARGIN, y - 1.2);
      y += 7;
    }

    if (section.big) {
      ensureRoom(14);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(26);
      doc.setTextColor(...INK);
      doc.text(section.big, MARGIN, y + 3);
      y += 14;
    }

    if (section.rows) {
      doc.setFontSize(10);
      for (const [key, value] of section.rows) {
        const valueLines = doc.splitTextToSize(value, CONTENT_W - 52) as string[];
        ensureRoom(valueLines.length * 5 + 2.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...MUTE);
        doc.text(key, MARGIN, y);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...INK);
        doc.text(valueLines, MARGIN + 52, y);
        y += valueLines.length * 5 + 2.5;
      }
      y += 2;
    }

    if (section.table) {
      const { head, rows, total } = section.table;
      const widths = section.table.widths ?? [];
      const fixed = widths.reduce((acc, w) => acc + w, 0);
      const colW = head.map((_, i) => (i === 0 ? CONTENT_W - fixed : widths[i - 1] ?? 30));
      const colX = colW.map((_, i) => MARGIN + colW.slice(0, i).reduce((acc, w) => acc + w, 0));
      const rowH = 7.5;

      const drawHead = () => {
        doc.setFillColor(...INK);
        doc.rect(MARGIN, y - 5, CONTENT_W, rowH, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        head.forEach((label, i) => {
          doc.text(label.toUpperCase(), i === 0 ? colX[i] + 2.5 : colX[i] + colW[i] - 2.5, y, {
            align: i === 0 ? "left" : "right",
          });
        });
        y += rowH;
      };

      ensureRoom(rowH * 2);
      drawHead();
      doc.setFontSize(9.5);
      rows.forEach((row, rowIndex) => {
        if (y + rowH > pageH - FOOTER_H) {
          newPage();
          drawHead();
        }
        if (rowIndex % 2 === 1) {
          doc.setFillColor(246, 245, 244);
          doc.rect(MARGIN, y - 5, CONTENT_W, rowH, "F");
        }
        row.forEach((cell, i) => {
          doc.setFont("helvetica", i === 0 ? "normal" : "bold");
          doc.setTextColor(...(i === 0 ? INK : INK));
          doc.text(cell, i === 0 ? colX[i] + 2.5 : colX[i] + colW[i] - 2.5, y, {
            align: i === 0 ? "left" : "right",
          });
        });
        doc.setDrawColor(...HAIR);
        doc.setLineWidth(0.2);
        doc.line(MARGIN, y + 2.5, PAGE_W - MARGIN, y + 2.5);
        y += rowH;
      });

      if (total) {
        ensureRoom(rowH + 2);
        doc.setFillColor(...RED);
        doc.rect(MARGIN, y - 5, CONTENT_W, rowH + 1, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        doc.text(total[0].toUpperCase(), MARGIN + 2.5, y + 0.5);
        doc.text(total[1], PAGE_W - MARGIN - 2.5, y + 0.5, { align: "right" });
        y += rowH + 3;
      }
      y += 3;
    }

    if (section.items) {
      for (const item of section.items) {
        const textLines = doc.splitTextToSize(item.text, CONTENT_W - 8) as string[];
        const subLines = item.sub ? (doc.splitTextToSize(item.sub, CONTENT_W - 8) as string[]) : [];
        ensureRoom(textLines.length * 5 + subLines.length * 4 + 3);
        doc.setFillColor(...RED);
        doc.circle(MARGIN + 1.2, y - 1.3, 1.2, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(...INK);
        doc.text(textLines, MARGIN + 6, y);
        y += textLines.length * 5;
        if (subLines.length > 0) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(...MUTE);
          doc.text(subLines, MARGIN + 6, y);
          y += subLines.length * 4;
        }
        y += 3;
      }
    }

    if (section.note) {
      const noteLines = doc.splitTextToSize(section.note, CONTENT_W) as string[];
      ensureRoom(noteLines.length * 4 + 4);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8.5);
      doc.setTextColor(...MUTE);
      doc.text(noteLines, MARGIN, y);
      y += noteLines.length * 4 + 4;
    }

    y += 4;
  }

  // ── Signature / stamp area ──────────────────────────────────────────────
  if (input.signoff) {
    ensureRoom(34);
    y += 4;
    const boxW = (CONTENT_W - 8) / 2;
    doc.setDrawColor(...HAIR);
    doc.setLineWidth(0.3);
    for (const [index, label] of (["Prepared for / client signature", "Authorized stamp & signature"] as const).entries()) {
      const x = MARGIN + index * (boxW + 8);
      doc.roundedRect(x, y, boxW, 24, 1.5, 1.5, "S");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...MUTE);
      doc.text(label.toUpperCase(), x + 3, y + 20.5);
    }
    y += 30;
  }

  // ── Footer on every page ────────────────────────────────────────────────
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFillColor(...RED);
    doc.rect(0, pageH - 3, PAGE_W, 3, "F");
    doc.setDrawColor(...HAIR);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, pageH - FOOTER_H + 6, PAGE_W - MARGIN, pageH - FOOTER_H + 6);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTE);
    doc.text(doc.splitTextToSize(input.disclaimer, CONTENT_W - 24) as string[], MARGIN, pageH - FOOTER_H + 11);
    doc.setFont("helvetica", "normal");
    doc.text(`${company.name} · ${company.location} · ${company.email}`, MARGIN, pageH - 7);
    doc.setFont("helvetica", "bold");
    doc.text(`${reference}  ·  Page ${page} of ${pageCount}`, PAGE_W - MARGIN, pageH - 7, { align: "right" });
  }

  doc.save(`${input.filename}.pdf`);
}
