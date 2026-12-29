import { FIXED_AIRPORT_OBSTACLES } from "./airport.ts";
import {
  canWalk,
  GLASSWORKS,
  insideBuilding,
  islandAt,
  NIGHT_MARKET,
  WORLD_EXHIBITS,
  WORLD_TOWERS,
} from "./developer-world.ts";
import {
  AIRPORT,
  CAPE,
  CITY_SCENE,
  GARAGE,
  inCanal,
  SKY_PARK,
} from "./world-city.ts";
import { CAPE_PINES, GROVES } from "./world-groves.ts";
import { RAMPS } from "./world-motorsport.ts";
import type { ParkedCar } from "./world-walking.ts";

type Site = Pick<ParkedCar, "x" | "z">;
type Obstacle = ParkedCar & { width: number; depth: number };
const ROTOR = 3.45;

// Index only the nearby hazards. The landing probe also runs while hovering
// over dense streets, so it must not scan the whole city every physics step.
const hazards = new Map<number, Obstacle[]>();
const cell = (v: number) => Math.floor(v / 8);
function add(o: Obstacle) {
  const reach = ROTOR + Math.hypot(o.width, o.depth) / 2;
  for (let i = cell(o.x - reach); i <= cell(o.x + reach); i++) {
    for (let j = cell(o.z - reach); j <= cell(o.z + reach); j++) {
      const key = i * 128 + j;
      const list = hazards.get(key) ?? [];
      list.push(o);
      hazards.set(key, list);
    }
  }
}
function upright(x: number, z: number, width: number, depth = width) {
  add({ x, z, width, depth, yaw: 0 });
}
// Drivers can pass beneath the roof span, aircraft cannot descend through it.
add(SKY_PARK);
for (const b of CITY_SCENE.buildings) add(b);
for (const tree of CITY_SCENE.trees) upright(tree.x, tree.z, tree.size * 0.43);
for (const light of CITY_SCENE.lights) upright(light.x, light.z, 0.32);
for (const [x, z] of GROVES) if (Math.hypot(x, z) >= 10) upright(x, z, 0.6);
for (const [x, z] of CAPE_PINES) upright(CAPE.x + x, CAPE.z + z, 1.3);
for (const [x, z, width, , depth] of WORLD_TOWERS) upright(x, z, width, depth);
for (const o of FIXED_AIRPORT_OBSTACLES)
  add({ ...o, x: AIRPORT.x + o.x, z: AIRPORT.z + o.z });
add(GLASSWORKS);
add(NIGHT_MARKET);
upright(CAPE.x - 6, CAPE.z, 2.8);
upright(GARAGE.x, GARAGE.z, 7.1, 6.2);
upright(0, 7, 0.95);
upright(-11.5, -35, 2.8);
upright(-8.4, -42.3, 2.8);
upright(13.2, -37.2, 2.8);
upright(6.2, -37.3, 1.8);

export function clearColumn({ x, z }: Site) {
  return !hazards
    .get(cell(x) * 128 + cell(z))
    ?.some((o) => insideBuilding(x, z, o, ROTOR));
}

function unobstructed(x: number, z: number, car?: ParkedCar | null) {
  // Reserve space for night-only scenery even if the player changes the
  // theme on foot. A parked car can be right beside the original helipad.
  return (
    canWalk(x, z, true, null) &&
    !(car && insideBuilding(x, z, { ...car, width: 1.1, depth: 2 })) &&
    !WORLD_EXHIBITS.some(
      ({ position: [a, , b] }) => Math.hypot(x - a, z - b) < 0.95,
    ) &&
    !RAMPS.some((r) => Math.hypot(x - r.x, z - r.z) < 1.6)
  );
}

// Both skids must be supported by the same island. The rotor and tail
// can extend beyond a shore, but never through a tower or hangar.
export function helicopterExit(p: ParkedCar, car?: ParkedCar | null) {
  const cos = Math.cos(p.yaw),
    sin = Math.sin(p.yaw);
  for (const side of [-1, 1]) {
    const x = p.x + side * 1.48 * cos + 0.42 * sin;
    const z = p.z - side * 1.48 * sin + 0.42 * cos;
    if (
      islandAt(x, z) &&
      unobstructed(x, z, car) &&
      unobstructed(x + side * 0.42 * cos, z - side * 0.42 * sin, car)
    )
      return { x, z, yaw: p.yaw };
  }
  return null;
}

export function helicopterSite(p: ParkedCar, car?: ParkedCar | null) {
  const { x, z, yaw } = p;
  const island = islandAt(x, z);
  if (!island || (island.id === "city" && inCanal(x, z))) return "water";
  if (island.id === "airport" && z < AIRPORT.z + 2) return "runway";
  if (!clearColumn(p) || !unobstructed(x, z, car)) return "blocked";
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  for (const side of [-0.78, 0.78]) {
    for (const along of [-1.08, 0, 1.28]) {
      const a = x + side * cos + along * sin,
        b = z - side * sin + along * cos;
      if (islandAt(a, b) !== island) return "edge";
      if (!unobstructed(a, b, car)) return "blocked";
    }
  }
  return helicopterExit(p, car) ? "clear" : "edge";
}

export type LandingSite = ReturnType<typeof helicopterSite>;
