import "server-only";

/**
 * Minimal RFC 4180 CSV parser — no dependencies.
 * Handles quoted fields, escaped quotes (""), CRLF, and stray newlines inside quotes.
 * Returns rows as string arrays. The first row is expected to be the header.
 */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, ""); // strip BOM from Excel exports
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else if (char === "\r") {
      // swallow — \r\n handled by the \n branch
    } else {
      field += char;
    }
  }

  // last field / row (file without a trailing newline)
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

/** Turn parsed rows into objects keyed by a normalised header row. */
export function csvToObjects(rows: string[][]): { headers: string[]; records: Record<string, string>[] } {
  if (rows.length === 0) return { headers: [], records: [] };
  const headers = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const records = rows.slice(1).map((cells) => {
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      record[header] = (cells[index] ?? "").trim();
    });
    return record;
  });
  return { headers, records };
}

/** Escape one cell for CSV output. */
function escapeCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Build a CSV document from headers + rows of values. */
export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(escapeCell).join(","), ...rows.map((row) => row.map(escapeCell).join(","))];
  // BOM so Excel opens Bangla text as UTF-8 instead of mojibake.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
