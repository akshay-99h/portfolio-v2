import assert from "node:assert/strict";
import test from "node:test";
import {
  canWalk,
  nearbyDock,
  stepWorldDrive,
  WORLD_DOCKS,
} from "../src/lib/data/developer-world.ts";
import {
  boardAircraft,
  followWalkRoute,
  leaveAircraft,
  nearbyAircraft,
  routeToAircraft,
} from "../src/lib/data/world-boarding.ts";
import { AIRPORT_ARRIVAL } from "../src/lib/data/world-city.ts";
import {
  aircraftHome,
  returnFlight,
  startFlight,
  stepFlight,
} from "../src/lib/data/world-flight.ts";
import { WALK_SPEED } from "../src/lib/data/world-gait.ts";
import {
  parkCar,
  stepWalk,
  walkingClearance,
} from "../src/lib/data/world-walking.ts";

const idle = { throttle: 0, steering: 0 };
const forward = new Set(["forward"]);

function arrive() {
  return {
    ...AIRPORT_ARRIVAL,
    speed: 0,
    steering: 0,
    vehicle: "rover",
    parked: null,
    walkRoute: null,
    flight: null,
  };
}

function guide(player, kind, night) {
  player.walkRoute = routeToAircraft(player, kind, night);
  assert.ok(player.walkRoute);
  const clear = walkingClearance(player.parked, night, canWalk);
  for (let frame = 0; frame < 30 * 30 && player.walkRoute; frame++) {
    const { x, z } = player;
    followWalkRoute(player, 1 / 30);
    assert.ok(Math.hypot(x - player.x, z - player.z) <= WALK_SPEED / 30 + 1e-6);
    assert.ok(clear(player.x, player.z));
  }
  assert.equal(player.walkRoute, null);
  assert.equal(nearbyAircraft(player), kind);
}

for (const kind of ["jet", "helicopter"]) {
  test(`${kind} requires walking to the cabin and keeps the car parked through a round trip`, () => {
    const p = arrive();
    assert.equal(boardAircraft(p, kind), false);
    assert.equal(routeToAircraft(p, kind, false), null);
    p.parked = parkCar(p, false, canWalk);
    assert.equal(boardAircraft(p, kind), false);
    guide(p, kind, false);
    const { x, z } = p;
    assert.ok(boardAircraft(p, kind));
    assert.equal(p.vehicle, kind);
    assert.equal(p.x, aircraftHome(kind).x);
    assert.equal(boardAircraft(p, kind), false);
    startFlight(p.flight);
    for (let frame = 0; frame < 1300; frame++) {
      assert.equal(leaveAircraft(p), false);
      stepFlight(p, p.flight, forward, 1 / 30, idle);
      if (p.flight.phase === "flying") returnFlight(p.flight);
      if (p.flight.phase === "parked") break;
    }
    assert.ok(leaveAircraft(p));
    assert.equal(p.flight, null);
    assert.equal(p.vehicle, "rover");
    assert.deepEqual(p.parked, AIRPORT_ARRIVAL);
    assert.equal(p.x, x);
    assert.equal(p.z, z);
    assert.ok(canWalk(p.x, p.z, true));
    assert.equal(leaveAircraft(p), false);
    guide(p, kind === "jet" ? "helicopter" : "jet", true);
  });

  test(`manual walking reaches the ${kind} with no route assistance`, () => {
    const p = arrive();
    p.parked = parkCar(p, true, canWalk);
    // Walk clear of the bumper, then turn towards the cabin.
    for (let i = 0; i < (30 * 1.7) / WALK_SPEED; i++)
      stepWalk(p, forward, 1 / 30, idle, true, canWalk, p.parked);
    const stand = aircraftHome(kind);
    p.yaw = Math.atan2(stand.x - p.x, stand.z - p.z);
    for (let i = 0; i < (30 * 9.4) / WALK_SPEED && !nearbyAircraft(p); i++)
      stepWalk(p, forward, 1 / 30, idle, true, canWalk, p.parked);
    assert.equal(nearbyAircraft(p), kind);
    assert.ok(boardAircraft(p, kind));
    assert.ok(leaveAircraft(p));
  });

  test(`a ${kind} cannot trigger docks or respond to car or walking physics`, () => {
    const [x, z] = WORLD_DOCKS[0].land;
    const p = { ...arrive(), x, z, vehicle: kind };
    assert.equal(nearbyDock(p), undefined);
    stepWalk(p, forward, 0.1, idle, false, canWalk);
    stepWorldDrive(p, forward, 0.1);
    assert.equal(p.speed, 0);
    assert.equal(p.x, x);
    assert.equal(p.z, z);
  });
}
