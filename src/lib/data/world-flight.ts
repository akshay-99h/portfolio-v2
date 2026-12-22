import { HELICOPTER, JET } from "./airport.ts";
import {
  WORLD_LIMITS,
  type WorldDirection,
  type WorldDriveInput,
  type WorldDrivePose,
} from "./developer-world.ts";
import { AIRPORT, CITY } from "./world-city.ts";
import {
  clearColumn,
  helicopterSite,
  type LandingSite,
} from "./world-landing.ts";
import type { ParkedCar } from "./world-walking.ts";

export type Aircraft = "jet" | "helicopter";
export type FlightPhase =
  | "parked"
  | "taxi"
  | "runway"
  | "lineup"
  | "final"
  | "rollout"
  | "parking"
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
  departureYaw?: number;
  taxiRoute?: Fix[];
  site?: LandingSite | "slow";
  blocked?: boolean;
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
export const CEILING = 52;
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

// The jet uses the taxiway to line up, then waits for throttle and rotation.
// A helicopter starts at the pilot's current position and heading.
export function manualTakeoff(flight: Flight) {
  if (flight.phase !== "parked") return;
  flight.phase = flight.kind === "jet" ? "taxi" : "flying";
  flight.elapsed = 0;
}

export function lineUp(flight: Flight) {
  if (flight.kind !== "jet" || flight.phase !== "flying") return;
  flight.phase = "lineup";
  flight.elapsed = 0;
}

