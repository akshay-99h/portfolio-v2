import type { WorldDrivePose } from "./developer-world";

export const STRIP = { start: -12, finish: -30, lane: 0.68 };
export const RAMPS = [
  { x: 0, z: -19.6, yaw: Math.PI },
  { x: 2.5, z: -40.1, yaw: -Math.PI / 2 },
];
export const LIP = 0.54;
export const LENGTH = 2.35;

export type Sprint = {
  clock: number;
  gear: number;
  revs: number;
  speed: number;
  rival: number;
  distance: number;
  feedback: string;
  finish: number | null;
  won: boolean;
};

export function startSprint(): Sprint {
  return {
    clock: -3,
    gear: 1,
    revs: 0,
    speed: 0,
    distance: 0,
    rival: 0,
    feedback: "",
    finish: null,
    won: false,
  };
}

const LIMITS = [2.25, 3.8, 5.4, 7.4];
const DISTANCE = STRIP.start - STRIP.finish;
// The opponent accelerates at a fixed rate, then cruises across the line.
const RIVAL_ACCEL = 1.48;
const RIVAL_LIMIT = 5.35;
const RIVAL_TIME = DISTANCE / RIVAL_LIMIT + RIVAL_LIMIT / (2 * RIVAL_ACCEL);
export const SWEET_SPOT = 0.7;

export function upshift(race: Sprint) {
  if (race.finish !== null || race.clock < 0 || race.gear === LIMITS.length)
    return;
  if (race.revs < 0.43) {
    race.feedback = "Build revs";
    return;
  }
  const perfect = race.revs >= SWEET_SPOT && race.revs < 1;
  race.feedback = perfect
    ? "Perfect shift"
    : race.revs === 1
      ? "Late shift"
      : "Early shift";
  race.gear++;
  race.revs = 0;
  race.speed += perfect ? 0.43 : -0.36;
}

export function stepSprint(race: Sprint, dt: number) {
  if (race.finish !== null) return;
  race.clock += dt;
  if (race.clock <= 0) return;
  const t = race.clock;
  const sprint = Math.min(t, RIVAL_LIMIT / RIVAL_ACCEL);
  race.rival = Math.min(
    DISTANCE,
    0.5 * RIVAL_ACCEL * sprint * sprint + RIVAL_LIMIT * (t - sprint),
  );
  const step = Math.min(dt, t);
  race.revs = Math.min(1, race.revs + step / 1.32);
  const limit = LIMITS[race.gear - 1];
  race.speed = Math.min(
    limit,
    race.speed + step * (race.gear === 1 ? 1.96 : 1.5),
  );
  const remaining = DISTANCE - race.distance;
  race.distance += step * race.speed;
  if (race.distance >= DISTANCE) {
    // Interpolate the crossing so a slow frame cannot decide a close race.
    race.finish = t - step + remaining / race.speed;
    race.won = race.finish < RIVAL_TIME;
    race.distance = DISTANCE;
    race.speed = 0;
  }
}

type Trick = "Barrel roll" | "360 spin" | "Jump";
export function freshStunt() {
  return {
    height: 0,
    pitch: 0,
    roll: 0,
    spin: 0,
    flight: 0,
    duration: 0,
    lift: 0,
    turn: 0,
    armed: false,
    trick: "Jump" as Trick,
    message: "",
    hold: 0,
    points: 0,
    drift: 0,
  };
}
export type Stunt = ReturnType<typeof freshStunt>;

export function approachingRamp(player: WorldDrivePose) {
  return RAMPS.find((ramp) => {
    const dx = ramp.x - player.x;
    const dz = ramp.z - player.z;
    const along = dx * Math.sin(ramp.yaw) + dz * Math.cos(ramp.yaw);
    const across = dx * Math.cos(ramp.yaw) - dz * Math.sin(ramp.yaw);
    return (
      along >= 0 &&
      along < 8.5 &&
      Math.abs(across) < 0.65 &&
      Math.cos(ramp.yaw - player.yaw) > 0.87
    );
  });
}

const GRAVITY = 10;

export function stepStunt(
  state: Stunt,
  player: WorldDrivePose,
  dt: number,
  turn: number,
  brake: boolean,
) {
  state.hold = Math.max(0, state.hold - dt);
  if (!state.hold) state.message = "";
  if (state.duration) {
    state.flight += dt;
    const progress = Math.min(1, state.flight / state.duration);
    if (progress < 0.4 && state.trick === "Jump" && Math.abs(turn) > 0.35) {
      state.trick = "360 spin";
      state.turn = Math.sign(turn);
    }
    const start = state.trick === "360 spin" ? 0.4 : 0.03;
    const u = Math.max(0, (progress - start) / (1 - start));
    const angle = Math.PI * 2 * u * u * (3 - 2 * u);
    state.roll = state.trick === "Barrel roll" ? angle : 0;
    state.spin = state.trick === "360 spin" ? angle * state.turn : 0;
    state.height = Math.max(
      0,
      LIP + state.lift * state.flight - (GRAVITY * state.flight ** 2) / 2,
    );
    state.pitch = -0.23 * Math.cos(progress * Math.PI);
    if (progress === 1) {
      const reward = state.trick === "Jump" ? 100 : 350;
      state.points += reward;
      state.message = `${state.trick}  +${reward}`;
      state.hold = 1.7;
      state.height = state.pitch = state.roll = state.spin = state.duration = 0;
      state.armed = false;
    }
    return;
  }
  if (Math.abs(player.slip ?? 0) > 0.13 && player.speed > 2) {
    state.drift += dt * player.speed;
  } else if (state.drift) {
    if (state.drift > 0.9) {
      const reward = Math.round(state.drift * 5) * 5;
      state.points += reward;
      state.message = `Drift  +${reward}`;
      state.hold = 1.4;
    }
    state.drift = 0;
  }
  const ramp = approachingRamp(player);
  if (ramp && brake) state.armed = true;
  if (ramp) {
    const along =
      (ramp.x - player.x) * Math.sin(ramp.yaw) +
      (ramp.z - player.z) * Math.cos(ramp.yaw);
    state.height = Math.max(0, 1 - along / LENGTH) * LIP;
    state.pitch = -0.23 * Math.min(1, state.height * 6);
  } else if (state.height > LIP * 0.8 && player.speed > 3.6) {
    state.lift = player.speed * 0.5;
    state.duration =
      (state.lift + Math.sqrt(state.lift ** 2 + 2 * GRAVITY * LIP)) / GRAVITY;
    state.flight = 0;
    state.trick = state.armed ? "Barrel roll" : "Jump";
  } else {
    state.height = Math.max(0, state.height - dt * 3);
    state.pitch = 0;
    state.armed = false;
  }
}
