import assert from "node:assert/strict";
import test from "node:test";
import { HELICOPTER, JET } from "../src/lib/data/airport.ts";
import { AIRPORT, CITY, CITY_SCENE } from "../src/lib/data/world-city.ts";
import {
  aircraftHome,
  createFlight,
  FLIGHT_LIMITS,
  returnFlight,
  startFlight,
  stepFlight,
} from "../src/lib/data/world-flight.ts";

function board(kind) {
  const player = {
    ...aircraftHome(kind),
    vehicle: kind,
    speed: 0,
    steering: 0,
  };
  return { player, flight: createFlight(kind) };
}

const idle = { throttle: 0, steering: 0 };
const noKeys = new Set();
const angle = (v) => Math.atan2(Math.sin(v), Math.cos(v));

function fly(
  { player, flight },
  seconds,
  directions = [],
  fps = 60,
  analog = idle,
) {
  const input = new Set(directions);
  for (let i = 0; i < Math.round(seconds * fps); i++)
    stepFlight(player, flight, input, 1 / fps, analog);
}

// Sample a complete assisted segment, checking for a position or camera jump
// between taxi, rotation, full flight, return, flare and final parking.
function until({ player, flight }, phase, fps = 60, check = () => {}) {
  for (let i = 0; i < fps * 25 && flight.phase !== phase; i++) {
    const { x, z, yaw } = player;
    const { altitude } = flight;
    stepFlight(player, flight, noKeys, 1 / fps, idle);
    assert.ok(Math.hypot(player.x - x, player.z - z) * fps < 43);
    assert.ok(Math.abs(angle(player.yaw - yaw)) * fps < 4.2);
    assert.ok(Math.abs(flight.altitude - altitude) * fps < 16);
    assert.ok(
      flight.altitude >= 0 && Number.isFinite(flight.pitch + flight.roll),
    );
    check(player, flight);
  }
  assert.equal(flight.phase, phase);
}

test("jet taxis onto the runway, rotates and departs west", () => {
  const jet = board("jet");
  assert.deepEqual(jet.player, {
    ...JET,
    x: AIRPORT.x + JET.x,
    z: AIRPORT.z + JET.z,
    vehicle: "jet",
    speed: 0,
    steering: 0,
  });
  startFlight(jet.flight);
  let rolled = false;
  until(jet, "flying", 120, (p, f) => {
    if (f.altitude === 0 && p.speed > 17) {
      assert.equal(p.z, AIRPORT.z - 8);
      assert.ok(Math.sin(p.yaw) < -0.99);
      rolled = true;
    }
    if (f.altitude > 0) assert.ok(rolled);
  });
  assert.ok(rolled);
  assert.ok(jet.player.x < AIRPORT.x - AIRPORT.width / 2);
  assert.ok(jet.flight.altitude > 17);
  assert.ok(Math.sin(jet.player.yaw) < -0.99);
});

test("helicopter climbs vertically, hovers without throttle and can reverse", () => {
  const heli = board("helicopter");
  const { x, z } = heli.player;
  assert.equal(x, AIRPORT.x + HELICOPTER.x);
  assert.equal(z, AIRPORT.z + HELICOPTER.z);
  startFlight(heli.flight);
  until(heli, "flying", 24, (p) => {
    assert.equal(p.x, x);
    assert.equal(p.z, z);
  });
  fly(heli, 2);
  assert.equal(heli.player.x, x);
  assert.equal(heli.player.z, z);
  fly(heli, 1, ["back"]);
  assert.ok(heli.player.speed < 0 && heli.player.x > x);
  fly(heli, 1);
  assert.equal(heli.player.speed, 0);
});

