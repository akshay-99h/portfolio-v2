import assert from "node:assert/strict";
import test from "node:test";
import { queueJump, stepCar } from "../src/lib/data/world-handling.ts";
import { freshStunt, STRIP } from "../src/lib/data/world-motorsport.ts";

const car = () => ({
  x: 0,
  z: 0,
  yaw: 0,
  speed: 0,
  steering: 0,
  vehicle: "rover",
  stunt: freshStunt(),
});
const openRoad = () => true;

function drive(player, seconds, actions = [], fps = 60, analog) {
  const input = new Set(actions);
  for (let i = 0; i < Math.round(seconds * fps); i++) {
    stepCar(player, input, 1 / fps, analog, false, openRoad);
  }
}

test("boost works from rest and recharges on the ground after release", () => {
  const normal = car();
  drive(normal, 1.5, ["forward"]);
  assert.ok(normal.speed > 8);
  for (const fps of [24, 60, 120]) {
    const player = car();
    drive(player, 1.5, ["boost"], fps);
    assert.ok(player.speed > 1.6 * normal.speed);
    assert.ok(Math.abs(player.stunt.boost - 53.5) < 0.01);
    drive(player, 2, ["boost"], fps);
    assert.equal(player.stunt.boost, 0);
    assert.equal(player.stunt.boosting, false);
    drive(player, 0.1, [], fps);
    assert.equal(player.stunt.boost, 0);
    drive(player, 6, [], fps);
    assert.equal(player.stunt.boost, 100);
  }
});

test("the joystick matches the keyboard and permits partial throttle", () => {
  const stick = car();
  const keys = car();
  drive(stick, 1, [], 24, { throttle: 1, steering: -1 });
  drive(keys, 1, ["forward", "right"], 120);
  assert.deepEqual(stick, keys);
  drive(stick, 1, [], 60, { throttle: 0.5, steering: 0 });
  assert.ok(Math.abs(stick.speed - keys.speed / 2) < 0.01);
});

test("handbrake swings the rear axle out, then the car recovers and scores", () => {
  const player = car();
  drive(player, 1, ["forward"]);
  drive(player, 0.3, ["forward", "right", "brake"]);
  assert.ok(player.slip < -0.5);
  drive(player, 1, ["brake"]);
  assert.equal(player.speed, 0);
  assert.ok(Math.abs(player.slip) < 0.01);
  assert.ok(player.stunt.points > 0);
  assert.match(player.stunt.message, /^Drift/);
});

test("a second neutral tap adds height, with two jumps allowed until landing", () => {
  const player = car();
  const state = player.stunt;
  queueJump(state);
  queueJump(state);
  drive(player, 0.3);
  assert.equal(state.jumps, 1);
  queueJump(state);
  drive(player, 0.1);
  assert.equal(state.trick, "Double jump");
  queueJump(state);
  drive(player, 0.3, ["left"]);
  assert.equal(state.jumps, 2);
  assert.equal(state.trick, "Double jump");
  assert.ok(state.height > 2);
  drive(player, 1);
  assert.equal(state.height, 0);
  assert.equal(state.points, 175);
  assert.equal(state.jumps, 0);
  queueJump(state);
  drive(player, 0.1);
  assert.equal(state.jumps, 1);
});

test("the second directional jump dodges in local coordinates and spins the body", () => {
  for (const [direction, trick, axis, sign] of [
    ["forward", "Front flip", "pitch", 1],
    ["back", "Backflip", "pitch", -1],
    ["left", "Side flip", "roll", -1],
    ["right", "Side flip", "roll", 1],
  ]) {
    const player = car();
    player.yaw = Math.PI / 2;
    const state = player.stunt;
    queueJump(state);
    drive(player, 0.2);
    queueJump(state);
    drive(player, 0.2, [direction]);
    assert.equal(state.trick, trick);
    assert.ok(state[axis] * sign > 1);
    assert.ok((axis === "pitch" ? player.x : player.z) * sign > 0.9);
    drive(player, 1);
    assert.equal(state.points, 350);
    assert.equal(
      Math.abs(state.pitch) + Math.abs(state.roll) + state.height,
      0,
    );
  }
});

test("air steering rotates the nose without steering the trajectory until thrust", () => {
  const player = car();
  drive(player, 0.5, ["forward"]);
  queueJump(player.stunt);
  drive(player, 0.1);
  drive(player, 0.3, ["right"]);
  assert.ok(player.yaw < -0.6);
  assert.equal(player.x, 0);
  drive(player, 0.2, ["boost"]);
  assert.ok(player.x < -0.1);
});

test("powered ascent coasts into a bounded apex and a manual roll lands level", () => {
  const player = car();
  const state = player.stunt;
  queueJump(state);
  let peak = 0;
  for (let i = 0; i < 170; i++) {
    drive(player, 1 / 60, ["back", "boost"]);
    peak = Math.max(peak, state.height);
  }
  assert.ok(peak > 3 && peak < 6);
  drive(player, 3);
  assert.equal(state.height, 0);
  queueJump(state);
  drive(player, 0.75, ["left", "brake"]);
  assert.equal(state.trick, "Air roll");
  assert.ok(state.roll < -2 * Math.PI);
  drive(player, 0.5);
  assert.equal(state.roll, 0);
  assert.equal(state.height, 0);
});

test("driving through a ramp still arms the barrel roll", () => {
  const player = car();
  player.z = STRIP.start;
  player.yaw = Math.PI;
  drive(player, 2.8, ["forward", "brake"]);
  assert.equal(player.stunt.trick, "Barrel roll");
  assert.equal(player.stunt.points, 350);
  assert.equal(player.stunt.height, 0);
});

test("boost cannot tunnel through thin walls, even mid-jump on slow frames", () => {
  for (const airborne of [false, true]) {
    const player = car();
    player.speed = 16.5;
    if (airborne) queueJump(player.stunt);
    const wall = (_, z, night) => !night || z < 4 || z > 4.15;
    for (let i = 0; i < 6; i++)
      stepCar(player, new Set(["boost"]), 0.1, undefined, true, wall);
    assert.ok(player.z < 4 && player.z > 3.8);
    if (airborne) assert.ok(player.stunt.height > 0);
  }
});
