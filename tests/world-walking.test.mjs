import assert from "node:assert/strict";
import test from "node:test";
import { canWalk, WORLD_START } from "../src/lib/data/developer-world.ts";
import {
  closeToCar,
  parkCar,
  stepWalk,
} from "../src/lib/data/world-walking.ts";

const person = () => ({
  x: 0,
  z: 0,
  yaw: 0,
  speed: 0,
  steering: 0,
  vehicle: "rover",
});
const clear = () => true;
function walk(
  player,
  actions,
  { seconds = 1, fps = 60, analog, parked, free = clear } = {},
) {
  const input = new Set(actions);
  for (let i = 0; i < Math.round(seconds * fps); i++)
    stepWalk(player, input, 1 / fps, analog, true, free, parked);
}

test("parking uses the driver's door and leaves a stable vehicle pose", () => {
  const player = {
    ...person(),
    x: 4,
    z: 2,
    yaw: Math.PI / 2,
    speed: 6,
    steering: 1,
    slip: 0.5,
  };
  const parked = parkCar(player, false, clear);
  assert.deepEqual(parked, { x: 4, z: 2, yaw: Math.PI / 2 });
  assert.equal(player.z, 2.95);
  assert.equal(player.x, 4);
  assert.equal(player.speed, 0);
  assert.equal(player.steering, 0);
  assert.equal(player.slip, 0);
  assert.equal(closeToCar(player, parked), true);
  walk(player, ["forward"], { parked, seconds: 3 });
  assert.equal(closeToCar(player, parked), false);
  assert.deepEqual(parked, { x: 4, z: 2, yaw: Math.PI / 2 });
});

test("an obstructed exit tries the other door without crossing a barrier", () => {
  const player = person();
  const wall = (x, _, night) => !night || x > -0.35 || x < -0.52;
  assert.ok(parkCar(player, true, wall));
  assert.equal(player.x, 0.95);
  const alley = person();
  assert.ok(parkCar(alley, false, (x) => Math.abs(x) < 0.4));
  assert.ok(Math.abs(alley.z) > 1);
  const trapped = { ...person(), speed: 4, steering: 1 };
  const original = { ...trapped };
  assert.equal(
    parkCar(trapped, false, () => false),
    null,
  );
  assert.deepEqual(trapped, original);
  assert.equal(parkCar({ ...person(), vehicle: "ship" }, false, clear), null);
});

test("entering the car requires an actual parked car within two units", () => {
  const parked = { x: 0, z: 5, yaw: 0 };
  assert.equal(closeToCar({ x: 0, z: 5 }, null), false);
  assert.equal(closeToCar({ x: 0, z: 3 }, parked), true);
  assert.equal(closeToCar({ x: 0.1, z: 3 }, parked), false);
});

test("walk, reverse, sprint, stop and turn in place work on keyboard and joystick", () => {
  const player = person();
  const mobile = person();
  walk(player, ["forward"], { fps: 120 });
  walk(mobile, [], { fps: 24, analog: { throttle: 1, steering: 0 } });
  assert.deepEqual(player, mobile);
  assert.ok(player.z > 0.75 && player.z < 0.82);
  const sprint = person();
  walk(sprint, ["forward", "boost"]);
  assert.ok(sprint.z > 1.8 && sprint.z < 2.16);
  assert.ok(sprint.z > 2 * player.z);
  const stop = sprint.z;
  walk(sprint, ["forward", "boost", "brake"]);
  assert.equal(sprint.z, stop);
  assert.equal(sprint.speed, 0);
  walk(sprint, ["back"]);
  assert.ok(sprint.speed < 0 && sprint.z < stop);
  walk(player, ["left"], { seconds: 0.5 });
  walk(mobile, [], { seconds: 0.5, analog: { throttle: 0, steering: 1 } });
  assert.deepEqual(player, mobile);
  assert.ok(player.yaw > 1.5);
  walk(player, ["forward"]);
  assert.ok(player.x > 0.75);
  walk(player, ["right"], { seconds: 0.5 });
  assert.ok(Math.abs(player.yaw) < 1e-8);
});

test("sprinting cannot pass through a parked car, including when rotated", () => {
  for (const yaw of [0, Math.PI / 3, Math.PI, 3.7]) {
    const player = { ...person(), yaw };
    const parked = parkCar(player, false, clear);
    player.yaw = yaw + Math.PI / 2;
    walk(player, ["forward", "boost"], { parked, fps: 10 });
    const across = player.x * Math.cos(yaw) - player.z * Math.sin(yaw);
    assert.ok(across <= -0.65);
    assert.ok(closeToCar(player, parked));
  }
});

test("sprinting respects thin barriers and moves along an unobstructed axis", () => {
  const player = { ...person(), yaw: Math.PI / 4 };
  const wall = (_, z, night) => !night || z < 1 || z > 1.08;
  walk(player, ["forward", "boost"], { free: wall, fps: 10, seconds: 2 });
  assert.ok(player.z < 1 && player.z > 0.95);
  assert.ok(player.x > 2);
});

test("the starting position allows exiting, walking beside the car and entering again", () => {
  for (const afterDark of [false, true]) {
    const player = { ...person(), ...WORLD_START };
    const parked = parkCar(player, afterDark, canWalk);
    assert.ok(parked);
    assert.ok(canWalk(player.x, player.z, afterDark));
    const input = new Set(["forward"]);
    for (let i = 0; i < 64; i++)
      stepWalk(player, input, 1 / 60, undefined, afterDark, canWalk, parked);
    assert.ok(parked.z - player.z > 0.75);
    assert.ok(closeToCar(player, parked));
  }
});