export function returnFlight(flight: Flight) {
  if (
    flight.phase !== "flying" &&
    flight.phase !== "final" &&
    flight.phase !== "lineup"
  )
    return;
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

// The landing lights are 44 m apart. Signed distance increases towards the
// far threshold on either heading, so the same rules govern runways 09 and 27.
export const ROTATE_SPEED = 12;
const RUNWAY_Z = AIRPORT.z - 8;
function downRunway(p: WorldDrivePose) {
  return (p.x - AIRPORT.x) * Math.sign(Math.sin(p.yaw));
}

function onFinal(p: WorldDrivePose) {
  const distance = downRunway(p);
  return (
    distance >= -66 &&
    distance < 0 &&
    Math.abs(p.z - RUNWAY_Z) <= 2 &&
    Math.abs(Math.cos(p.yaw)) < 0.2
  );
}

function flyJet(
  p: WorldDrivePose,
  flight: Flight,
  dt: number,
  throttle: number,
  turn: number,
  lift: number,
) {
  const final = flight.phase === "final";
  const target =
    final && throttle <= 0 ? 13 + 3 * throttle : CRUISE + throttle * 11;
  p.speed = toward(p.speed, target, 13 * dt);
  const { left, right, top, bottom } = FLIGHT_LIMITS;
  // Start banking a turn radius before the edge to stay in bounds.
  if (
    (p.x < left + 32 && Math.sin(p.yaw) < 0) ||
    (p.x > right - 32 && Math.sin(p.yaw) > 0) ||
    (p.z < top + 32 && Math.cos(p.yaw) < 0) ||
    (p.z > bottom - 32 && Math.cos(p.yaw) > 0)
  ) {
    const inward = Math.atan2(
      (left + right) / 2 - p.x,
      (top + bottom) / 2 - p.z,
    );
    turn = Math.sign(angle(inward - p.yaw));
  }
  p.steering += (turn - p.steering) * (1 - Math.exp(-dt * 7));
  p.yaw += p.steering * (final ? 0.46 : 1.55) * dt;
  p.x = clamp(p.x + Math.sin(p.yaw) * p.speed * dt, left, right);
  p.z = clamp(p.z + Math.cos(p.yaw) * p.speed * dt, top, bottom);
  const linedUp =
    (final || (flight.altitude >= 2 && downRunway(p) < -6)) &&
    onFinal(p) &&
    p.speed <= 16;
  flight.phase = linedUp ? "final" : "flying";
  // Descend on either approach, but only touch down between the threshold
  // and midpoint. Overshoots and aborted landings climb out progressively.
  const clearance = linedUp
    ? Math.min(floor(p.x, p.z), Math.max(0, (-downRunway(p) - 17) * 0.58))
    : floor(p.x, p.z);
  flight.climb = toward(flight.climb, lift * (linedUp ? 7 : 11), dt * 38);
  if (flight.altitude < clearance && !linedUp)
    flight.climb = Math.max(
      flight.climb,
      Math.min(11, (clearance - flight.altitude) / dt),
    );
  const minHeight = Math.min(clearance, flight.altitude + dt * 11);
  flight.altitude = clamp(
    flight.altitude + flight.climb * dt,
    minHeight,
    CEILING,
  );
  if (
    flight.altitude === CEILING ||
    (flight.climb < 0 && flight.altitude <= clearance)
  )
    flight.climb = 0;
  const bank = Math.min(1, flight.altitude / 4);
  flight.roll = -p.steering * 0.73 * bank;
  flight.pitch = -flight.climb * 0.031 * bank;
  if (linedUp && flight.altitude === 0) {
    flight.phase = "rollout";
    flight.climb = flight.pitch = flight.roll = 0;
    p.steering = 0;
    p.yaw = Math.sin(p.yaw) > 0 ? EAST : WEST;
  }
}

function flyHelicopter(
  p: WorldDrivePose & { parked?: ParkedCar | null },
  flight: Flight,
  dt: number,
  throttle: number,
  turn: number,
  lift: number,
) {
  const { left, right, top, bottom } = FLIGHT_LIMITS;
  const deck = floor(p.x, p.z);
  // Below the skyline give the stick a shorter range. Hover is stable
  // when released, making it possible to place the skids on small islands.
  const low = flight.altitude < deck - 0.01;
  const pace = low ? (flight.altitude < 2 ? 1.7 : 3.6) : throttle < 0 ? 8 : 19;
  p.speed = toward(p.speed, throttle * pace, dt * 16);
  p.steering += (turn - p.steering) * (1 - Math.exp(-dt * 7));
  p.yaw += p.steering * (low ? 1.32 : 2.12) * dt;
  const x = clamp(p.x + Math.sin(p.yaw) * p.speed * dt, left, right);
  const z = clamp(p.z + Math.cos(p.yaw) * p.speed * dt, top, bottom);
  const slow = Math.abs(p.speed) <= 0.7 && Math.abs(p.steering) < 0.18;
  // Never slide the skids across land or clip a rooftop sideways.
  flight.blocked = low && !clearColumn({ x, z });
  if (!flight.blocked && flight.altitude > 0.35) {
    p.x = x;
    p.z = z;
  } else p.speed = 0;
  const site = slow || low ? helicopterSite(p, p.parked) : "slow";
  flight.site = !slow && site === "clear" ? "slow" : site;
  const cruise = floor(p.x, p.z);
  const clearance =
    !low && (!slow || !clearColumn(p))
      ? cruise
      : flight.site === "clear"
        ? 0
        : 2.8;
  const vertical =
    lift < 0 ? -Math.min(9, 1.35 + flight.altitude * 0.95) : lift * 9;
  flight.climb = toward(flight.climb, vertical, dt * 38);
  // Crossing from open ground to water arrests descent without snapping
  // the aircraft upward. Only a held descent command can set it down.
  const next = flight.altitude + dt * flight.climb;
  flight.altitude = clamp(
    next,
    Math.min(clearance, flight.altitude + dt * 9),
    CEILING,
  );
  if (flight.altitude >= CEILING || flight.altitude <= clearance)
    flight.climb = 0;
  flight.roll = -p.steering * 0.32 * Math.min(1, flight.altitude / 2);
  flight.pitch = p.speed * 0.012;
  if (flight.altitude <= 0.05 && lift < 0 && flight.site === "clear") {
    park(p, flight);
  } else if (flight.altitude < 0.05) {
    flight.altitude = 0.05;
  }
}

function park(p: WorldDrivePose, flight: Flight) {
  p.speed = p.steering = 0;
  delete flight.site;
  delete flight.blocked;
  delete flight.taxiRoute;
  delete flight.departureYaw;
  Object.assign(flight, createFlight(flight.kind));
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

function runway(p: WorldDrivePose, flight: Flight, dt: number, route: Fix[]) {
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
  const reverse =
    (route === ARRIVAL || route === flight.taxiRoute) &&
    index === route.length - 1;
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
  if (departing) {
    flight.departureYaw ??= p.yaw;
    const yaw = flight.departureYaw;
    p.yaw = yaw + angle(WEST - yaw) * height;
  } else p.yaw += clamp(angle(HELICOPTER.yaw - p.yaw), -1.5 * dt, 1.5 * dt);
  flight.pitch = toward(flight.pitch, 0, dt);
  return t === 1;
}

// End the taxi precisely on the centerline with the brakes set.
const TAXI_OUT: Fix[] = [
  ...DEPARTURE.slice(0, 5),
  [3.94, 11.5, -8, 0, WEST, 0],
];

function groundRoll(
  p: WorldDrivePose,
  flight: Flight,
  dt: number,
  throttle: number,
  lift: number,
) {
  if (flight.phase === "runway") {
    p.speed = toward(
      p.speed,
      throttle > 0 ? 21 * throttle : 0,
      (throttle < 0 ? 17 : throttle > 0 ? 10 : 2) * dt,
    );
    if (p.speed >= ROTATE_SPEED && lift > 0) {
      flight.phase = "flying";
      flight.climb = 6;
      return;
    }
    if (downRunway(p) + p.speed ** 2 / 34 >= 11) flight.phase = "rollout";
  } else {
    // The pilot can brake early. Apply the brakes at the last safe point
    // if the pilot overshoots or aborts the takeoff roll.
    p.speed = toward(
      p.speed,
      0,
      (throttle < 0 || downRunway(p) + p.speed ** 2 / 34 >= 11 ? 17 : 3.5) * dt,
    );
    if (p.speed === 0) {
      const s = Math.sign(Math.sin(p.yaw));
      const duration = Math.max(0.8, (14 - downRunway(p)) / 7);
      const join = duration + 0.65;
      const gate = join + (s > 0 ? 2.9 : 1.25);
      flight.taxiRoute = [
        [0, p.x - AIRPORT.x, p.z - AIRPORT.z, 0, p.yaw, 0],
        [duration, s * 14, -8, 0, p.yaw, 4],
        [join, s * 15.5, -5.5, 0, 0, 5],
        [join + 0.65, s * 13, -3, 0, -p.yaw, 5],
        [gate, s > 0 ? -6.24 : -10.4, -2.6, 0, -p.yaw, 4],
        [gate + 0.9, -8.6, -4.6, 0, JET.yaw, 0],
        [gate + 2.65, JET.x, JET.z, 0, JET.yaw, 0],
      ];
      flight.phase = "parking";
      flight.elapsed = 0;
      return;
    }
  }
  p.x += Math.sin(p.yaw) * p.speed * dt;
  p.z = toward(p.z, RUNWAY_Z, p.speed * dt * 0.24);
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
    if (flight.phase === "flying" || flight.phase === "final") {
      if (jet) flyJet(player, flight, h, throttle, steering, lift);
      else flyHelicopter(player, flight, h, throttle, steering, lift);
      if (flight.altitude === 0 && !jet) return;
      continue;
    }
    player.steering = 0;
    if (flight.phase === "runway" || flight.phase === "rollout") {
      groundRoll(player, flight, h, lift < 0 ? -1 : throttle, lift);
      continue;
    }
    if (flight.phase === "taxi") {
      if (runway(player, flight, h, TAXI_OUT)) {
        Object.assign(player, {
          x: AIRPORT.x + 11.5,
          z: RUNWAY_Z,
          speed: 0,
          yaw: WEST,
        });
        flight.phase = "runway";
        flight.elapsed = 0;
      }
      continue;
    }
    if (flight.phase === "returning" || flight.phase === "lineup") {
      // Lift vertically clear of trees before leaving a field landing.
      if (!jet && flight.altitude < floor(player.x, player.z)) {
        flight.altitude = toward(flight.altitude, DECK, h * 9);
        player.speed = flight.pitch = flight.roll = 0;
        continue;
      }
      const ready = jet
        ? flyHome(player, flight, h)
        : hoverHome(player, flight, h);
      if (ready) {
        const manual: boolean = flight.phase === "lineup";
        flight.elapsed = 0;
        flight.phase = manual ? "final" : "landing";
        flight.approach = null;
        player.speed = jet ? (manual ? 13 : CRUISE) : 0;
      }
      continue;
    }
    const departing = flight.phase === "takeoff";
    const finished = jet
      ? runway(
          player,
          flight,
          h,
          departing ? DEPARTURE : (flight.taxiRoute ?? ARRIVAL),
        )
      : vertical(player, flight, departing, h);
    flight.roll = toward(flight.roll, 0, h * 3);
    if (!finished) continue;
    if (departing) {
      flight.phase = "flying";
      flight.elapsed = flight.climb = flight.pitch = 0;
      flight.altitude = DECK;
      player.speed = jet ? CRUISE : 0;
    } else {
      Object.assign(player, aircraftHome(flight.kind));
      park(player, flight);
      return;
    }
  }
}
