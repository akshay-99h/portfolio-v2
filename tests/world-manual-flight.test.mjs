import assert from "node:assert/strict";
import test from "node:test";
import {
  groundFor,
  HELIPAD,
  islandAt,
  WORLD_ISLANDS,
} from "../src/lib/data/developer-world.ts";
import {
  boardAircraft,
  leaveAircraft,
  nearbyAircraft,
} from "../src/lib/data/world-boarding.ts";
import {
  AIRPORT,
  AIRPORT_ARRIVAL,
  CITY_SCENE,
} from "../src/lib/data/world-city.ts";
import {
  aircraftHome,
  createFlight,
  lineUp,
  manualTakeoff,
  ROTATE_SPEED,
  returnFlight,
  startFlight,
  stepFlight,
} from "../src/lib/data/world-flight.ts";
import { REVERSE_SPEED, WALK_SPEED } from "../src/lib/data/world-gait.ts";
import { helicopterSite } from "../src/lib/data/world-landing.ts";
import { stepWalk } from "../src/lib/data/world-walking.ts";

const idle = { throttle: 0, steering: 0 };
function pilot(kind = "helicopter") {
  const home = aircraftHome(kind);
  return {
    ...home,
    speed: 0,
    steering: 0,
    vehicle: kind,
    parked: AIRPORT_ARRIVAL,
    flight: {
      ...createFlight(kind),
      exit: { x: home.x + 1.5, z: home.z, yaw: 0 },
    },
    walkRoute: null,
  };
}
function advance(p, duration, keys = [], fps = 60, stick = idle) {
  const input = new Set(keys);
  for (let i = 0; i < Math.round(duration * fps); i++)
    stepFlight(p, p.flight, input, 1 / fps, stick);
}
function until(p, phase, keys = [], seconds = 24) {
  for (let i = 0; i < seconds * 30 && p.flight.phase !== phase; i++)
    advance(p, 1 / 30, keys);
  assert.equal(p.flight.phase, phase);
}
function walk(p, direction, distance) {
  const duration =
    distance / (direction === "back" ? REVERSE_SPEED : WALK_SPEED);
  const clear = groundFor(p);
  for (let i = 0; i < duration * 60; i++)
    stepWalk(p, new Set([direction]), 1 / 60, idle, true, clear, p.parked);
}

test("manual vertical takeoff responds to held lift and hovers at the chosen height", () => {
  const p = pilot();
  manualTakeoff(p.flight);
  advance(p, 0.5, ["boost"]);
  assert.ok(p.flight.altitude > 2 && p.flight.altitude < 5);
  advance(p, 0.5);
  const h = p.flight.altitude;
  advance(p, 2);
  assert.equal(p.flight.altitude, h);
  assert.equal(p.yaw, HELIPAD.yaw);
  assert.equal(leaveAircraft(p), false);
  until(p, "parked", ["brake"]);
  assert.equal(p.flight.altitude, 0);
  assert.equal(p.x, HELIPAD.x);
  assert.ok(leaveAircraft(p));
  assert.ok(boardAircraft(p, "helicopter"));
});

