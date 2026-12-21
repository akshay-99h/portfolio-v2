import {
  buildCohortReport,
  type CohortReport,
  type Granularity,
} from "./cohorts.ts";
import { type ParsedCsv, parseCsv } from "./csv.ts";
import { type ColumnMapping, ingestParsedCsv } from "./ingest.ts";

export const csvLimit = 512 * 1024;

function fixture() {
  const rows = ["user_id,event_date,revenue"];
  // Apr 6 starts with 25 users. The 15 returning users include one
  // repeat purchase so the example distinguishes events from people.
  const counts = [
    [25, 15, 10, 9, 7, 6],
    [30, 21, 12, 10, 10],
    [20, 10, 9, 8],
    [32, 20, 15],
    [28, 18],
    [20],
  ];
  for (const [cohort, weeks] of counts.entries()) {
    for (const [week, people] of weeks.entries()) {
      const day = new Date(Date.UTC(2026, 3, 6 + 7 * (cohort + week)))
        .toISOString()
        .slice(0, 10);
      for (let i = 0; i < people; i++)
        rows.push(`group${cohort}-${i},${day},${((i % 3) + 1) * 5}`);
    }
  }
  rows.push("group0-0,2026-04-14,5");
  return rows.join("\n");
}

export const sampleText = fixture();

export function readSource(text: string) {
  if (text.length > csvLimit) throw new Error("Choose a CSV up to 512 KB.");
  const parsed = parseCsv(text);
  const { headers, rows } = parsed;
  if (
    headers.length < 2 ||
    headers.length > 32 ||
    new Set(headers).size !== headers.length ||
    headers.some((v) => !v || v.length > 100)
  )
    throw new Error("Use 2 to 32 columns with distinct, non-empty headers.");
  if (rows.length > 10000)
    throw new Error("The demo supports up to 10,000 events.");
  if (!rows.length)
    throw new Error("Include at least one event under the header row.");
  return parsed;
}

export function makeReport(
  source: ParsedCsv,
  mapping: Partial<ColumnMapping>,
  granularity: Granularity,
) {
  const { userColumn, dateColumn, revenueColumn } = mapping;
  if (!userColumn || !dateColumn)
    throw new Error("Choose a user and date column.");
  if (
    userColumn === dateColumn ||
    revenueColumn === userColumn ||
    revenueColumn === dateColumn
  )
    throw new Error("Choose a different column for each field.");
  const { events, issues } = ingestParsedCsv(source, mapping);
  const report = buildCohortReport(events, { granularity, maxPeriods: 12 });
  if (!Number.isFinite(report.totals.revenue))
    throw new Error("Check the range of revenue amounts in the file.");
  return {
    report,
    skipped:
      issues.malformedLines.length +
      issues.missingUserIds +
      issues.unparseableDates,
    missingRevenue: issues.unparseableRevenue,
  };
}

// Aggregate-only exports. A blank value represents an unfinished period.
export function aggregateCsv(report: CohortReport) {
  const output = [
    "cohort,users,period,period_index,returning_users,retention_percent,revenue",
  ];
  for (const row of report.cohorts) {
    for (const cell of row.cells) {
      const values = cell.censored
        ? ["", "", ""]
        : [
            cell.activeUsers,
            (cell.retention * 100).toFixed(2),
            cell.revenue.toFixed(2),
          ];
      output.push(
        [
          row.key,
          row.size,
          report.granularity,
          cell.periodIndex,
          ...values,
        ].join(","),
      );
    }
  }
  return output.join("\r\n");
}
