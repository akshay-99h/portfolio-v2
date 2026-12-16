import assert from "node:assert/strict";
import test from "node:test";
import { stepWorldDrive } from "../src/lib/data/developer-world.ts";
import {
  freshStunt,
  STRIP,
  startSprint,
  stepSprint,
  stepStunt,
  upshift,
} from "../src/lib/data/world-motorsport.ts";

const car = () => ({
  x: 0,
  z: STRIP.start,
  speed: 0,
  steering: 0,
  yaw: Math.PI,
  vehicle: "rover",
});

test("race starts on green and timing affects the result", () => {
  for (const fps of [24, 60, 120]) {
    for (const shift of [true, false]) {
      const race = startSprint();
      stepSprint(race, 2);
      upshift(race);
      assert.equal(race.gear, 1);
      assert.equal(race.distance, 0);
      for (let i = 0; i < 12 * fps && race.finish === null; i++) {
        stepSprint(race, 1 / fps);
        if (shift && race.revs >= 0.8) upshift(race);
      }
      assert.equal(race.won, shift);
      assert.equal(race.distance, STRIP.start - STRIP.finish);
      const finished = { ...race };
      upshift(race);
      stepSprint(race, 0.1);
      assert.deepEqual(race, finished);
    }
  }
});

test("each trick completes a single flight and scores once on landing", () => {
  for (const [name, turn, roll, score] of [
    ["Jump", 0, false, 100],
    ["Barrel roll", 0, true, 350],
    ["360 spin", 1, false, 350],
  ]) {
    const player = car();
    const stunt = freshStunt();
    let high = 0;
    for (let i = 0; i < 175; i++) {
      stepWorldDrive(player, new Set(["forward"]), 1 / 60);
      stepStunt(stunt, player, 1 / 60, turn, roll);
      high = Math.max(high, stunt.height);
    }
    assert.ok(high > 1);
    assert.equal(stunt.trick, name);
    assert.equal(stunt.points, score);
    assert.equal(stunt.height + stunt.roll + stunt.spin, 0);
  }
});

test("turning on the handbrake slides and regains grip while braking straight stops", () => {
  const player = car();
  player.speed = 6;
  for (let i = 0; i < 12; i++)
    stepWorldDrive(player, new Set(["forward", "right", "brake"]), 1 / 60);
  assert.ok(player.slip < -0.35);
  for (let i = 0; i < 90; i++)
    stepWorldDrive(player, new Set(["brake"]), 1 / 60);
  assert.equal(player.speed, 0);
  assert.ok(Math.abs(player.slip) < 0.001);
});
