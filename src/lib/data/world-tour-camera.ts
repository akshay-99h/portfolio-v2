import { CatmullRomCurve3, MathUtils, Vector3 } from "three";
import {
  CITY_APPROACH,
  WORLD_START,
  WORLD_TOUR,
  WORLD_TOUR_PATH,
} from "./developer-world.ts";
import { SKY_PARK } from "./world-city.ts";
import { BOARDING_END } from "./world-opening.ts";

export const TOUR_FOV = 42;
const JOURNEY = new CatmullRomCurve3(
  WORLD_TOUR_PATH.map(([x, z]) => new Vector3(x, 0.49, z)),
);
JOURNEY.arcLengthDivisions = 800;
const CAUSEWAY = new CatmullRomCurve3(
  CITY_APPROACH.map(([x, z]) => new Vector3(x, 0.505, z)),
);
export const STARTING_CAR = CAUSEWAY.getPointAt(0);
CAUSEWAY.arcLengthDivisions = 800;

type CameraRig = {
  satellite: Vector3;
  targetLook: Vector3;
  eye: Vector3;
  tangent: Vector3;
};

// Write into the same buffers each frame. The tour, its reverse and the
// final handoff share a single path independent of scroll speed.
export function frameTour(
  current: {
    introProgress: number;
    tourProgress: number;
    closingProgress: number;
  },
  size: { width: number; height: number },
  { satellite, targetLook, eye, tangent }: CameraRig,
) {
  const aspect = size.width / Math.max(size.height, 1);
  const progress = current.tourProgress;
  JOURNEY.getPointAt(progress, satellite);
  JOURNEY.getTangentAt(progress, tangent);
  const driveProgress = MathUtils.smoothstep(
    current.introProgress,
    BOARDING_END,
    1,
  );
  // Give the waterfront turn more scroll travel without stopping the car or
  // changing the boarding and handoff points. This curve stays monotonic.
  const approach =
    driveProgress +
    0.16 * (driveProgress - MathUtils.smoothstep(driveProgress, 0.44, 0.8));
  if (current.introProgress < 1) {
    CAUSEWAY.getPointAt(approach, satellite);
    CAUSEWAY.getTangentAt(approach, tangent);
  }

  let facing = Math.atan2(tangent.x, tangent.z);

  const wide = Math.min(1, Math.max(0, (aspect - 0.9) / 0.55));
  const opening = Math.max(0, 1 - progress * 12);
  const turn = Math.sin(progress * Math.PI * 1.7);
  const basin = Math.exp(-(((progress - 0.37) / 0.115) ** 2));
  const coastApproach = Math.min(1, Math.max(0, (progress - 0.79) / 0.19));
  const elevation = coastApproach ** 2 * (3 - 2 * coastApproach);
  const lift =
    4.15 + opening * 3.85 + wide * 0.8 + elevation * 2.5 + basin * 1.9;
  const behind =
    5.05 +
    opening * 3.1 +
    Math.max(0, 0.85 - aspect) * 4.5 +
    basin * 2.2 -
    elevation * 2.9;
  const right = 3.15 + turn * 1.5 + elevation * 4.7 + opening * 1.1;
  const compact = size.width <= 720 || aspect <= 0.8;
  const chapter = WORLD_TOUR.findLast(({ at }) => progress >= at);
  const display = chapter && "preview" in chapter ? chapter.preview : null;
  const distance = display
    ? Math.hypot(
        display.position[0] - satellite.x,
        display.position[2] - satellite.z,
      )
    : 0;
  // Keep the screen framed on approach, then release the camera as the rover drives on.
  const framing = display ? 1 - MathUtils.smoothstep(distance, 5.8, 10.5) : 0;
  const blend = framing * 0.52;
  const pullBack = framing * Math.max(0, distance - 2.7) * 0.24;
  const focusX = ((display?.position[0] ?? satellite.x) - satellite.x) * blend;
  const focusZ = ((display?.position[2] ?? satellite.z) - satellite.z) * blend;
  const frameX = 0.38 + wide * (2.5 + opening * 0.75);
  targetLook.set(
    satellite.x +
      focusX -
      frameX * MathUtils.lerp(1, compact ? 0.04 : 0.46, framing),
    MathUtils.lerp(
      0.66 + (1 - wide) * (0.54 * opening),
      compact ? 0.84 : 1.02,
      framing,
    ),
    satellite.z + focusZ - MathUtils.lerp(0.72, 0.15, framing),
  );
  eye.set(
    satellite.x + right + focusX * 0.83,
    lift + framing * 0.16 + pullBack * 0.49,
    satellite.z + behind + focusZ * 0.83 + pullBack,
  );
  if (current.introProgress < 1) {
    const walk = MathUtils.smoothstep(
      current.introProgress,
      0,
      BOARDING_END * 0.67,
    );
    const portrait = aspect <= 1.12 || size.width <= 720;
    const depart = MathUtils.smoothstep(approach, 0, 0.16);
    const cross = MathUtils.smoothstep(approach, 0.68, 1);
    const orbit =
      MathUtils.lerp(portrait ? -1.08 : -0.61, -0.77, walk) -
      depart * 2.26 +
      cross * 2.98;
    // Keep the whole approach in frame on tablets as well as phones.
    // The near shoulder and the opposite bumper set the horizontal bounds.
    const zoom =
      MathUtils.lerp(
        Math.max(portrait ? 5.8 : 5.12, (portrait ? 5.12 : 7.75) / aspect),
        Math.max(3.08, 3.85 / aspect),
        walk,
      ) +
      depart * 4;
    const pan =
      (1 - walk) * (portrait ? 0.7 : 1.21) +
      (portrait ? 0.17 : 0.36) * (1 - depart);
    const lookX = satellite.x - pan * Math.cos(0.72);
    const lookZ = satellite.z - pan * Math.sin(0.72);
    const drive = 1 - cross;
    targetLook.lerp(
      tangent.set(
        lookX,
        0.57 +
          (portrait ? Math.min(0.95, 0.48 / aspect) : 0) * (1 - walk) +
          0.35 * depart,
        lookZ,
      ),
      drive,
    );
    eye.lerp(
      tangent.set(
        lookX + Math.sin(orbit) * zoom,
        1.52 + 0.36 * (1 - walk) + 4.1 * depart,
        lookZ + Math.cos(orbit) * zoom,
      ),
      drive,
    );
  }
  // Keep the bridge flyby between the two waterfront blocks. On campus
  // follow the lane more closely so roofs stay below the sightline.
  if (current.introProgress < 1) {
    const bridge =
      MathUtils.smoothstep(satellite.z, -39, -30) *
      (1 - MathUtils.smoothstep(satellite.z, -13, -6));
    eye.x = MathUtils.lerp(eye.x, satellite.x, bridge * 0.58);
    // As the road leaves the city, arc out over the water. Keep the car low
    // in the frame with the garden deck behind it, then rise over the islands.
    const enter = MathUtils.smoothstep(satellite.z, -61, -45);
    const release = MathUtils.smoothstep(satellite.z, -43, -27);
    const dolly = MathUtils.smoothstep(satellite.z, -80, -61);
    if (dolly > 0 && release < 1) {
      const dx = eye.x - satellite.x,
        dz = eye.z - satellite.z;
      // Unwrap the bearing only on entry to avoid a second orbit on exit.
      const from = Math.atan2(dx, dz) + Math.PI * 2;
      const towards = Math.atan2(
        satellite.x - SKY_PARK.x - 1.1,
        satellite.z - SKY_PARK.z,
      );
      const arc = MathUtils.lerp(from, towards, enter);
      const original = Math.hypot(dx, dz);
      const close = MathUtils.lerp(original, Math.min(original, 8.2), dolly);
      const range = MathUtils.lerp(
        close,
        MathUtils.clamp(11 / aspect, 10.8, 24),
        MathUtils.smoothstep(enter, 0.34, 1),
      );
      eye.x = MathUtils.lerp(
        satellite.x + Math.sin(arc) * range,
        eye.x,
        release,
      );
      eye.z = MathUtils.lerp(
        satellite.z + Math.cos(arc) * range,
        eye.z,
        release,
      );
      eye.y = MathUtils.lerp(
        eye.y,
        0.46 + range * 0.196,
        enter * (1 - release),
      );
      targetLook.y = MathUtils.lerp(
        targetLook.y,
        0.46 + range * 0.22,
        enter * (1 - release),
      );
    }
  } else {
    const streets =
      MathUtils.smoothstep(progress, 0.13, 0.245) *
      (1 - MathUtils.smoothstep(progress, 0.855, 0.92));
    eye.z = MathUtils.lerp(eye.z, satellite.z, streets * 0.66);
  }
  if (progress > 0) {
    // Fit the car and the active display into the same shot. Moving along
    // the camera axis preserves the street-level angle across aspect ratios.
    const dx = eye.x - targetLook.x,
      dy = eye.y - targetLook.y,
      dz = eye.z - targetLook.z;
    const range = Math.hypot(dx, dy, dz),
      horizontal = Math.hypot(dx, dz);
    const span = Math.tan(MathUtils.degToRad(TOUR_FOV / 2)) * 0.92;
    const frameDistance = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
    ) => {
      const px = x - targetLook.x,
        py = y - targetLook.y,
        pz = z - targetLook.z;
      const across = (px * dz - pz * dx) / horizontal;
      const along = (px * dx + pz * dz) / horizontal;
      const vertical = (py * horizontal - along * dy) / range;
      const depth = (along * horizontal + py * dy) / range;
      return (
        depth +
        Math.max(
          (Math.abs(across) + w) / (span * aspect),
          (Math.abs(vertical) + h) / span,
        )
      );
    };
    const car = frameDistance(
      satellite.x,
      satellite.y,
      satellite.z,
      0.87,
      0.68,
    );
    let required = Math.max(range, car);
    if (display && framing > 0) {
      const [x, y, z] = display.position;
      const screen = frameDistance(
        x,
        y + ("screenHeight" in display ? display.screenHeight : 1.12),
        z,
        0.96,
        0.63,
      );
      required = Math.max(required, MathUtils.lerp(required, screen, framing));
    }
    eye.lerp(targetLook, 1 - required / range);
  }
  const climb = MathUtils.smoothstep(current.closingProgress, 0, 1);
  if (climb) {
    const distance = Math.max(3.96, 2.35 / aspect);
    const height = 0.82 + Math.sin(WORLD_START.pitch) * distance;
    eye.lerp(
      tangent.set(
        satellite.x + 0.68 - distance * Math.cos(WORLD_START.pitch),
        height,
        satellite.z,
      ),
      climb,
    );
    eye.y += Math.sin(climb * Math.PI) * 5;
    targetLook.lerp(tangent.set(satellite.x + 0.68, 0.82, satellite.z), climb);
    facing = MathUtils.lerp(facing, Math.PI / 2, climb);
  }
  return facing;
}
