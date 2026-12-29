"use client";

import { Download, FileSpreadsheet } from "lucide-react";
import { useMemo, useState } from "react";
import { downloadFile } from "../download";
import type { CohortReport, Granularity } from "./cohorts";
import { type ColumnMapping, inferMapping } from "./ingest";
import {
  aggregateCsv,
  csvLimit,
  makeReport,
  readSource,
  sampleText,
} from "./model";
import s from "./report.module.css";

const sample = readSource(sampleText);
const fields = [
  ["userColumn", "User"],
  ["dateColumn", "Date"],
  ["revenueColumn", "Revenue"],
] as const;
const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const periods = ["day", "week", "month"] as const;
type Measure = "retention" | "revenue";
const percent = (fraction: number) => `${Number((fraction * 100).toFixed(1))}%`;

function CohortGrid({
  report,
  measure,
}: {
  report: CohortReport;
  measure: Measure;
}) {
  const [selected, select] = useState<[number, number]>([0, 1]);
  const [page, changePage] = useState(0);
  const rows = report.cohorts;
  const start = page * 8;
  const period = report.granularity;
  const columns = Array.from({ length: rows[0].cells.length }, (_, i) => i);
  const row = rows[selected[0]];
  const cell =
    row.cells[selected[1]]?.censored === false
      ? row.cells[selected[1]]
      : row.cells[0];
  const retention = measure === "retention";
  const max = useMemo(
    () =>
      report.cohorts.reduce(
        (max, row) =>
          row.cells.reduce(
            (m, c) => (c.censored ? m : Math.max(m, Math.abs(c.revenue))),
            max,
          ),
        1,
      ),
    [report],
  );

  return (
    <>
      <div className={s.table} data-lenis-prevent>
        <table
          aria-label={retention ? "Retention by cohort" : "Revenue by cohort"}
        >
          <thead>
            <tr>
              <th scope="col">First visit</th>
              {columns.map((i) => (
                <th scope="col" key={i}>
                  {period} {i}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(start, start + 8).map((item, i) => (
              <tr key={item.key}>
                <th scope="row">
                  {item.key}
                  <small>
                    {item.size} {item.size === 1 ? "user" : "users"}
                  </small>
                </th>
                {columns.map((j) => {
                  const entry = item.cells[j];
                  if (!entry || entry.censored)
                    return (
                      <td key={j}>
                        <span aria-hidden="true">·</span>
                        <span className="sr-only">Window incomplete</span>
                      </td>
                    );
                  const value = retention
                    ? percent(entry.retention)
                    : money.format(entry.revenue);
                  const ratio = retention
                    ? entry.retention
                    : Math.abs(entry.revenue) / max;
                  return (
                    <td key={j}>
                      <button
                        type="button"
                        aria-label={`${item.key}, ${period} ${j}, ${value}`}
                        aria-pressed={row === item && cell === entry}
                        onClick={() => select([start + i, j])}
                        style={{
                          background: `color-mix(in srgb, #075971 ${8 + ratio * 92}%, #eaf9fb)`,
                          // The teal ramp reaches 4.5:1 against white near 74%.
                          color: ratio >= 0.745 ? "white" : "black",
                        }}
                      >
                        {value}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 8 && (
        <div className={s.bar}>
          <button
            type="button"
            disabled={page === 0}
            onClick={() => {
              changePage(page - 1);
              select([start - 8, 0]);
            }}
          >
            Previous
          </button>
          <span>
            {start + 1} to {Math.min(rows.length, start + 8)} of {rows.length}
          </span>
          <button
            type="button"
            disabled={start + 8 >= rows.length}
            onClick={() => {
              changePage(page + 1);
              select([start + 8, 0]);
            }}
          >
            Next
          </button>
        </div>
      )}
      <output>
        {cell.censored ? (
          "No complete period for this cohort yet."
        ) : (
          <>
            <strong>
              {row.key} · {period} {cell.periodIndex}
            </strong>{" "}
            {cell.activeUsers} of {row.size} users{" "}
            {cell.periodIndex === 0 ? "joined" : "returned"} (
            {percent(cell.retention)}).
            {!retention &&
              ` Revenue for this period was ${money.format(cell.revenue)}.`}
          </>
        )}
      </output>
      <p>
        A dot marks a period that hasn’t finished by the last event. Select a
        value to see who it counts.
      </p>
    </>
  );
}

export function CohortSample() {
  const [source, setSource] = useState(sample);
  const [name, setName] = useState("Sample events");
  const [mapping, remap] = useState<Partial<ColumnMapping>>(() =>
    inferMapping(sample.headers),
  );
  const [period, setPeriod] = useState<Granularity>("week");
  const [measure, setMeasure] = useState<Measure>("retention");
  const [revision, revise] = useState(0);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  const result = useMemo(() => {
    try {
      return makeReport(source, mapping, period);
    } catch (error) {
      return {
        report: null,
        error:
          error instanceof Error ? error.message : "Check the column mapping.",
      };
    }
  }, [source, mapping, period]);

  async function load(file: File) {
    setError("");
    setReading(true);
    try {
      if (file.size > csvLimit) throw new Error("Choose a CSV up to 512 KB.");
      const parsed = readSource(await file.text());
      setSource(parsed);
      setName(file.name);
      remap(inferMapping(parsed.headers));
      setMeasure("retention");
      revise((n) => n + 1);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to load this file.",
      );
    } finally {
      setReading(false);
    }
  }

  return (
    <section className={s.report} aria-labelledby="cohort-title">
      <div className={s.bar}>
        <h2 id="cohort-title">CohortLab</h2>
        <div className={s.bar}>
          <button
            type="button"
            onClick={() =>
              downloadFile(
                new Blob([sampleText], { type: "text/csv" }),
                "sample-events.csv",
              )
            }
          >
            <Download size={16} aria-hidden />
            Sample CSV
          </button>
          <label className={s.file}>
            <FileSpreadsheet size={17} aria-hidden />
            {reading ? "Reading…" : "Open CSV"}
            <input
              type="file"
              accept=".csv,text/csv"
              aria-label="Open CSV"
              disabled={reading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void load(file);
                event.target.value = "";
              }}
            />
          </label>
        </div>
      </div>
      <p>
        Files stay in this tab. Use a CSV with user IDs, dates and optional
        revenue, up to 512 KB.
      </p>
      {error && <p role="alert">{error} The current report hasn’t changed.</p>}
      <details key={name} open={source !== sample}>
        <summary>{name} · Map columns</summary>
        <div className={s.fields}>
          {fields.map(([key, label]) => (
            <label key={key}>
              {label}
              <select
                value={mapping[key] ?? ""}
                onChange={(e) => {
                  const value = e.target.value;
                  remap({ ...mapping, [key]: value || null });
                  if (key === "revenueColumn" && !value)
                    setMeasure("retention");
                  revise((n) => n + 1);
                }}
              >
                <option value="">
                  {key === "revenueColumn" ? "No revenue" : "Choose column"}
                </option>
                {source.headers.map((header) => (
                  <option key={header}>{header}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </details>
      {result.report ? (
        <>
          <div className={s.bar}>
            <span>
              <strong>{result.report.totals.users} users</strong> ·{" "}
              {result.report.totals.events} events
            </span>
            <div className={s.bar}>
              <select
                aria-label="Cohort period"
                value={period}
                onChange={(e) => setPeriod(e.target.value as Granularity)}
              >
                {periods.map((value) => (
                  <option key={value} value={value}>
                    By {value}
                  </option>
                ))}
              </select>
              <select
                aria-label="Cohort metric"
                value={measure}
                onChange={(e) => setMeasure(e.target.value as Measure)}
              >
                <option value="retention">Retention</option>
                <option value="revenue" disabled={!mapping.revenueColumn}>
                  Revenue
                </option>
              </select>
            </div>
          </div>
          {!!(result.skipped || result.missingRevenue) && (
            <output>
              Skipped {result.skipped} rows. Counted {result.missingRevenue}{" "}
              missing or invalid amounts as zero.
            </output>
          )}
          <CohortGrid
            key={`${period}-${revision}`}
            report={result.report}
            measure={measure}
          />
          <div className={s.bar}>
            <strong>Export report</strong>
            <div className={s.bar}>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    new Blob([aggregateCsv(result.report)], {
                      type: "text/csv",
                    }),
                    "cohorts.csv",
                  )
                }
              >
                <Download size={16} aria-hidden />
                CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    new Blob([JSON.stringify(result.report, null, 2)], {
                      type: "application/json",
                    }),
                    "cohorts.json",
                  )
                }
              >
                <Download size={16} aria-hidden />
                JSON
              </button>
            </div>
          </div>
        </>
      ) : (
        <p role="alert">{result.error}</p>
      )}
    </section>
  );
}
