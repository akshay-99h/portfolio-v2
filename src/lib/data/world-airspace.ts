// Use actual world-space paths so flocks show parallax when seen from the
// road, the bridge and the cockpit. These are visual details, not obstacles.
export const SEA_BIRDS = [
  { x: 1, z: -49, rx: 44, rz: 2.7, y: 7, phase: -0.25 },
  { x: -24, z: -10.8, rx: 12, rz: 1.35, y: 3.9, phase: 2.5 },
  { x: 12, z: 14.5, rx: 18, rz: 3.8, y: 4.8, phase: 0.7 },
  { x: 52, z: -39, rx: 25, rz: 11, y: 6.1, phase: 1.8 },
  { x: 67, z: -193, rx: 65, rz: 3.8, y: 9, phase: -1.03 },
];
export const FORMATION = [
  [0, 0],
  [-0.79, -0.79],
  [0.89, -0.67],
  [-1.4, -1.77],
  [1.65, -1.45],
  [-2.2, -2.5],
] as const;

export function seabird(
  t: number,
  flock: (typeof SEA_BIRDS)[number],
  i: number,
) {
  const [lateral, behind] = FORMATION[i];
  const angle = flock.phase + (t * 2.7) / flock.rx;
  const x = Math.sin(angle),
    z = Math.cos(angle);
  const yaw = Math.atan2(flock.rx * z, -flock.rz * x);
  const bank = Math.sin(t * 0.65 + i * 0.22) * 0.105 - Math.sin(angle) * 0.18;
  const u = lateral + 0.11 * Math.sin(t * 0.86 + i * 1.7);
  return {
    x: flock.x + x * flock.rx + Math.cos(yaw) * u + Math.sin(yaw) * behind,
    z: flock.z + z * flock.rz - Math.sin(yaw) * u + Math.cos(yaw) * behind,
    y: flock.y + 0.43 * Math.sin(t * 0.52 + flock.phase + i * 0.45) + 0.1 * i,
    yaw,
    bank,
  };
}

// A distant flight circles the archipelago high above either player vehicle.
export const SKY_ROUTE = {
  x: 45,
  z: -78,
  radius: 395,
  height: 72,
  speed: 0.027,
};
export function flyby(t: number) {
  const { x, z, radius, height, speed } = SKY_ROUTE;
  const phase = t * speed - 0.3;
  return {
    x: x + Math.sin(phase) * radius,
    z: z - Math.cos(phase) * radius,
    y: height,
    yaw: Math.PI / 2 - phase,
  };
}
