import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceGait,
  DRIVER_SCALE,
  EYE_HEIGHT,
  freshGait,
  RUN_SPEED,
  RUN_STEP,
  SHIN,
  STEP_LENGTH,
  stridePose,
  THIGH,
  WALK_SPEED,
} from "../src/lib/data/world-gait.ts";
import { boarding } from "../src/lib/data/world-opening.ts";

function near(actual, expected, tolerance = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) < tolerance,
    `${actual} should be near ${expected}`,
  );
}

// Reconstruct the sole from the same two bone rotations used by the mesh.
function sole(hip, { thigh, knee, ankle }) {
  return {
    pitch: thigh + knee + ankle,
    y:
      (hip - THIGH * Math.cos(thigh) - SHIN * Math.cos(thigh + knee) - 0.066) *
      DRIVER_SCALE,
    z:
      (-THIGH * Math.sin(thigh) - SHIN * Math.sin(thigh + knee)) * DRIVER_SCALE,
  };
}

test("the standing driver fits the coupe and the view sits below the top of the head", () => {
  const height = 1.22 * DRIVER_SCALE;
  const carLength = 2.505 * 0.76;
  assert.ok(height / carLength > 0.38 && height / carLength < 0.44);
  assert.ok(EYE_HEIGHT > height * 0.87 && EYE_HEIGHT < height * 0.93);
  const pose = stridePose(freshGait());
  for (const foot of [pose.left, pose.right]) near(sole(pose.hip, foot).y, 0);
});

test("each planted sole stays flat and still as the hips travel in either direction", () => {
  for (const run of [0, 1]) {
    const step = run ? RUN_STEP : STEP_LENGTH;
    for (const side of ["left", "right"]) {
      for (let n = -100; n <= 100; n++) {
        const phase = ((run ? 0.11 : 0.25) * n) / 100;
        const walk = (phase * 2 + (side === "left" ? 1 : 0)) * Math.PI;
        const pose = stridePose({ ...freshGait(), walk, pace: 1, run });
        const foot = sole(pose.hip, pose[side]);
        near(foot.y, 0);
        near(foot.pitch, 0);
        near(foot.z + phase * 2 * step, 0);
      }
    }
  }
});

test("neither shoe clips the ground or snaps at the swing midpoint", () => {
  for (const run of [0, 0.5, 1]) {
    let previous;
    for (let i = -200; i <= 200; i++) {
      const pose = stridePose({
        ...freshGait(),
        pace: 1,
        run,
        walk: (i * Math.PI) / 200,
      });
      for (const side of ["left", "right"]) {
        const foot = sole(pose.hip, pose[side]);
        assert.ok(foot.y >= -1e-6);
        if (previous) {
          const before = sole(previous.hip, previous[side]);
          assert.ok(Math.abs(foot.pitch - before.pitch) < 0.025);
          assert.ok(Math.abs(pose.hip - previous.hip) < 0.002);
        }
      }
      previous = pose;
    }
  }
});

test("travel, reverse and collisions drive the same gait at phone and desktop frame rates", () => {
  for (const fps of [24, 60, 120]) {
    for (const [speed, step, run] of [
      [WALK_SPEED, STEP_LENGTH, 0],
      [RUN_SPEED, RUN_STEP, 1],
    ]) {
      const m = { ...freshGait(), pace: 1, run };
      for (let i = 0; i < fps; i++) advanceGait(m, speed / fps, 0, 1 / fps);
      near(m.walk, ((Math.PI * speed) / step) % (Math.PI * 2));
      for (let i = 0; i < fps; i++) advanceGait(m, -speed / fps, 0, 1 / fps);
      near(Math.cos(m.walk), 1);
      advanceGait(m, speed / fps, 0, 1 / fps);
      const stopped = m.walk;
      advanceGait(m, 0, 0, 1 / fps);
      near(m.walk, stopped);
      for (let i = 0; i < fps; i++) advanceGait(m, 0, 0, 1 / fps);
      assert.deepEqual(m, freshGait());
    }
  }
});

test("scroll covers six steps, stops by the handle, then brings one foot in at a time", () => {
  const start = boarding(0);
  const door = boarding(0.405);
  near(Math.hypot(door.x - start.x, door.z - start.z), 6 * STEP_LENGTH);
  near(door.walk, 6 * Math.PI);
  near(door.pace, 0);
  near(door.reach, 1);
  near(door.door, 0);
  near(boarding(0.5).x, door.x);
  const pose = stridePose({ ...freshGait(), ...boarding(0.65) });
  near(sole(pose.hip, pose.left).y, 0);
  assert.ok(sole(pose.hip, pose.right).y > 0.14);
});
