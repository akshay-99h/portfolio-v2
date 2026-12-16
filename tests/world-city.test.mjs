import assert from "node:assert/strict";
import test from "node:test";
import { AIRPORT_OBSTACLES } from "../src/lib/data/airport.ts";
import {
  canWalk,
  nearbyDock,
  stepWorldDrive,
  WORLD_DOCKS,
  WORLD_START,
} from "../src/lib/data/developer-world.ts";
import {
  AIRPORT,
  CAPE,
  CITY_DOCK,
  CITY_SCENE,
  GARAGE,
  GARAGE_ARRIVAL,
  STREETS,
} from "../src/lib/data/world-city.ts";
import { stepCar } from "../src/lib/data/world-handling.ts";
import { freshStunt } from "../src/lib/data/world-motorsport.ts";

// Sample the center and both lanes at intervals shorter than one car length.
function clearPath([x, z], [endX, endZ], halfWidth) {
  const length = Math.hypot(endX - x, endZ - z);
  assert.ok(length > 0);
  const dx = (endX - x) / length,
    dz = (endZ - z) / length;
  const count = Math.ceil(length * 5);
  for (const offset of [-halfWidth, 0, halfWidth]) {
    for (let i = 0; i <= count; i++) {
      const distance = (i * length) / count;
      const px = x + dx * distance - dz * offset;
      const pz = z + dz * distance + dx * offset;
      if (!canWalk(px, pz, false) || !canWalk(px, pz, true))
        assert.fail(`Road blocked at x=${px.toFixed(2)}, z=${pz.toFixed(2)}`);
    }
  }
}

test("city streets are open across both lanes, including canal crossings", () => {
  for (const { points, width } of STREETS) {
    for (let i = 1; i < points.length; i++)
      clearPath(points[i - 1], points[i], width / 2 - 0.1);
  }
});

test("continuous routes connect the campus, city, marina, cape and airfield", () => {
  clearPath([WORLD_START.x, WORLD_START.z], [0, -40], 0.8);
  clearPath([0, -40], [0, -114], 2);
  clearPath([CAPE.x, CAPE.z], [-78.31, CAPE.z], 2.5);
  clearPath([158, AIRPORT.z], [AIRPORT.x, AIRPORT.z], 2.5);
  clearPath(CITY_DOCK.land, [CITY_DOCK.land[0], -70], 1.8);
});

test("each pier lets the car board, sail away and return", () => {
  for (const {
    id,
    land: [x, z],
    water: [a, b],
    yaw,
  } of WORLD_DOCKS) {
    assert.ok(canWalk(x, z, true) && canWalk(x, z, false), id);
    assert.equal(nearbyDock({ x, z, vehicle: "rover" })?.id, id);
    assert.equal(canWalk(a, b, false), false, id);
    const ship = { vehicle: "ship", x: a, z: b, yaw, speed: 0, steering: 0 };
    assert.equal(nearbyDock(ship)?.id, id);
    const power = new Set(["forward"]);
    for (let i = 0; i < 75; i++) stepWorldDrive(ship, power, 1 / 60);
    assert.ok(Math.hypot(ship.x - a, ship.z - b) > 3.2, id);
    assert.equal(nearbyDock(ship), undefined, id);
    ship.yaw += Math.PI;
    ship.speed = 0;
    for (let i = 0; i < 75; i++) stepWorldDrive(ship, power, 1 / 60);
    assert.equal(nearbyDock(ship)?.id, id);
    assert.ok(Math.hypot(ship.x - a, ship.z - b) < 0.1, id);
  }
});

function solid({ x, z, width, depth, yaw }) {
  for (const w of [-width / 2, 0, width / 2]) {
    for (const d of [-depth / 2, 0, depth / 2]) {
      const px = x + w * Math.cos(yaw) + d * Math.sin(yaw);
      const pz = z - w * Math.sin(yaw) + d * Math.cos(yaw);
      assert.equal(
        canWalk(px, pz, false),
        false,
        `Passable obstacle at ${px}, ${pz}`,
      );
      assert.equal(canWalk(px, pz, true), false);
    }
  }
}

test("rotated city footprints remain solid across spatial grid boundaries", () => {
  assert.ok(CITY_SCENE.buildings.length > 0);
  for (const building of CITY_SCENE.buildings) solid(building);
});

test("the garage admits the car and stops a boosted approach at the back wall", () => {
  clearPath(
    [GARAGE_ARRIVAL.x, GARAGE_ARRIVAL.z],
    [GARAGE.x, GARAGE.z - 2],
    2.2,
  );
  for (const side of [-1, 1])
    assert.equal(canWalk(GARAGE.x + side * 3.2, GARAGE.z, false), false);
  const player = {
    ...GARAGE_ARRIVAL,
    vehicle: "rover",
    speed: 0,
    steering: 0,
    stunt: freshStunt(),
  };
  const boost = new Set(["boost"]);
  for (let i = 0; i < 30; i++)
    stepCar(player, boost, 0.1, undefined, false, canWalk);
  assert.ok(player.z < GARAGE.z && player.z > GARAGE.z - 2.87);
  assert.equal(canWalk(player.x, player.z, false), true);
});

test("runway and taxiways are clear while the aircraft, tower and hangar are solid", () => {
  const { x, z } = AIRPORT;
  clearPath([x - 22, z - 8], [x + 22, z - 8], 2.6);
  clearPath([x - 25, z], [x + 20, z], 1.8);
  for (const side of [-1, 1])
    clearPath([x + 14 * side, z], [x + 14 * side, z - 8], 1.4);
  for (const obstacle of AIRPORT_OBSTACLES)
    solid({ ...obstacle, x: obstacle.x + x, z: obstacle.z + z });
});