for (const kind of ["jet", "helicopter"]) {
  test(`${kind} ignores out-of-order takeoff/return and inactive controls`, () => {
    const pilot = board(kind);
    returnFlight(pilot.flight);
    fly(pilot, 1, ["forward", "boost", "left"]);
    assert.deepEqual(pilot, board(kind));
    startFlight(pilot.flight);
    fly(pilot, 1);
    const midway = structuredClone(pilot);
    startFlight(pilot.flight);
    returnFlight(pilot.flight);
    assert.deepEqual(pilot, midway);
    pilot.player.vehicle = "rover";
    fly(pilot, 2);
    assert.deepEqual(pilot.flight, midway.flight);
  });

  test(`${kind} joystick and keyboard agree across frame rates, with bank and lift`, () => {
    const keys = board(kind);
    startFlight(keys.flight);
    until(keys, "flying");
    const stick = structuredClone(keys);
    const { yaw } = keys.player,
      { altitude } = keys.flight;
    fly(keys, 1, ["forward", "left", "boost"], 24);
    fly(stick, 1, ["boost"], 120, { throttle: 1, steering: 1 });
    assert.deepEqual(keys, stick);
    assert.ok(
      keys.player.yaw > yaw &&
        keys.flight.roll < 0 &&
        keys.flight.altitude > altitude,
    );
    fly(keys, 1.5, ["right", "brake"]);
    assert.ok(
      keys.flight.altitude < stick.flight.altitude && keys.flight.roll > 0,
    );
  });

  test(`${kind} respects skyline, ceiling and map boundaries`, () => {
    const pilot = board(kind);
    startFlight(pilot.flight);
    until(pilot, "flying");
    const { player, flight } = pilot;
    fly(pilot, 6, ["boost"]);
    assert.equal(flight.altitude, 52);
    const { left, right, top, bottom } = FLIGHT_LIMITS;
    const highest = Math.max(
      ...CITY_SCENE.buildings.map(({ height }) => height),
    );
    for (let tick = 0; tick < 90; tick++) {
      fly(pilot, 0.5, ["forward", "brake"]);
      assert.ok(
        player.x >= left &&
          player.x <= right &&
          player.z >= top &&
          player.z <= bottom,
      );
      assert.ok(flight.altitude >= 13);
      if (
        Math.abs(player.x - CITY.x) < CITY.width / 2 &&
        Math.abs(player.z - CITY.z) < CITY.depth / 2
      )
        assert.ok(flight.altitude > highest + 3);
    }
    assert.ok(flight.altitude < 20);
  });

  test(`${kind} returns smoothly from different headings and docks at the original stand`, () => {
    for (const [x, z, yaw, speed, altitude] of [
      [-165, 74, Math.PI, 0, 52],
      [0, 0, 1.7, 15, 13],
      [AIRPORT.x - 64, AIRPORT.z - 8, -Math.PI / 2, 19, 52],
      [AIRPORT.x + 5.5, AIRPORT.z + 7.2, 0, 0, 20],
    ]) {
      const pilot = board(kind);
      Object.assign(pilot.player, { x, z, yaw, speed });
      Object.assign(pilot.flight, { phase: "flying", altitude });
      returnFlight(pilot.flight);
      assert.equal(pilot.flight.phase, "returning");
      until(pilot, "landing", 30);
      assert.ok(Math.abs(pilot.flight.altitude - 20) < 0.01);
      if (kind === "jet") {
        assert.ok(Math.sin(pilot.player.yaw) > 0.99);
        assert.ok(Math.abs(pilot.player.z - AIRPORT.z + 8) < 0.01);
      }
      let touchdown = false;
      until(pilot, "parked", 30, (p, f) => {
        if (kind === "jet" && !touchdown && !f.altitude) {
          assert.equal(p.z, AIRPORT.z - 8);
          assert.ok(Math.abs(p.x - AIRPORT.x) < 22);
          touchdown = true;
        }
      });
      if (kind === "jet") assert.ok(touchdown);
      assert.deepEqual(pilot, board(kind));
      startFlight(pilot.flight);
      until(pilot, "flying");
    }
  });
}
