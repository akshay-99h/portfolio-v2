import { STEP_LENGTH } from "./world-gait.ts";

export const WORLD_LAUNCH_PORTION = 0.34;
export const WORLD_END_START = 0.9;
export const BOARDING_END = 0.53;

export function boarding(progress: number) {
  const ease = (start: number, end: number) => {
    const t = worldWindow(progress, start, end);
    return t * t * (3 - 2 * t);
  };
  // Six steps on the forecourt. Follow the same path and foot phase in
  // either scroll direction, then plant both feet before reaching in.
  const approach = ease(0, 0.405);
  const distance = 6 * STEP_LENGTH * approach;
  const heading = Math.acos(1 / 3);
  const reach = ease(0.344, 0.405) * (1 - ease(0.413, 0.478));
  const seated = ease(0.53, 0.855);
  const across = ease(0.58, 0.85);
  return {
    door: ease(0.405, 0.565) * (1 - ease(0.81, 0.988)),
    walk: (Math.PI * distance) / STEP_LENGTH,
    pace: ease(0, 0.085) * (1 - ease(0.325, 0.405)),
    reach,
    seated,
    x: -2.54 + Math.sin(heading) * distance + 0.53 * across,
    z: -0.87 + Math.cos(heading) * distance + 0.1 * across,
    yaw:
      heading +
      (Math.PI / 2 - heading) * ease(0.335, 0.405) -
      (Math.PI / 2) * ease(0.5, 0.725),
  };
}

export const WORLD_MODULES = [-1, 0, 1].flatMap((x) =>
  [-1, 0, 1].flatMap((y) =>
    [-1, 0, 1].map((z) => ({
      x,
      y,
      z,
      signal: x === 1 && y === -1 && z === 1,
    })),
  ),
);

export function worldWindow(value: number, start: number, end: number) {
  return Math.min(1, Math.max(0, (value - start) / (end - start)));
}

// Use the actual window height. A mobile browser can reveal more than the
// small viewport height as its address bar slides away during a scroll.
export function storyProgress(
  sectionTop: number,
  height: number,
  viewport: number,
) {
  const distance = height - viewport;
  if (distance <= 0) return 0;
  if (distance + sectionTop <= 1) return 1; // rounding at fractional pixel ratios
  return worldWindow(-sectionTop, 0, distance);
}

// Recalculate from a fraction after rotation or resize. Leave a little runway
// above the handoff so returning to the tour never immediately re-enters play.
export function storyReturnOffset(
  progress: number,
  height: number,
  viewport: number,
) {
  const distance = Math.max(0, height - viewport);
  return Math.max(0, Math.min(progress * distance, distance - 92));
}
