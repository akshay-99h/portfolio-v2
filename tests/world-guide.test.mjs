import assert from "node:assert/strict";
import test from "node:test";
import {
  CITY_APPROACH,
  canWalk,
  WORLD_START,
} from "../src/lib/data/developer-world.ts";
import { WORLD_DIRECTORY } from "../src/lib/data/world-directory.ts";
import { RUN_STEP, STEP_LENGTH } from "../src/lib/data/world-gait.ts";
import {
  finishGuide,
  planGuide,
  stepGuide,
} from "../src/lib/data/world-guide.ts";
import { boarding } from "../src/lib/data/world-opening.ts";
import { distance } from "../src/lib/data/world-path.ts";
import { walkingClearance } from "../src/lib/data/world-walking.ts";

const [x, z] = CITY_APPROACH[0];
const player = (start = { x, z, yaw: 0 }) => ({
  ...start,
  vehicle: "rover",
  parked: null,
  guideRoute: null,
  steering: 0,
  speed: 0,
});
function apply(p, command, night = false) {
  const plan = planGuide(p, command, night);
  assert.equal(plan.kind, "travel", `${command} ${plan.message}`);
  Object.assign(p, plan.pose);
  const messages = [];
  p.guideRoute = plan.route
    ? { ...plan.route, finish: (m) => messages.push(m) }
    : null;
  return messages;
}
function follow(p, night, dt = 0.05) {
  for (let i = 0; i < 6000 && p.guideRoute; i++) {
    const before = { ...p };
    stepGuide(p, dt, night);
    if (p.parked === before.parked)
      assert.ok(distance(before, p) <= dt * 10 + 1e-6, "No teleporting");
    assert.ok(
      walkingClearance(p.parked, night, canWalk)(p.x, p.z),
      "Stay on clear ground",
    );
  }
  assert.equal(p.guideRoute, null);
  assert.equal(p.speed, 0);
}
for (const night of [false, true]) {
  test(
    "Reach every map stop from the city and campus " +
      (night ? "at night" : "by day"),
    () => {
      const errors = [];
      for (const start of [undefined, WORLD_START]) {
        for (const place of WORLD_DIRECTORY) {
          const p = player(start);
          const messages = apply(p, `Drive to the ${place.name}`, night);
          follow(p, night, night ? 0.033 : 0.05);
          if (messages[0] !== `We’re at ${place.name}.`)
            errors.push({
              name: place.name,
              message: messages[0],
              x: p.x,
              z: p.z,
            });
        }
      }
      assert.deepEqual(errors, []);
    },
  );
}
test("Walk, turn and return to the parked car before driving", () => {
  const p = player();
  apply(p, "Could you walk forward 5 steps please?");
  follow(p, false);
  assert.ok(p.parked);
  assert.ok(Math.abs(p.z - z - 5 * STEP_LENGTH) < 0.001);
  apply(p, "turn right");
  follow(p, false);
  assert.ok(Math.abs(p.yaw + Math.PI / 2) < 0.001);
  const car = p.parked;
  const messages = apply(p, "drive to the airfield");
  assert.deepEqual(p.parked, car);
  stepGuide(p, 0.016, false);
  assert.ok(p.parked);
  follow(p, false);
  assert.equal(p.parked, null);
  assert.deepEqual(messages, ["We’re at Airport."]);
});
test("Stop and manual takeovers cancel immediately and never resume", () => {
  const p = player();
  const messages = apply(p, "take me to the arcade");
  for (let i = 0; i < 60; i++) stepGuide(p, 1 / 60, false);
  assert.ok(p.guideRoute);
  assert.equal(planGuide(p, "stop", false).kind, "stop");
  finishGuide(p);
  const stopped = { ...p };
  stepGuide(p, 0.05, false);
  finishGuide(p);
  assert.deepEqual(p, stopped);
  assert.equal(p.speed, 0);
  assert.equal(messages.length, 1);
});
test("Chat, unknown requests and impossible paths leave the current player untouched", () => {
  const p = player();
  const initial = { ...p };
  for (const prompt of [
    "help",
    "where am I?",
    "<script>garage</script>",
    "don’t drive to the airport",
    "walk forward 0",
    "move forward -2",
    "turn left then walk",
    "walk backwards 50 steps",
    "fly to the garage",
  ]) {
    assert.equal(planGuide(p, prompt, false).kind, "reply", prompt);
    assert.deepEqual(p, initial);
  }
  assert.match(planGuide(p, "places", false).message, /Arcade/);
  assert.match(planGuide(p, "go to roamline", false).message, /Workshop/);
});
test("A newly blocked path stops the driver before impact", () => {
  const p = player();
  const messages = apply(p, "drive forward 6");
  p.helicopter = { x: p.x, z: p.z + 4, yaw: 0 };
  for (let i = 0; i < 120 && p.guideRoute; i++) stepGuide(p, 0.033, false);
  assert.match(messages[0], /blocked/);
  assert.ok(p.z < z + 4);
  assert.equal(p.speed, 0);
});

test("From the opening scene Kai walks over, boards and drives to the airport", () => {
  const frame = boarding(0);
  const p = player({ x: x + frame.x, z: z + frame.z, yaw: frame.yaw });
  p.parked = { x, z, yaw: 0 };
  const messages = apply(p, "Hey Kai, could you drive me to the airport?");
  assert.ok(p.guideRoute.driveAfter);
  assert.ok(p.parked);
  follow(p, false, 1 / 60);
  assert.equal(p.parked, null);
  assert.deepEqual(messages, ["We’re at Airport."]);
});
test("A stroll follows multiple clear segments and spoken distances are understood", () => {
  const p = player();
  apply(p, "go for a walk");
  assert.ok(p.parked);
  assert.ok(p.guideRoute.path.length >= 2);
  follow(p, false);
  const start = { ...p };
  apply(p, "face south");
  follow(p, false);
  apply(p, "walk three steps forward");
  follow(p, false);
  assert.ok(Math.abs(distance(start, p) - 3 * STEP_LENGTH) < 0.001);
});

test("guide counts running and backward steps at the correct stride length", () => {
  const p = player();
  apply(p, "run forward 4 steps");
  follow(p, false);
  assert.ok(Math.abs(p.z - z - 4 * RUN_STEP) < 0.001);
  const from = p.z;
  apply(p, "walk back 2 steps");
  follow(p, false);
  assert.ok(Math.abs(p.z - from + 2 * STEP_LENGTH) < 0.001);
});
