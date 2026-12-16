export const WORLD_LAUNCH_PORTION = 0.34;
export const WORLD_END_START = 0.9;
export const BOARDING_END = 0.53;

export function boarding(progress: number) {
  const ease = (start: number, end: number) => {
    const t = worldWindow(progress, start, end);
    return t * t * (3 - 2 * t);
  };
  const approach = ease(0, 0.48);
  const seated = ease(0.49, 0.82);
  return {
    door: ease(0.345, 0.54) * (1 - ease(0.765, 0.98)),
    walk: approach * 6 * Math.PI,
    pace: Math.sin(Math.PI * approach),
    seated,
    x: -2.54 + 1.49 * approach + 0.876 * seated,
    z: -0.87 + 0.73 * approach + 0.06 * seated,
    yaw: 1.15 + 0.42 * approach - 1.57 * ease(0.47, 0.75),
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
