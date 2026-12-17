import { HELICOPTER, JET } from "./airport.ts";
import {
  WORLD_LIMITS,
  type WorldDirection,
  type WorldDriveInput,
  type WorldDrivePose,
} from "./developer-world.ts";
import { AIRPORT, CITY } from "./world-city.ts";

export type Aircraft = "jet" | "helicopter";
export type FlightPhase =
  | "parked"
  | "takeoff"
  | "flying"
  | "returning"
  | "landing";
type Leg = { distance: number; turn: number };
export type Flight = {
  kind: Aircraft;
  phase: FlightPhase;
  altitude: number;
  roll: number;
  pitch: number;
  climb: number;
  elapsed: number;
  approach: Leg[] | null;
};

export const FLIGHT_LIMITS = {
  left: WORLD_LIMITS.left - 36,
  right: WORLD_LIMITS.right + 36,
  top: WORLD_LIMITS.top - 36,
  bottom: WORLD_LIMITS.bottom + 36,
};

const EAST = Math.PI / 2;
const WEST = -EAST;
const CRUISE = 21;
const DECK = 20;
const CEILING = 52;
const TURN_RADIUS = 14;

export function aircraftHome(kind: Aircraft) {
  const { x, z, yaw } = kind === "jet" ? JET : HELICOPTER;
  return { x: x + AIRPORT.x, z: z + AIRPORT.z, yaw };
}

export function createFlight(kind: Aircraft): Flight {
  return {
    kind,
    phase: "parked",
    altitude: 0,
    roll: 0,
    pitch: 0,
    climb: 0,
    elapsed: 0,
    approach: null,
  };
}

export function startFlight(flight: Flight) {
  if (flight.phase !== "parked") return;
  flight.elapsed = 0;
  flight.phase = "takeoff";
}

export function returnFlight(flight: Flight) {
  if (flight.phase !== "flying") return;
  flight.elapsed = 0;
  flight.phase = "returning";
}

const clamp = (v: number, low: number, high: number) =>
  Math.min(high, Math.max(low, v));
const toward = (v: number, target: number, limit: number) =>
  v + clamp(target - v, -limit, limit);
const angle = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
const ease = (t: number) => t * t * (3 - 2 * t);

// Gain clearance gradually on the way inland. Even at maximum bank the
// low wing clears the city antennas, the lighthouse and the night skyline.
function floor(x: number, z: number) {
  const offshore = Math.max(
    Math.abs(x - CITY.x) - CITY.width / 2,
    Math.abs(z - CITY.z) - CITY.depth / 2,
    0,
  );
  return 17 - 4 * clamp(offshore / 26, 0, 1);
}

function controls(
  p: WorldDrivePose,
  flight: Flight,
  dt: number,
  throttle: number,
  turn: number,
  lift: number,
) {
  const jet = flight.kind === "jet";
  const target = jet
    ? CRUISE + throttle * 11
    : throttle * (throttle < 0 ? 8 : 19);
  p.speed = toward(p.speed, target, (jet ? 13 : 16) * dt);
  const { left, right, top, bottom } = FLIGHT_LIMITS;
  // A jet cannot hover. Start banking back over the islands a turn
  // radius before the edge so it never needs to stop or wrap around.
  if (
    jet &&
    ((p.x < left + 32 && Math.sin(p.yaw) < 0) ||
      (p.x > right - 32 && Math.sin(p.yaw) > 0) ||
      (p.z < top + 32 && Math.cos(p.yaw) < 0) ||
      (p.z > bottom - 32 && Math.cos(p.yaw) > 0))
  ) {
    const inward = Math.atan2(
      (left + right) / 2 - p.x,
      (top + bottom) / 2 - p.z,
    );
    turn = Math.sign(angle(inward - p.yaw));
  }
  p.steering += (turn - p.steering) * (1 - Math.exp(-dt * 7));
  p.yaw += p.steering * (jet ? 1.55 : 2.12) * dt;
  p.x = clamp(p.x + Math.sin(p.yaw) * p.speed * dt, left, right);
  p.z = clamp(p.z + Math.cos(p.yaw) * p.speed * dt, top, bottom);
  const clearance = floor(p.x, p.z);
  flight.climb = toward(flight.climb, lift * (jet ? 11 : 9), dt * 38);
  flight.altitude = clamp(
    flight.altitude + flight.climb * dt,
    clearance,
    CEILING,
  );
  if (flight.altitude === CEILING || flight.altitude === clearance)
    flight.climb = 0;
  flight.roll = -p.steering * (jet ? 0.73 : 0.32);
  flight.pitch = jet ? -flight.climb * 0.031 : p.speed * 0.012;
}