test("fly from the airport, descend on the city shore, explore, reboard and return", () => {
  const p = pilot();
  startFlight(p.flight);
  until(p, "flying");
  advance(p, 2.5, ["forward"]);
  advance(p, 1.5);
  until(p, "parked", ["brake"]);
  assert.equal(islandAt(p.x, p.z)?.id, "city");
  const spot = { x: p.x, z: p.z, yaw: p.yaw };
  assert.ok(leaveAircraft(p));
  assert.deepEqual(p.helicopter, spot);
  assert.equal(groundFor(p)(spot.x, spot.z, true), false);
  assert.equal(groundFor(p)(HELIPAD.x, HELIPAD.z, true), true);
  assert.equal(nearbyAircraft({ ...p, ...HELIPAD }), null);
  const exit = p.x;
  walk(p, "forward", 3.25);
  assert.ok(p.x < exit - 2.5);
  assert.equal(boardAircraft(p, "helicopter"), false);
  walk(p, "back", 3);
  assert.ok(boardAircraft(p, "helicopter"));
  assert.equal(p.x, spot.x);
  assert.equal(p.z, spot.z);
  assert.equal(p.yaw, spot.yaw);
  manualTakeoff(p.flight);
  advance(p, 0.45, ["boost"]);
  returnFlight(p.flight);
  advance(p, 0.5);
  assert.equal(p.x, spot.x, "clear the skyline before setting off");
  until(p, "parked");
  assert.equal(p.x, HELIPAD.x);
  assert.ok(leaveAircraft(p));
  assert.equal(p.helicopter, undefined);
  assert.ok(groundFor(p)(p.x, p.z, true));
  assert.equal(nearbyAircraft(p), "helicopter");
  assert.deepEqual(p.parked, AIRPORT_ARRIVAL);
});

// Fixed clearings catch future changes to coastlines and scenery. The game
// evaluates the actual ground below the skids, never a list of permitted pads.
const sampleSites = {
  campus: [0, -4],
  books: [-9.5, -5.45],
  experiments: [9.5, 3.5],
  signal: [-4, 8],
  basin: [-22, -0.5],
  terraces: [23.5, 0],
  observatory: [0, -15],
  outpost: [0, 19],
  "cloud-reef": [49, 11],
  mirage: [-43, 17],
  aurora: [24, 29],
  windward: [0, -34],
  glassworks: [46, -5.5],
  orchard: [-40, -0.5],
  "tide-garden": [66, 25],
  "arcade-court": [16, -14.5],
  city: [34.5, -118.5],
  airport: [HELIPAD.x, HELIPAD.z],
  cape: [-121, -128],
};

test("every island supports touchdown, a clear exit, boarding and relaunch on multiple headings", () => {
  for (const { id } of WORLD_ISLANDS) {
    const [x, z] = sampleSites[id];
    assert.equal(islandAt(x, z)?.id, id);
    for (const yaw of [0, Math.PI / 4, Math.PI / 2, -Math.PI / 2]) {
      const p = Object.assign(pilot(), { x, z, yaw });
      Object.assign(p.flight, { phase: "flying", altitude: 22 });
      assert.equal(helicopterSite(p, p.parked), "clear", id);
      advance(p, 5, ["brake"], 24);
      assert.equal(p.flight.phase, "parked", id);
      assert.equal(p.speed, 0);
      assert.ok(leaveAircraft(p), id);
      assert.ok(groundFor(p)(p.x, p.z, true), id);
      assert.ok(groundFor(p)(p.x, p.z, false), id);
      assert.equal(islandAt(p.x, p.z)?.id, id);
      assert.ok(boardAircraft(p, "helicopter"), id);
      assert.equal(p.x, x);
      assert.equal(p.z, z);
      manualTakeoff(p.flight);
      advance(p, 2.6, ["boost"], 24);
      assert.ok(p.flight.altitude > 18, id);
    }
  }
});

test("water, bridges, buildings, runway, car and partial shoreline support prevent touchdown", () => {
  for (const [x, z] of [
    [-117, 25],
    [168, -103],
    [AIRPORT.x, AIRPORT.z - 8],
    [AIRPORT_ARRIVAL.x, AIRPORT_ARRIVAL.z],
    [CITY_SCENE.buildings[0].x, CITY_SCENE.buildings[0].z],
    [-127, -128],
    [49, 4.4],
  ]) {
    const p = Object.assign(pilot(), { x, z });
    Object.assign(p.flight, { phase: "flying", altitude: 23 });
    advance(p, 6, ["brake"]);
    assert.ok(p.flight.altitude >= 2.79, `${x} ${z}`);
    assert.notEqual(p.flight.site, "clear");
    assert.equal(leaveAircraft(p), false);
    advance(p, 2, ["boost"]);
    assert.ok(p.flight.altitude >= 17);
  }
});

