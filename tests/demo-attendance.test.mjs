import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyDay,
  exportRegister,
  recordScan,
} from "../src/components/project-demos/attendance.ts";

test("ERP only allows one check-in and one subsequent check-out", () => {
  const day = [
    "checkout",
    "match",
    "match",
    "checkout",
    "checkout",
    "match",
  ].reduce(recordScan, emptyDay);
  assert.deepEqual(day.events, ["Check-in", "Check-out"]);
  assert.deepEqual(exportRegister(day).split("\r\n").slice(1), [
    "EMP-104,Sam Rao,2026-04-09,09:02,Check-in",
    "EMP-104,Sam Rao,2026-04-09,17:21,Check-out",
  ]);
});
test("reviewing the same unknown sample never changes the register or opens a second case", () => {
  for (const [action, expected] of [
    ["escalate", "Escalated"],
    ["dismiss", "Dismissed"],
  ]) {
    const open = recordScan(emptyDay, "unknown");
    assert.equal(open.review, "Pending");
    const closed = [action, "unknown", "dismiss", "escalate"].reduce(
      recordScan,
      open,
    );
    assert.equal(closed.review, expected);
    assert.equal(exportRegister(closed), exportRegister(emptyDay));
    const attended = recordScan(closed, "match");
    assert.equal(attended.review, expected);
    assert.deepEqual(attended.events, ["Check-in"]);
  }
});