// Seconds, local x/z, altitude, heading, ground speed, climb. The tangent
// at each taxiway junction keeps the nose aligned through the entire bend.
type Fix = readonly [number, number, number, number, number, number, number?];
const DEPARTURE: Fix[] = [
  [0, JET.x, JET.z, 0, JET.yaw, 0],
  [0.97, -6.83, 0.5, 0, Math.PI, 10],
  [1.52, -4, -3, 0, EAST, 10],
  [2.78, 11.5, -3, 0, EAST, 10],
  [3.23, 14, -5.5, 0, Math.PI, 9],
  [3.68, 11.5, -8, 0, WEST, 10],
  [5.09, -10, -8, 0, WEST, CRUISE],
  [7.22, -55, -8, DECK, WEST, CRUISE],
];

const ARRIVAL: Fix[] = [
  [0, -64, -8, DECK, EAST, CRUISE],
  [0.77, -48, -8, 19, EAST, CRUISE, -3],
  [2.54, -12, -8, 0, EAST, 19],
  [4.1, 11.5, -8, 0, EAST, 10],
  [4.55, 14, -5.5, 0, 0, 9],
  [5, 11.5, -3, 0, WEST, 10],
  [6.55, -6.24, -2.6, 0, WEST, 7],
  [7.38, -8.6, -4.6, 0, JET.yaw, 0],
  // Back into the stand with the nose facing out for the next departure.
  [9.12, JET.x, JET.z, 0, JET.yaw, 0],
];

// Cubic Hermite interpolation, with velocity expressed in world units/sec.
function sample(
  t: number,
  seconds: number,
  a: number,
  b: number,
  va: number,
  vb: number,
) {
  return (
    a + (b - a) * ease(t) + seconds * t * (1 - t) * (va * (1 - t) - vb * t)
  );
}

function runway(
  p: WorldDrivePose,
  flight: Flight,
  dt: number,
  departing: boolean,
) {
  const route = departing ? DEPARTURE : ARRIVAL;
  const index = route.findIndex(([t]) => t >= flight.elapsed);
  if (index < 1) return true;
  const [start, x, z, h, yaw, v, r = 0] = route[index - 1];
  const [end, bx, bz, bh, by, bv, br = 0] = route[index];
  const seconds = end - start;
  const t = (flight.elapsed - start) / seconds;
  const nextX =
    AIRPORT.x + sample(t, seconds, x, bx, v * Math.sin(yaw), bv * Math.sin(by));
  const nextZ =
    AIRPORT.z + sample(t, seconds, z, bz, v * Math.cos(yaw), bv * Math.cos(by));
  const altitude = sample(t, seconds, h, bh, r, br);
  const reverse = !departing && index === route.length - 1;
  const dx = nextX - p.x,
    dz = nextZ - p.z;
  p.speed = (Math.hypot(dx, dz) / dt) * (reverse ? -1 : 1);
  if (reverse) p.yaw = JET.yaw;
  else if (p.speed > 0.001) p.yaw += angle(Math.atan2(dx, dz) - p.yaw);
  p.x = nextX;
  p.z = nextZ;
  flight.climb = (altitude - flight.altitude) / dt;
  flight.altitude = altitude;
  flight.pitch = -flight.climb * 0.024;
  return false;
}

// Find the shortest pair of circular turns connected by a common tangent.
// This also works when the jet is directly above the runway facing away.
function approach(p: WorldDrivePose, altitude: number) {
  const [, x, z, , yaw] = ARRIVAL[0];
  const sweep = (a: number) =>
    ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  let shortest = Infinity;
  let route: Leg[] = [];
  for (const first of [-1, 1]) {
    for (const last of [-1, 1]) {
      const dx =
        AIRPORT.x +
        x -
        p.x +
        TURN_RADIUS * (last * Math.cos(yaw) - first * Math.cos(p.yaw));
      const dz =
        AIRPORT.z +
        z -
        p.z -
        TURN_RADIUS * (last * Math.sin(yaw) - first * Math.sin(p.yaw));
      const offset = (last - first) * TURN_RADIUS;
      const square = dx * dx + dz * dz - offset * offset;
      if (square < 0) continue;
      const line = Math.sqrt(square);
      const bearing = Math.atan2(dx, dz) - Math.atan2(offset, line);
      let entry = sweep(first * (bearing - p.yaw)) * TURN_RADIUS;
      const exit = sweep(last * (yaw - bearing)) * TURN_RADIUS;
      // Allow time to descend from the ceiling before final approach.
      if (entry + line + exit < Math.max(28, Math.abs(altitude - DECK) * 3.6))
        entry += 2 * Math.PI * TURN_RADIUS;
      if (entry + line + exit >= shortest) continue;
      shortest = entry + line + exit;
      route = [
        { distance: entry, turn: first },
        { distance: line, turn: 0 },
        { distance: exit, turn: last },
      ];
    }
  }
  return route;
}