test("manual runway departure waits for throttle and rotation, then the pilot lands from a lined-up approach", () => {
  const p = pilot("jet");
  manualTakeoff(p.flight);
  until(p, "runway");
  advance(p, 1, ["boost"]);
  assert.equal(p.speed, 0);
  assert.equal(p.flight.altitude, 0);
  advance(p, 1, ["forward"]);
  assert.ok(p.speed < ROTATE_SPEED);
  assert.equal(p.flight.phase, "runway");
  until(p, "flying", ["forward", "boost"]);
  assert.ok(p.speed >= ROTATE_SPEED);
  advance(p, 2, ["boost"]);
  assert.ok(p.flight.altitude > 18);
  lineUp(p.flight);
  until(p, "final");
  advance(p, 0.5);
  assert.equal(p.flight.altitude, 20);
  until(p, "rollout", ["brake"]);
  assert.equal(p.flight.altitude, 0);
  assert.ok(Math.abs(p.x - AIRPORT.x) < 18);
  assert.equal(leaveAircraft(p), false);
  until(p, "parking", ["back"]);
  until(p, "parked");
  assert.equal(p.x, aircraftHome("jet").x);
});

test("manual landings work from either threshold without line-up assistance, overshoots climb out", () => {
  for (const side of [-1, 1]) {
    for (const miss of [false, true]) {
      const p = pilot("jet");
      Object.assign(p, {
        speed: 14,
        x: AIRPORT.x - 55 * side,
        z: AIRPORT.z - 8 + (miss ? 3 : 0),
        yaw: (side * Math.PI) / 2,
      });
      Object.assign(p.flight, { phase: "flying", altitude: 20 });
      if (miss) {
        advance(p, 5, ["brake", "back"]);
        assert.equal(p.flight.phase, "flying");
        assert.ok(p.flight.altitude >= 13);
      } else {
        until(p, "rollout", ["brake", "back"]);
        assert.equal(p.flight.altitude, 0);
        until(p, "parked");
        assert.equal(p.z, aircraftHome("jet").z);
      }
    }
  }
});

test("an aborted takeoff stays on the runway and returns to the stand", () => {
  const p = pilot("jet");
  manualTakeoff(p.flight);
  until(p, "rollout", ["forward"]);
  until(p, "parking");
  assert.ok(Math.abs(p.x - AIRPORT.x) < 18);
  until(p, "parked");
  assert.ok(leaveAircraft(p));
});

// No teleport, pre-set heading, fixed approach or assisted return. Both
// crossings use the same throttle, steering and lift inputs as the joystick.
test("a fully manual helicopter round trip reaches Cloud Reef and the airport", () => {
  const p = pilot();
  for (const [x, z] of [
    [49, 11],
    [HELIPAD.x, HELIPAD.z],
  ]) {
    manualTakeoff(p.flight);
    advance(p, 2.6, ["boost"]);
    advance(p, 0.5);
    const delta = Math.atan2(x - p.x, z - p.z) - p.yaw;
    const steering =
      Math.atan2(Math.sin(delta), Math.cos(delta)) / (2.12 * 1.6);
    advance(p, 1.6, [], 60, { throttle: 0, steering });
    advance(p, 1.65);
    // Acceleration and braking are symmetric at cruise speed.
    advance(p, Math.hypot(x - p.x, z - p.z) / 19, ["forward"]);
    advance(p, 1.5);
    until(p, "parked", ["brake"], 6);
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.25);
    assert.ok(leaveAircraft(p));
    if (x === 49) {
      walk(p, "forward", 3.7);
      assert.equal(nearbyAircraft(p), null);
      walk(p, "back", 3.5);
      assert.ok(boardAircraft(p, "helicopter"));
    }
  }
  assert.equal(nearbyAircraft(p), "helicopter");
  assert.deepEqual(p.parked, AIRPORT_ARRIVAL);
});
