/**
 * Minimal, dependency-free PDF writer for invoices.
 *
 * Why hand-rolled: the storefront needs a *real* downloadable PDF (§"invoice must be
 * downloadable" on the order confirmation), and every common option is a bad trade
 * here — `puppeteer` needs headless Chrome (too big for a Vercel function),
 * `pdfkit` ships AFM font files that must be traced into the bundle, and
 * `@react-pdf/renderer` adds ~1 MB of renderer for one document. An invoice is
 * text on a page, so we write the PDF ourselves: Helvetica/WinAnsi covers every
 * character the shop prints (Latin + ৳), and the file is a few KB.
 *
 * The output is a standard PDF 1.4 file, A4, with selectable text — it opens in
 * every browser, Adobe Reader, macOS Preview and on Android/iOS.
 */

/** PDF points: one A4 page is 595.28 × 841.89 pt; we use whole numbers. */
const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN_X = 48;
const MARGIN_TOP = 56;
const MARGIN_BOTTOM = 56;

type Line = {
  text: string;
  size: number;
  /** points from the left margin (add `x` for absolute positioning) */
  x?: number;
  bold?: boolean;
  /** y position from the top of the page; if omitted, flows after the previous line */
  y?: number;
  gray?: boolean;
  align?: "left" | "right";
  /** right edge for `align: "right"`, measured from the left page edge */
  right?: number;
  /** draw a thin rule under this line */
  rule?: boolean;
};

export interface PdfInvoiceInput {
  storeName: string;
  storeLines: string[];
  title: string;
  reference: string;
  meta: { label: string; value: string }[];
  billTo: string[];
  shipTo?: string[];
  columns: { key: string; label: string; width: number; align?: "left" | "right" | "center" }[];
  rows: Record<string, string>[];
  totals: { label: string; value: string; strong?: boolean }[];
  footer: string[];
}

/* ── text encoding ─────────────────────────────────────────────────────────── */

/**
 * Helvetica in WinAnsiEncoding has no glyph for the Taka sign (U+09F3), so we print
 * "Tk" — the same convention local invoices use. Everything else in the shop's copy
 * is Latin-1.
 */
const ASCII_MAP: Record<string, string> = {
  "\u09F3": "Tk ",
  "\u2013": "-",
  "\u2014": "-",
  "\u2018": "'",
  "\u2019": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u2026": "...",
  "\u00A0": " ",
  "\u2212": "-",
  "\u00B7": ".",
};

/** Rough Helvetica advance widths (em/1000) — good enough for wrapping and right-align. */
function charWidth(ch: string): number {
  if (ch === " ") return 278;
  if ("iljtI.,:;'|!".includes(ch)) return 250;
  if ("fr()[]{}/\\\"-".includes(ch)) return 333;
  if ("mwMW@".includes(ch)) return 833;
  if (/[0-9]/.test(ch)) return 556;
  if (/[A-Z]/.test(ch)) return 667;
  return 500;
}

function textWidth(text: string, size: number): number {
  let units = 0;
  for (const ch of text) units += charWidth(ch);
  return (units / 1000) * size;
}

function sanitize(input: string): string {
  let out = "";
  for (const ch of String(input ?? "")) {
    if (ASCII_MAP[ch] !== undefined) out += ASCII_MAP[ch];
    else if (ch.charCodeAt(0) < 256) out += ch;
    else out += "?";
  }
  return out;
}

