import {
  canWalk,
  groundFor,
  HELIPAD,
  type WorldDrivePose,
} from "./developer-world.ts";
import { AIRPORT } from "./world-city.ts";
import {
  type Aircraft,
  aircraftHome,
  createFlight,
  type Flight,
} from "./world-flight.ts";
import { WALK_SPEED } from "./world-gait.ts";
import { helicopterExit } from "./world-landing.ts";
import { type ParkedCar, walkingClearance } from "./world-walking.ts";

type Point = { x: number; z: number; helicopter?: ParkedCar };
export type Pilot = Flight & { exit: ParkedCar };
export type WalkRoute = { kind: Aircraft; path: Point[] };
type Traveler = WorldDrivePose &
  Point & {
    parked: ParkedCar | null;
    flight: Pilot | null;
    walkRoute: WalkRoute | null;
  };

export function onAirfield({ x, z }: Point) {
  return Math.abs(x - AIRPORT.x) <= 25 && Math.abs(z - AIRPORT.z) <= 14;
}

function stand(point: Point, kind: Aircraft) {
  return kind === "helicopter" && point.helicopter
    ? point.helicopter
    : aircraftHome(kind);
}

// Walking up to the wingtip or tail does not reach the cockpit.
function atCabin(point: Point, home: ParkedCar, kind: Aircraft, margin = 0) {
  const forward = kind === "jet" ? 2.25 : 0.65;
  const x = home.x + Math.sin(home.yaw) * forward;
  const z = home.z + Math.cos(home.yaw) * forward;
  return (
    Math.hypot(point.x - x, point.z - z) <=
    (kind === "jet" ? 3.15 : 2.75) - margin
  );
}

export function nearbyAircraft(point: Point): Aircraft | null {
  if (atCabin(point, stand(point, "jet"), "jet")) return "jet";
  if (atCabin(point, stand(point, "helicopter"), "helicopter"))
    return "helicopter";
  return null;
}

export function boardAircraft(player: Traveler, kind: Aircraft) {
  if (
    !player.parked ||
    player.vehicle !== "rover" ||
    player.flight ||
    !atCabin(player, stand(player, kind), kind)
  )
    return false;
  // Keep the exact clear spot the pilot boarded from. The car stays put.
  const { x, z, yaw } = player;
  player.flight = { ...createFlight(kind), exit: { x, z, yaw: yaw + Math.PI } };
  player.walkRoute = null;
  Object.assign(player, stand(player, kind), {
    vehicle: kind,
    speed: 0,
    steering: 0,
    slip: 0,
  });
  return true;
}

export function leaveAircraft(player: Traveler) {
  if (player.flight?.phase !== "parked") return false;
  const { kind, exit } = player.flight;
  let door = exit;
  if (kind === "helicopter") {
    const { x, z, yaw } = player;
    const landed = { x, z, yaw };
    // A round trip to the same stand can reuse the original exit. A field
    // landing or an assisted return from a different island needs a new one.
    if (
      !atCabin(exit, landed, kind) ||
      !canWalk(exit.x, exit.z, true, landed)
    ) {
      const side = helicopterExit(landed, player.parked);
      if (!side) return false;
      door = side;
    }
    player.helicopter =
      x === HELIPAD.x && z === HELIPAD.z && yaw === HELIPAD.yaw
        ? undefined
        : landed;
  }
  Object.assign(player, door, {
    vehicle: "rover",
    flight: null,
    speed: 0,
    steering: 0,
    slip: 0,
  });
  return true;
}

// An optional tap-to-walk route for the apron. Use the same solid surfaces
// as manual walking, including the car, and only search on a destination tap.
export function routeToAircraft(
  player: Traveler,
  kind: Aircraft,
  night: boolean,
): WalkRoute | null {
  if (!player.parked || player.vehicle !== "rover" || !onAirfield(player))
    return null;
  const home = stand(player, kind);
  if (!onAirfield(home)) return null;
  const clear = walkingClearance(player.parked, night, groundFor(player));
  const open = (a: Point, b: Point) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.14);
    for (let i = 1; i <= n; i++)
      if (!clear(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n))
        return false;
    return true;
  };
  type Node = Point & { previous: Node | null };
  const queue: Node[] = [{ x: player.x, z: player.z, previous: null }];
  const seen = new Set([0]);
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i];
    if (atCabin(here, home, kind, 0.95)) {
      const path: Point[] = [];
      let target = here;
      while (target.previous) {
        path.push({ x: target.x, z: target.z });
        let next: Node = target.previous;
        while (next.previous && open(target, next.previous))
          next = next.previous;
        target = next;
      }
      return { kind, path };
    }
    for (const [dx, dz] of [
      [0.5, 0],
      [-0.5, 0],
      [0, 0.5],
      [0, -0.5],
    ]) {
      const point = { x: here.x + dx, z: here.z + dz };
      const code =
        Math.round((point.x - player.x) * 2) * 128 +
        Math.round((point.z - player.z) * 2);
      if (seen.has(code) || !onAirfield(point) || !open(here, point)) continue;
      seen.add(code);
      queue.push({ ...point, previous: here });
    }
  }
  return null;
}

export function followWalkRoute(player: Traveler, dt: number) {
  const target = player.walkRoute?.path.at(-1);
  if (!target) {
    player.walkRoute = null;
    player.speed = 0;
    return;
  }
  const dx = target.x - player.x,
    dz = target.z - player.z;
  const delta = Math.atan2(dx, dz) - player.yaw;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  player.yaw += Math.sign(turn) * Math.min(Math.abs(turn), 5 * dt);
  const distance = Math.hypot(dx, dz);
  const step = Math.min(distance, WALK_SPEED * dt);
  player.speed = Math.abs(turn) > 0.45 ? 0 : WALK_SPEED;
  if (!player.speed) return;
  if (distance <= step) {
    player.x = target.x;
    player.z = target.z;
    player.walkRoute?.path.pop();
  } else {
    player.x += (dx * step) / distance;
    player.z += (dz * step) / distance;
  }
}
