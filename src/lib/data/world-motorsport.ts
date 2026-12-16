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

type Trick =
  | "Barrel roll"
  | "360 spin"
  | "Jump"
  | "Double jump"
  | "Front flip"
  | "Backflip"
  | "Side flip"
  | "Air roll";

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
    boost: 100,
    boosting: false,
    rechargeDelay: 0,
    jumpQueued: false,
    jumps: 0,
    fromRamp: false,
    // Keep flight momentum in world coordinates, independent of nose direction.
    vx: 0,
    vz: 0,
    dodgeStart: 0,
    airRoll: 0,
    nose: 0,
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

const GRAVITY = 12.6;
const TAU = 2 * Math.PI;
const FLIP_SECONDS = 0.49;

function launch(state: Stunt, player: WorldDrivePose, ramp: boolean) {
  const heading = player.yaw - (player.slip ?? 0);
  state.vx = Math.sin(heading) * player.speed;
  state.vz = Math.cos(heading) * player.speed;
  state.fromRamp = ramp;
  state.flight = 0;
  state.jumps = 1;
  state.lift = ramp ? Math.min(4.8, player.speed * 0.5) : 5.15;
  if (ramp) state.height = LIP;
  state.duration =
    (state.lift + Math.sqrt(state.lift ** 2 + 2 * GRAVITY * state.height)) /
    GRAVITY;
  state.trick = ramp && state.armed ? "Barrel roll" : "Jump";
  state.message = "";
  state.nose = ramp ? -0.23 : -0.17;
  state.turn = state.airRoll = 0;
  player.slip = 0;
}

function secondImpulse(
  state: Stunt,
  player: WorldDrivePose,
  throttle: number,
  turn: number,
) {
  state.jumps = 2;
  state.airRoll = state.nose = state.spin = 0;
  const magnitude = Math.hypot(turn, throttle);
  if (magnitude < 0.32) {
    state.trick = "Double jump";
    state.lift = 5.75;
    return;
  }
  // The second press adds momentum in the requested local direction. Angled
  // dodges share the same impulse budget as a straight dodge.
  const yaw = player.yaw + Math.atan2(turn, throttle);
  state.vx += Math.sin(yaw) * 5.5;
  state.vz += Math.cos(yaw) * 5.5;
  state.lift = 3.4;
  state.dodgeStart = state.flight;
  const sideways = Math.abs(turn) > Math.abs(throttle);
  state.turn = sideways ? -Math.sign(turn) : Math.sign(throttle);
  state.trick = sideways
    ? "Side flip"
    : throttle > 0
      ? "Front flip"
      : "Backflip";
}

function rotation(t: number) {
  const u = Math.max(0, Math.min(1, t));
  return TAU * u * u * (3 - 2 * u);
}

function stepFlight(
  state: Stunt,
  player: WorldDrivePose,
  dt: number,
  turn: number,
  brake: boolean,
  throttle: number,
) {
  state.flight += dt;
  state.height += state.lift * dt - (GRAVITY * dt * dt) / 2;
  state.lift -= GRAVITY * dt;
  const progress = Math.min(1, state.flight / state.duration);
  if (
    state.fromRamp &&
    progress < 0.4 &&
    state.trick === "Jump" &&
    Math.abs(turn) > 0.35
  ) {
    state.trick = "360 spin";
    state.turn = Math.sign(turn);
  }
  const dodge =
    state.trick === "Side flip" ||
    state.trick === "Front flip" ||
    state.trick === "Backflip";
  if (dodge) {
    const angle =
      state.turn * rotation((state.flight - state.dodgeStart) / FLIP_SECONDS);
    state.roll = state.trick === "Side flip" ? angle : 0;
    state.pitch = state.trick === "Side flip" ? 0 : angle;
  } else if (state.trick === "Barrel roll" || state.trick === "360 spin") {
    state.spin =
      state.trick === "360 spin"
        ? rotation((progress - 0.4) / 0.6) * state.turn
        : 0;
    state.roll = state.trick === "Barrel roll" ? rotation(progress) : 0;
    state.pitch = -0.23 * Math.cos(progress * Math.PI);
  } else {
    // Pull back to pitch up. The last fraction of the descent levels the
    // wheels, so a short tap on a touchscreen can still land cleanly.
    const settle =
      state.lift < 0 ? Math.max(0, Math.min(1, state.height / 0.55)) : 1;
    const target = throttle < 0 ? throttle * 1.35 : throttle * 0.52;
    state.nose += (target - state.nose) * (1 - Math.exp(-dt * 5.5));
    state.pitch = state.nose * settle;
    if (brake) state.airRoll -= turn * dt * 9.4;
    if (Math.abs(state.airRoll) >= TAU) state.trick = "Air roll";
    const nearestTurn = Math.round(state.airRoll / TAU) * TAU;
    state.roll = nearestTurn + (state.airRoll - nearestTurn) * settle;
  }
  if (state.height > 0) return;

  const reward =
    state.trick === "Jump" ? 100 : state.trick === "Double jump" ? 175 : 350;
  state.points += reward;
  state.message = `${state.trick}  +${reward}`;
  state.hold = 1.7;
  state.armed = false;
  state.height = state.pitch = state.roll = state.spin = state.duration = 0;
  state.lift = state.jumps = state.flight = 0;

  // Convert the actual incoming trajectory into forward or reverse rolling
  // speed. A sideways landing scrubs speed and leaves a brief tyre slide.
  const forward =
    state.vx * Math.sin(player.yaw) + state.vz * Math.cos(player.yaw);
  const across =
    state.vx * Math.cos(player.yaw) - state.vz * Math.sin(player.yaw);
  const direction = forward < 0 ? -1 : 1;
  player.speed = direction * Math.hypot(forward, across * 0.45);
  player.slip = -Math.atan2(across * direction, Math.abs(forward)) * 0.55;
}

export function stepStunt(
  state: Stunt,
  player: WorldDrivePose,
  dt: number,
  turn: number,
  brake: boolean,
  throttle = 0,
) {
  state.hold = Math.max(0, state.hold - dt);
  if (!state.hold) state.message = "";
  if (state.jumpQueued) {
    state.jumpQueued = false;
    if (!state.duration) launch(state, player, false);
    else if (state.jumps === 1 && state.flight < 1.2)
      secondImpulse(state, player, throttle, turn);
  }
  if (state.duration) {
    stepFlight(state, player, dt, turn, brake, throttle);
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
    launch(state, player, true);
  } else {
    state.height = Math.max(0, state.height - dt * 3);
    state.pitch = 0;
    state.armed = false;
  }
}
