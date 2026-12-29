// Shared local coordinates keep parked vehicles and buildings aligned with collisions.
export const JET = { x: -6, z: 7.6, yaw: Math.PI + 0.21 };
export const HELICOPTER = { x: 5.5, z: 7.2, yaw: Math.PI - 0.35 };
export const TOWER = { x: -15, z: 7.8 };
export const HANGAR = { x: 15, z: 8.5 };

// The model origin is at the rotor or center of the fuselage. The tail
// extends farther aft than the nose, and the wings sweep back from center.
function footprint(
  { x, z, yaw }: { x: number; z: number; yaw: number },
  width: number,
  depth: number,
  aft: number,
) {
  return {
    x: x - Math.sin(yaw) * aft,
    z: z - Math.cos(yaw) * aft,
    yaw,
    width,
    depth,
  };
}

export function helicopterBody(pose: { x: number; z: number; yaw: number }) {
  return footprint(pose, 1.6, 5.53, 0.93);
}

export const FIXED_AIRPORT_OBSTACLES = [
  { ...TOWER, width: 2.3, depth: 2.3, yaw: 0 },
  { ...HANGAR, width: 7.2, depth: 5.6, yaw: 0 },
  footprint(JET, 1.46, 7.74, 0.13),
  footprint(JET, 7.98, 2.17, 0.39),
] as const;

export const AIRPORT_OBSTACLES = [
  ...FIXED_AIRPORT_OBSTACLES,
  helicopterBody(HELICOPTER),
] as const;
