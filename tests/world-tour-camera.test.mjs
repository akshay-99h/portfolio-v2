import assert from "node:assert/strict";
import test from "node:test";
import { Box3, PerspectiveCamera, Ray, Vector3 } from "three";
import {
  clearBoomFraction,
  STATION_WALL_DEPTH,
  STATION_WALL_OFFSET,
  WORLD_BUILDING_HEIGHTS,
  WORLD_BUILDING_WIDTHS,
  WORLD_STOPS,
  WORLD_TOUR,
} from "../src/lib/data/developer-world.ts";
import {
  WORLD_END_START,
  WORLD_LAUNCH_PORTION,
  worldWindow,
} from "../src/lib/data/world-opening.ts";
import { frameTour, TOUR_FOV } from "../src/lib/data/world-tour-camera.ts";

const stations = WORLD_STOPS.map(({ position: [x, y, z], id }) => {
  const height = WORLD_BUILDING_HEIGHTS[id] + 0.25;
  const bounds = new Box3().setFromCenterAndSize(
    new Vector3(x, y + height / 2, z + STATION_WALL_OFFSET),
    new Vector3(WORLD_BUILDING_WIDTHS[id], height, STATION_WALL_DEPTH),
  );
  return { id, bounds };
});

const sizes = [
  [1440, 900],
  [1280, 720],
  [1024, 768],
  [390, 844],
  [360, 800],
  [768, 1024],
  [820, 1180],
  [855, 920],
  [1200, 1000],
  [834, 1194],
  [600, 600],
  [844, 390],
];

test("the tour keeps the car and nearby project screens in view past the taller buildings", () => {
  for (const [width, height] of sizes) {
    const camera = new PerspectiveCamera(TOUR_FOV, width / height, 0.1, 320);
    const eye = new Vector3(),
      satellite = new Vector3(),
      targetLook = new Vector3();
    const rig = { eye, satellite, targetLook, tangent: new Vector3() };
    const ray = new Ray(),
      hit = new Vector3(),
      projected = new Vector3();
    const seen = new Set();
    function check(point, label) {
      projected.copy(point).project(camera);
      assert.ok(
        Math.max(
          Math.abs(projected.x),
          Math.abs(projected.y),
          Math.abs(projected.z),
        ) < 1,
        label,
      );
      assert.equal(clearBoomFraction(point, eye), 1, label);
      ray.origin.copy(point);
      ray.direction.subVectors(eye, point).normalize();
      for (const { id, bounds } of stations) {
        if (
          ray.intersectBox(bounds, hit) &&
          hit.distanceToSquared(point) < point.distanceToSquared(eye)
        )
          assert.fail(`${label} behind ${id}`);
      }
    }
    for (let i = 0; i <= 1000; i++) {
      const scroll = i / 1000;
      const introProgress = worldWindow(scroll, 0, WORLD_LAUNCH_PORTION);
      const tourProgress = worldWindow(
        scroll,
        WORLD_LAUNCH_PORTION,
        WORLD_END_START,
      );
      const closingProgress = worldWindow(scroll, WORLD_END_START, 1);
      frameTour(
        { introProgress, tourProgress, closingProgress },
        { width, height },
        rig,
      );
      camera.position.copy(eye);
      camera.lookAt(targetLook);
      camera.updateMatrixWorld();
      const label = `${width}×${height} at ${scroll}`;
      check(satellite, `Car ${label}`);
      if (introProgress < 1 || closingProgress > 0) continue;
      const chapter = WORLD_TOUR.findLast((entry) => entry.at <= tourProgress);
      const display = chapter?.preview;
      if (!display) continue;
      const [x, y, z] = display.position;
      if (Math.hypot(x - satellite.x, z - satellite.z) > 5.8) continue;
      seen.add(chapter.id);
      const center = new Vector3(x, y + (display.screenHeight ?? 1.12), z);
      check(center, `${chapter.id} ${label}`);
    }
    assert.equal(seen.size, WORLD_TOUR.filter((entry) => entry.preview).length);
  }
});
