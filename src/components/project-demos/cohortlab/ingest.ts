// Adapted from cohortlab/src/lib/ingest.ts for the in-portfolio report.

import type { EventRow } from "./cohorts.ts";
import {
  DATE_COLUMN_CANDIDATES,
  findHeader,
  type ParsedCsv,
  parseCsv,
  REVENUE_COLUMN_CANDIDATES,
  USER_COLUMN_CANDIDATES,
} from "./csv.ts";

/** Turning a user's arbitrary CSV into events, with honest reporting of what was dropped. */

export interface ColumnMapping {
  userColumn: string;
  dateColumn: string;
  revenueColumn: string | null;
}

export interface IngestResult {
  events: EventRow[];
  mapping: ColumnMapping;
  headers: string[];
  issues: {
    malformedLines: number[];
    unparseableDates: number;
    missingUserIds: number;
    unparseableRevenue: number;
  };
}

export class IngestError extends Error {}

export function inferMapping(headers: string[]): Partial<ColumnMapping> {
  return {
    userColumn: findHeader(headers, USER_COLUMN_CANDIDATES) ?? undefined,
    dateColumn: findHeader(headers, DATE_COLUMN_CANDIDATES) ?? undefined,
    revenueColumn: findHeader(headers, REVENUE_COLUMN_CANDIDATES),
  };
}

/**
 * Parses a date without trusting `new Date(string)` for bare dates.
 *
 * `new Date("2026-03-01")` is UTC but `new Date("2026/03/01")` is local, which
 * silently shifts events across period boundaries for anyone west of UTC. Plain
 * `YYYY-MM-DD` is handled explicitly as UTC.
 */
export function parseDate(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const date = new Date(`${trimmed}T00:00:00Z`);
    return Number.isFinite(date.getTime()) &&
      date.toISOString().startsWith(trimmed)
      ? date.getTime()
      : null;
  }

  // Bare epoch seconds or milliseconds.
  if (/^\d{10}$/.test(trimmed)) return Number(trimmed) * 1000;
  if (/^\d{13}$/.test(trimmed)) return Number(trimmed);

  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}

export function parseRevenue(value: string): number | null {
  const cleaned = value.trim().replace(/[^0-9.-]/g, "");
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function ingestCsv(
  text: string,
  overrides: Partial<ColumnMapping> = {},
): IngestResult {
  return ingestParsedCsv(parseCsv(text), overrides);
}

export function ingestParsedCsv(
  { headers, rows, malformedLines }: ParsedCsv,
  overrides: Partial<ColumnMapping> = {},
): IngestResult {
  if (headers.length === 0) {
    throw new IngestError("That file has no header row.");
  }

  const inferred = inferMapping(headers);
  const userColumn = overrides.userColumn ?? inferred.userColumn;
  const dateColumn = overrides.dateColumn ?? inferred.dateColumn;
  const revenueColumn =
    overrides.revenueColumn !== undefined
      ? overrides.revenueColumn
      : (inferred.revenueColumn ?? null);

  if (!userColumn) {
    throw new IngestError(
      `No user column found. Looked for: ${USER_COLUMN_CANDIDATES.join(", ")}.`,
    );
  }
  if (!dateColumn) {
    throw new IngestError(
      `No date column found. Looked for: ${DATE_COLUMN_CANDIDATES.join(", ")}.`,
    );
  }

  const userIndex = headers.indexOf(userColumn);
  const dateIndex = headers.indexOf(dateColumn);
  const revenueIndex = revenueColumn ? headers.indexOf(revenueColumn) : -1;

  if (userIndex === -1)
    throw new IngestError(`Column "${userColumn}" is not in this file.`);
  if (dateIndex === -1)
    throw new IngestError(`Column "${dateColumn}" is not in this file.`);

  const events: EventRow[] = [];
  let unparseableDates = 0;
  let missingUserIds = 0;
  let unparseableRevenue = 0;

  for (const row of rows) {
    const userId = row[userIndex]?.trim();
    if (!userId) {
      missingUserIds += 1;
      continue;
    }

    const timestamp = parseDate(row[dateIndex] ?? "");
    if (timestamp === null) {
      unparseableDates += 1;
      continue;
    }

    let revenue = 0;
    if (revenueIndex !== -1) {
      const parsed = parseRevenue(row[revenueIndex] ?? "");
      if (parsed === null) {
        // Keep the event — a missing amount is not a missing session.
        unparseableRevenue += 1;
      } else {
        revenue = parsed;
      }
    }

    events.push({ userId, timestamp, revenue });
  }

  if (events.length === 0) {
    throw new IngestError(
      "No usable rows. Check that the date and user columns are mapped correctly.",
    );
  }

  return {
    events,
    mapping: { userColumn, dateColumn, revenueColumn },
    headers,
    issues: {
      malformedLines,
      unparseableDates,
      missingUserIds,
      unparseableRevenue,
    },
  };
}
