// Adapted from cohortlab/src/lib/csv.ts for the in-portfolio report.
/**
 * A small RFC 4180 CSV reader.
 *
 * Written by hand rather than pulled in as a dependency because the whole
 * premise of this tool is that the file never leaves the browser — the less
 * third-party code touching the user's data, the easier that claim is to check.
 */

export interface ParsedCsv {
  headers: string[];
  rows: string[][];
  /** Rows whose field count did not match the header, with their line numbers. */
  malformedLines: number[];
}

export function parseCsv(input: string): ParsedCsv {
  const text = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const records: string[][] = [];

  let field = "";
  let record: string[] = [];
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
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
      record.push(field);
      field = "";
    } else if (char === "\n") {
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (inQuotes) throw new Error("Close the quoted field and try again.");

  // Flush whatever the final line left behind.
  if (field.length > 0 || record.length > 0) {
    record.push(field);
    records.push(record);
  }

  const nonEmpty = records.filter((row) =>
    row.some((cell) => cell.trim() !== ""),
  );
  if (nonEmpty.length === 0) {
    return { headers: [], rows: [], malformedLines: [] };
  }

  const [headerRow, ...dataRows] = nonEmpty;
  const headers = headerRow.map((header) => header.trim());
  const malformedLines: number[] = [];
  const rows: string[][] = [];

  for (const [index, row] of dataRows.entries()) {
    if (row.length !== headers.length) {
      // Record the problem and keep going; one ragged line should not stop the
      // analysis of ten thousand good ones.
      malformedLines.push(index + 2);
      continue;
    }
    rows.push(row);
  }

  return { headers, rows, malformedLines };
}

/** Case- and separator-insensitive header lookup, for guessing columns. */
export function findHeader(
  headers: string[],
  candidates: string[],
): string | null {
  const normalize = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const normalized = headers.map((header) => ({
    header,
    key: normalize(header),
  }));

  for (const candidate of candidates) {
    const key = normalize(candidate);
    const exact = normalized.find((entry) => entry.key === key);
    if (exact) return exact.header;
  }

  for (const candidate of candidates) {
    const key = normalize(candidate);
    const partial = normalized.find((entry) => entry.key.includes(key));
    if (partial) return partial.header;
  }

  return null;
}

export const USER_COLUMN_CANDIDATES = [
  "user_id",
  "userid",
  "customer_id",
  "account_id",
  "id",
  "user",
];
export const DATE_COLUMN_CANDIDATES = [
  "event_date",
  "date",
  "timestamp",
  "created_at",
  "occurred_at",
  "time",
];
export const REVENUE_COLUMN_CANDIDATES = [
  "revenue",
  "amount",
  "value",
  "mrr",
  "price",
  "total",
];
