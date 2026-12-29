import assert from "node:assert/strict";
import test from "node:test";
import {
  crown,
  palm,
  planterSlab,
} from "../src/components/gl/scenes/city-planting.ts";
import {
  canWalk,
  insideBuilding,
  QUAY_BUILDINGS,
} from "../src/lib/data/developer-world.ts";
import {
  FORMATION,
  flyby,
  SEA_BIRDS,
  SKY_ROUTE,
  seabird,
} from "../src/lib/data/world-airspace.ts";
import { CITY_SCENE, SKY_PARK } from "../src/lib/data/world-city.ts";
import { CEILING, FLIGHT_LIMITS } from "../src/lib/data/world-flight.ts";
import { developGardens } from "../src/lib/data/world-gardens.ts";
import { clearColumn } from "../src/lib/data/world-landing.ts";

test("the sky park sits on three towers with passages below and a protected flight column", () => {
  const towers = CITY_SCENE.buildings
    .filter((b) => b.skyPark)
    .sort((a, b) => a.x - b.x);
  assert.equal(towers.length, 3);
  for (const tower of towers) {
    assert.equal(tower.height, SKY_PARK.height);
    assert.ok(insideBuilding(tower.x, tower.z, SKY_PARK));
    assert.equal(canWalk(tower.x, tower.z, false), false);
  }
  for (let i = 1; i < towers.length; i++) {
    const x = (towers[i - 1].x + towers[i].x) / 2,
      z = SKY_PARK.z;
    assert.equal(canWalk(x, z, true), true);
    assert.equal(clearColumn({ x, z }), false);
  }
  for (const edge of [-1, 1]) {
    const x =
      SKY_PARK.x + edge * SKY_PARK.width * 0.49 * Math.cos(SKY_PARK.yaw);
    const z =
      SKY_PARK.z - edge * SKY_PARK.width * 0.49 * Math.sin(SKY_PARK.yaw);
    assert.equal(clearColumn({ x, z }), false);
  }
});

test("terrace, crown and palm geometry stays below the respective island flight floors", () => {
  const heights = { trim: 0.5, bulbs: 0.5 };
  for (const [key, make] of Object.entries({
    palms: palm,
    foliage: crown,
    decks: planterSlab,
  })) {
    const geo = make();
    geo.computeBoundingBox();
    assert.ok(geo.boundingBox.max.y > 0 && geo.boundingBox.max.y <= 1.05);
    heights[key] = geo.boundingBox.max.y;
    geo.dispose();
  }
  for (const [buildings, trees, limit] of [
    [CITY_SCENE.buildings, CITY_SCENE.trees, 17],
    [QUAY_BUILDINGS, [], 13],
  ]) {
    const plots = developGardens(buildings, trees);
    for (const [kind, parts] of Object.entries(plots)) {
      assert.ok(parts.length > 0);
      for (const [x, y, z, w, h, d, yaw] of parts) {
        assert.ok([x, y, z, w, h, d, yaw].every(Number.isFinite));
        assert.ok(w > 0 && h > 0 && d > 0);
        assert.ok(
          y + heights[kind] * h < limit - 0.45,
          `${kind} at ${x}, ${z}`,
        );
      }
    }
  }
});

test("airliner clears the flight envelope and coastal flocks stay outside quay towers", () => {
  const { left, right, top, bottom } = FLIGHT_LIMITS;
  for (let i = 0; i < 720; i++) {
    const angle = (i * Math.PI) / 360;
    const jet = flyby(angle / SKY_ROUTE.speed);
    assert.ok(jet.y > CEILING + 10);
    assert.ok(jet.x < left || jet.x > right || jet.z < top || jet.z > bottom);
    for (const flock of SEA_BIRDS)
      for (let j = 0; j < FORMATION.length; j++) {
        const p = seabird((angle * flock.rx) / 2.7, flock, j);
        assert.ok(p.y > 3 && Number.isFinite(p.yaw));
        assert.ok(
          !QUAY_BUILDINGS.some((tower) =>
            insideBuilding(p.x, p.z, tower, 0.55),
          ),
        );
      }
  }
});
