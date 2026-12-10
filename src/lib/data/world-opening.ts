export const WORLD_LAUNCH_PORTION = 0.205;
export const WORLD_END_START = 0.865;
export const PACK_COMPLETE = 0.52;
export const DROP_START = 0.58;
export const DROP_HANDOFF = 0.76;
export const DROP_LAND = 0.94;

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