function flyHome(p: WorldDrivePose, flight: Flight, dt: number) {
  flight.approach ??= approach(p, flight.altitude);
  const legs = flight.approach;
  p.speed = toward(
    p.speed,
    !legs[0].turn && legs[0].distance > 39 ? 42 : CRUISE,
    20 * dt,
  );
  let travel = p.speed * dt;
  while (travel > 0 && legs.length) {
    const leg = legs[0];
    const distance = Math.min(travel, leg.distance);
    if (leg.turn) {
      const radius = leg.turn * TURN_RADIUS;
      const yaw = p.yaw + distance / radius;
      p.x += radius * (Math.cos(p.yaw) - Math.cos(yaw));
      p.z += radius * (Math.sin(yaw) - Math.sin(p.yaw));
      p.yaw = yaw;
    } else {
      p.x += Math.sin(p.yaw) * distance;
      p.z += Math.cos(p.yaw) * distance;
    }
    leg.distance -= distance;
    travel -= distance;
    if (leg.distance <= 0) legs.shift();
  }
  const h = toward(flight.altitude, DECK, 12 * dt);
  flight.climb = (h - flight.altitude) / dt;
  flight.altitude = h;
  flight.pitch = toward(flight.pitch, -flight.climb * 0.027, 1.5 * dt);
  flight.roll = toward(flight.roll, -(legs[0]?.turn ?? 0) * 0.61, dt * 3);
  return legs.length === 0;
}

function hoverHome(p: WorldDrivePose, flight: Flight, dt: number) {
  const home = aircraftHome("helicopter");
  const dx = home.x - p.x,
    dz = home.z - p.z;
  const distance = Math.hypot(dx, dz);
  const bearing = distance > 2 ? Math.atan2(dx, dz) : home.yaw;
  p.yaw += clamp(angle(bearing - p.yaw), -2.6 * dt, 2.6 * dt);
  p.speed = toward(p.speed, Math.min(30, Math.sqrt(36 * distance)), dt * 18);
  const t = distance ? clamp((p.speed * dt) / distance, 0, 1) : 1;
  p.x += dx * t;
  p.z += dz * t;
  flight.altitude = toward(flight.altitude, DECK, dt * 10);
  flight.climb = 0;
  flight.roll = toward(flight.roll, 0, dt);
  flight.pitch = toward(flight.pitch, p.speed * 0.007, dt);
  return t === 1 && flight.altitude === DECK;
}

function vertical(
  p: WorldDrivePose,
  flight: Flight,
  departing: boolean,
  dt: number,
) {
  const t = ease(Math.min(1, flight.elapsed / 2.6));
  const height = departing ? t : 1 - t;
  flight.altitude = DECK * height;
  if (departing) p.yaw = HELICOPTER.yaw + angle(WEST - HELICOPTER.yaw) * height;
  else p.yaw += clamp(angle(HELICOPTER.yaw - p.yaw), -1.5 * dt, 1.5 * dt);
  flight.pitch = toward(flight.pitch, 0, dt);
  return t === 1;
}

export function stepFlight(
  player: WorldDrivePose,
  flight: Flight,
  input: ReadonlySet<WorldDirection>,
  dt: number,
  analog: WorldDriveInput,
) {
  if (player.vehicle !== flight.kind || flight.phase === "parked" || !(dt > 0))
    return;
  const throttle =
    Number(input.has("forward")) - Number(input.has("back")) || analog.throttle;
  const steering =
    Number(input.has("left")) - Number(input.has("right")) || analog.steering;
  const lift = Number(input.has("boost")) - Number(input.has("brake"));
  const elapsed = Math.min(0.1, dt);
  const steps = Math.ceil(elapsed * 120);
  const h = elapsed / steps;
  const jet = flight.kind === "jet";
  for (let i = 0; i < steps; i++) {
    flight.elapsed += h;
    if (flight.phase === "flying") {
      controls(player, flight, h, throttle, steering, lift);
      continue;
    }
    player.steering = 0;
    if (flight.phase === "returning") {
      const ready = jet
        ? flyHome(player, flight, h)
        : hoverHome(player, flight, h);
      if (ready) {
        flight.elapsed = 0;
        flight.phase = "landing";
        flight.approach = null;
        player.speed = jet ? CRUISE : 0;
      }
      continue;
    }
    const departing = flight.phase === "takeoff";
    const finished = jet
      ? runway(player, flight, h, departing)
      : vertical(player, flight, departing, h);
    flight.roll = toward(flight.roll, 0, h * 3);
    if (!finished) continue;
    if (departing) {
      flight.phase = "flying";
      flight.elapsed = flight.climb = flight.pitch = 0;
      flight.altitude = DECK;
      player.speed = jet ? CRUISE : 0;
    } else {
      Object.assign(player, aircraftHome(flight.kind), {
        speed: 0,
        steering: 0,
      });
      Object.assign(flight, createFlight(flight.kind));
      return;
    }
  }
}