function escapePdf(text: string): string {
  return sanitize(text).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrap(text: string, size: number, width: number): string[] {
  const words = sanitize(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (textWidth(candidate, size) <= width) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    current = word;
  }
  if (current) lines.push(current);
  return lines;
}

/* ── document builder ──────────────────────────────────────────────────────── */

export function buildInvoicePdf(input: PdfInvoiceInput): Uint8Array {
  const pages: string[] = [];
  let ops: string[] = [];
  let y = MARGIN_TOP;

  /**
   * Draws a stack of lines starting at `top` and returns the y cursor after the last
   * one. Kept separate from the page cursor so two columns can be laid out side by
   * side without fighting over `y`.
   */
  const drawBlock = (lines: Line[], top: number, left: number) => {
    let cursor = top;
    for (const line of lines) {
      const saved = y;
      y = cursor;
      text({ ...line, x: line.align === "right" ? undefined : left });
      y = saved;
      cursor += line.size * 1.45;
    }
    return cursor;
  };

  const text = (line: Line) => {
    const size = line.size;
    const x = line.x ?? MARGIN_X;
    const font = line.bold ? "/F2" : "/F1";
    let drawX = x;
    if (line.align === "right") {
      const right = line.right ?? PAGE_W - MARGIN_X;
      drawX = right - textWidth(sanitize(line.text), size);
    }
    const gray = line.gray ? "0.45 0.42 0.38 rg" : "0.11 0.10 0.09 rg";
    ops.push(
      `BT ${gray} ${font} ${size} Tf 1 0 0 1 ${drawX.toFixed(2)} ${(PAGE_H - y).toFixed(2)} Tm (${escapePdf(line.text)}) Tj ET`,
    );
    if (line.rule) {
      ops.push(
        `0.85 0.83 0.79 RG 0.6 w ${MARGIN_X} ${(PAGE_H - y - 6).toFixed(2)} m ${PAGE_W - MARGIN_X} ${(PAGE_H - y - 6).toFixed(2)} l S`,
      );
    }
  };

  const flow = (line: Line) => {
    if (line.y !== undefined) y = line.y;
    text(line);
    y += line.size * 1.45;
  };

  const newPage = () => {
    pages.push(ops.join("\n"));
    ops = [];
    y = MARGIN_TOP;
    flow({ text: input.storeName, size: 11, bold: true });
    flow({ text: `${input.title} ${input.reference} (continued)`, size: 9, gray: true });
    y += 10;
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > PAGE_H - MARGIN_BOTTOM) newPage();
  };

  /* Header: brand block left, document title + meta right. Both columns are drawn
     from their own cursor, and the page cursor advances past the taller one. */
  const brandBottom = drawBlock(
    [
      { text: input.storeName, size: 20, bold: true },
      ...input.storeLines.map((line) => ({ text: line, size: 8.5, gray: true })),
    ],
    MARGIN_TOP,
    MARGIN_X,
  );

  const metaBottom = drawBlock(
    [
      { text: input.title.toUpperCase(), size: 11, bold: true, align: "right" as const },
      { text: input.reference, size: 9, gray: true, align: "right" as const },
      ...input.meta.map((item) => ({ text: `${item.label}: ${item.value}`, size: 9, align: "right" as const })),
    ],
    MARGIN_TOP,
    MARGIN_X,
  );

  y = Math.max(brandBottom, metaBottom) + 10;
  ops.push(
    `0.85 0.83 0.79 RG 0.8 w ${MARGIN_X} ${(PAGE_H - y).toFixed(2)} m ${PAGE_W - MARGIN_X} ${(PAGE_H - y).toFixed(2)} l S`,
  );
  y += 22;

  /* Addresses side by side — each column flows independently, page cursor advances
     past the taller column so the table never collides with an address. */
  const addresses: { heading: string; lines: string[] }[] = [
    { heading: "BILL TO", lines: input.billTo },
    ...(input.shipTo ? [{ heading: "DELIVER TO", lines: input.shipTo }] : []),
  ];
  const columnWidth = (PAGE_W - MARGIN_X * 2) / Math.max(addresses.length, 1);
  let addressesBottom = y;
  addresses.forEach((block, index) => {
    const left = MARGIN_X + index * columnWidth;
    const wrapped: Line[] = [{ text: block.heading, size: 7.5, bold: true, gray: true }];
    for (const line of block.lines) {
      for (const part of wrap(line, 9, columnWidth - 20)) {
        wrapped.push({ text: part, size: 9 });
      }
    }
    addressesBottom = Math.max(addressesBottom, drawBlock(wrapped, y, left));
  });
  y = addressesBottom + 18;

  /* Table header. */
  ensureSpace(60);
  const tableLeft = MARGIN_X;
  const usable = PAGE_W - MARGIN_X * 2;
  const totalWidth = input.columns.reduce((sum, c) => sum + c.width, 0);
  const colX: number[] = [];
  let running = tableLeft;
  for (const column of input.columns) {
    colX.push(running);
    running += (column.width / totalWidth) * usable;
  }

  const headerY = y;
  input.columns.forEach((column, index) => {
    if (column.align === "right") {
      text({ text: column.label, size: 7.5, bold: true, gray: true, align: "right", right: colX[index] + (column.width / totalWidth) * usable - 4 });
    } else {
      text({ text: column.label, size: 7.5, bold: true, gray: true, x: colX[index] });
    }
  });
  y = headerY + 4;
  ops.push(
    `0.60 0.56 0.50 RG 0.7 w ${MARGIN_X} ${(PAGE_H - y).toFixed(2)} m ${PAGE_W - MARGIN_X} ${(PAGE_H - y).toFixed(2)} l S`,
  );
  y += 14;

  /* Rows. */
  for (const row of input.rows) {
    ensureSpace(30);
    const rowY = y;
    let rowHeight = 0;
    input.columns.forEach((column, index) => {
      const width = (column.width / totalWidth) * usable;
      const parts = wrap(row[column.key] ?? "", 9, width - 8);
      parts.forEach((part, partIndex) => {
        y = rowY + partIndex * 12;
        if (column.align === "right") {
          text({ text: part, size: 9, align: "right", right: colX[index] + width - 4 });
        } else if (column.align === "center") {
          text({ text: part, size: 9, x: colX[index] + width / 2 - textWidth(sanitize(part), 9) / 2 });
        } else {
          text({ text: part, size: 9, x: colX[index] });
        }
      });
      rowHeight = Math.max(rowHeight, parts.length * 12);
    });
    y = rowY + rowHeight + 6;
    ops.push(
      `0.92 0.90 0.87 RG 0.5 w ${MARGIN_X} ${(PAGE_H - y).toFixed(2)} m ${PAGE_W - MARGIN_X} ${(PAGE_H - y).toFixed(2)} l S`,
    );
    y += 10;
  }

  /* Totals, right aligned in a 220pt block. */
  ensureSpace(30 + input.totals.length * 16);
  y += 6;
  const totalsRight = PAGE_W - MARGIN_X;
  const totalsLeft = totalsRight - 220;
  for (const total of input.totals) {
    const size = total.strong ? 12 : 9;
    text({ text: total.label, size, bold: total.strong, gray: !total.strong, x: totalsLeft });
    text({ text: total.value, size, bold: total.strong, align: "right", right: totalsRight });
    if (total.strong) {
      y += 6;
      ops.push(
        `0.11 0.10 0.09 RG 0.7 w ${totalsLeft} ${(PAGE_H - y + 4).toFixed(2)} m ${totalsRight} ${(PAGE_H - y + 4).toFixed(2)} l S`,
      );
      y += 4;
    }
    y += size * 1.5;
  }

  /* Footer. */
  ensureSpace(50);
  y = Math.max(y + 14, PAGE_H - MARGIN_BOTTOM - input.footer.length * 12 - 10);
  ops.push(
    `0.85 0.83 0.79 RG 0.6 w ${MARGIN_X} ${(PAGE_H - y).toFixed(2)} m ${PAGE_W - MARGIN_X} ${(PAGE_H - y).toFixed(2)} l S`,
  );
  y += 14;
  for (const line of input.footer) flow({ text: line, size: 8, gray: true });

  pages.push(ops.join("\n"));

  return assemble(pages);
}

/* ── PDF object assembly ───────────────────────────────────────────────────── */

function assemble(pages: string[]): Uint8Array {
  const objects: string[] = [];
  const pageCount = pages.length;
  // 1: Catalog, 2: Pages, 3: F1 (Helvetica), 4: F2 (Helvetica-Bold), then per page: page + content.
  const firstPageObj = 5;
  const kids = Array.from({ length: pageCount }, (_, i) => `${firstPageObj + i * 2} 0 R`).join(" ");

  objects.push(`<< /Type /Catalog /Pages 2 0 R >>`);
  objects.push(`<< /Type /Pages /Kids [${kids}] /Count ${pageCount} >>`);
  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`);
  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`);

  pages.forEach((content, index) => {
    const contentObj = firstPageObj + index * 2 + 1;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObj} 0 R >>`,
    );
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  });

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  // Content streams are ASCII (we sanitised), so byte length === string length.
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return bytes;
}
