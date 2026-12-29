import assert from "node:assert/strict";
import test from "node:test";
import { CatmullRomCurve3, Vector3 } from "three";
import {
  CITY_APPROACH,
  canWalk,
  WORLD_EXHIBITS,
  WORLD_TOUR,
  WORLD_TOUR_PATH,
} from "../src/lib/data/developer-world.ts";
import {
  DEFAULT_VEHICLE,
  MODELS,
  PAINTS,
  validVehicle,
} from "../src/lib/data/garage.ts";
import {
  BOARDING_END,
  boarding,
  storyProgress,
  storyReturnOffset,
  WORLD_END_START,
  WORLD_LAUNCH_PORTION,
} from "../src/lib/data/world-opening.ts";

test("boarding reverses with scroll and the door is open during entry", () => {
  const states = Array.from({ length: 101 }, (_, i) => boarding(i / 100));
  assert.equal(states[0].seated, 0);
  assert.equal(states[0].door, 0);
  assert.equal(states[100].seated, 1);
  assert.equal(states[100].door, 0);
  for (let i = 100; i > 0; i--) {
    const state = boarding(i / 100);
    assert.deepEqual(state, states[i]);
    assert.ok(state.x >= states[i - 1].x);
    if (state.seated > 0.1 && state.seated < 0.93) assert.ok(state.door > 0.97);
  }
  assert.ok(BOARDING_END * WORLD_LAUNCH_PORTION < WORLD_LAUNCH_PORTION);
  assert.ok(WORLD_LAUNCH_PORTION < WORLD_END_START && WORLD_END_START < 1);
});

test("the city approach meets the five-stop route and the entire drive is clear", () => {
  assert.deepEqual(CITY_APPROACH.at(-1), WORLD_TOUR_PATH[0]);
  assert.deepEqual(
    WORLD_TOUR.map((stop) => stop.label),
    ["Plan", "Research", "Build", "Test", "Release"],
  );
  for (const points of [CITY_APPROACH, WORLD_TOUR_PATH]) {
    const curve = new CatmullRomCurve3(
      points.map(([x, z]) => new Vector3(x, 0, z)),
    );
    curve.arcLengthDivisions = 800;
    for (const { x, z } of curve.getSpacedPoints(1600)) {
      for (const night of [false, true]) {
        if (!canWalk(x, z, night))
          assert.fail(`Blocked tour position (${x}, ${z}), night=${night}`);
      }
      for (const {
        position: [a, , b],
      } of WORLD_EXHIBITS)
        assert.ok(Math.hypot(x - a, z - b) > 1.07);
    }
  }
});

test("garage storage accepts the available models and paints and rejects invalid choices", () => {
  assert.ok(validVehicle(DEFAULT_VEHICLE));
  for (const { id: body } of MODELS)
    for (const { hex: paint } of PAINTS)
      assert.ok(validVehicle({ body, paint }));
  for (const invalid of [
    null,
    {},
    { body: "boat", paint: PAINTS[0].hex },
    { body: "coupe", paint: "invalid" },
  ])
    assert.equal(validVehicle(invalid), false);
});

test("the last scroll pixel hands off even when mobile browser chrome collapses", () => {
  for (const [height, viewport] of [
    [5580, 900],
    [4340, 844],
    [4000, 375],
  ]) {
    const end = height - viewport;
    assert.equal(storyProgress(-end, height, viewport), 1);
    assert.equal(storyProgress(-end + 0.65, height, viewport), 1);
    assert.equal(storyProgress(-end - 32, height, viewport), 1);
    assert.ok(storyProgress(-end + 6, height, viewport) < 1);
    assert.equal(storyProgress(0, height, viewport), 0);
  }
  assert.equal(storyProgress(0, 844, 844), 0);
});

test("return from play restores the same chapter after resize without a second handoff", () => {
  for (const [height, viewport] of [
    [4000, 390],
    [5000, 844],
    [7710, 1510],
  ]) {
    for (const position of [0, 0.23, 0.58, 0.84, 0.96]) {
      const top = storyReturnOffset(position, height, viewport);
      assert.ok(
        Math.abs(storyProgress(-top, height, viewport) - position) < 1e-6,
      );
    }
    const end = storyProgress(
      -storyReturnOffset(1, height, viewport),
      height,
      viewport,
    );
    assert.ok(end > WORLD_END_START + (1 - WORLD_END_START) * 0.55 && end < 1);
  }
});
