import assert from "node:assert/strict";
import { test } from "node:test";
import {
  available,
  initialRequests,
  rides,
  updateRequests,
} from "../src/components/project-demos/rides.ts";

test("pending and declined requests never reserve a seat", () => {
  const ride = rides[0];
  const act = (requests, kind) =>
    updateRequests(requests, { kind, ride: ride.id, rider: "You" });
  const pending = act(initialRequests, "request");
  assert.equal(available(ride, pending), 2);
  assert.equal(act(pending, "request").length, pending.length);
  const declined = act(pending, "decline");
  assert.equal(available(ride, declined), 2);
  assert.deepEqual(act(declined, "approve"), declined);
  assert.deepEqual(act(declined, "request"), pending);
  assert.deepEqual(act(pending, "cancel"), initialRequests);
});
test("the driver cannot overbook the last seat and a release reopens it", () => {
  const metro = rides[1];
  const act = (requests, kind, rider = "You") =>
    updateRequests(requests, { kind, rider, ride: metro.id });
  const pending = act(initialRequests, "request");
  const approved = act(pending, "approve");
  assert.equal(available(metro, approved), 0);
  assert.deepEqual(act(approved, "approve", "Kabir"), approved);
  assert.equal(act(approved, "request", "Kiran").length, approved.length);
  const cancelled = act(approved, "cancel");
  assert.equal(available(metro, cancelled), 1);
  assert.equal(available(metro, act(cancelled, "approve", "Kabir")), 0);
});
