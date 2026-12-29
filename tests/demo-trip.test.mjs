import assert from "node:assert/strict";
import { test } from "node:test";
import {
  lastStop,
  positionAt,
  stops,
} from "../src/components/project-demos/roamline/trip.ts";

test("scrubbing and replay meet the five stops without overshooting", () => {
  for (const [i, stop] of stops.entries()) {
    const point = positionAt(i);
    assert.equal(point.label, stop.name);
    assert.ok(Math.abs(point.lat - stop.lat) < 1e-7);
    assert.ok(Math.abs(point.lng - stop.lng) < 1e-7);
  }
  assert.deepEqual(positionAt(-1), positionAt(0));
  assert.deepEqual(positionAt(9), positionAt(lastStop));
});
test("distance advances continuously, including the westbound leg", () => {
  let previous = positionAt(0);
  for (let i = 1; i <= 400; i++) {
    const next = positionAt(i / 100);
    assert.ok(next.distance > previous.distance);
    assert.ok(next.distance - previous.distance < 50);
    if (i > 300) assert.ok(next.lng < previous.lng);
    previous = next;
  }
  assert.ok(previous.distance > 4000 && previous.distance < 6000);
});
