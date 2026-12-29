import assert from "node:assert/strict";
import { test } from "node:test";
import { inferMapping } from "../src/components/project-demos/cohortlab/ingest.ts";
import {
  aggregateCsv,
  csvLimit,
  makeReport,
  readSource,
  sampleText,
} from "../src/components/project-demos/cohortlab/model.ts";

test("the sample counts people once, adds repeat purchases and marks incomplete windows", () => {
  const csv = readSource(sampleText);
  const { report } = makeReport(csv, inferMapping(csv.headers), "week");
  assert.equal(report.cohorts[0].size, 25);
  const first = report.cohorts[0].cells[1];
  assert.equal(first.activeUsers, 15);
  assert.equal(first.retention, 0.6);
  assert.equal(first.revenue, 155);
  assert.equal(report.cohorts.at(-1).cells[0].censored, true);
  assert.equal(report.averageRetention[1].cohortsObserved, 4);
  assert.ok(!JSON.stringify(report).includes("group0-0"));
  assert.ok(aggregateCsv(report).endsWith("week,0,,,"));
});
test("custom mapping handles quotes, unmatched rows, empty windows and aggregate exports", () => {
  const source = readSource(
    'person,started,spend\r\n"Person, A",2026-02-01,12\r\nB,2026-02-03,bad\r\nC,2026-02-29,40\r\nragged',
  );
  const { report, skipped, missingRevenue } = makeReport(
    source,
    { userColumn: "person", dateColumn: "started", revenueColumn: "spend" },
    "day",
  );
  assert.equal(skipped, 2);
  assert.equal(missingRevenue, 1);
  assert.equal(report.totals.revenue, 12);
  assert.equal(report.cohorts[0].cells[1].retention, 0);
  assert.ok(aggregateCsv(report).includes("day,1,0,0.00,0.00"));
  assert.ok(!aggregateCsv(report).includes("Person"));
  assert.throws(
    () =>
      makeReport(
        source,
        { userColumn: "person", dateColumn: "person" },
        "month",
      ),
    /different/,
  );
});
test("invalid or excessive inputs are rejected with a message", () => {
  assert.throws(() => readSource("id,id\n1,2"), /headers/);
  assert.throws(() => readSource('id,date\n"bob,2026-02-02'), /quoted/);
  assert.throws(() => readSource("x".repeat(csvLimit + 1)), /512/);
});
