import type {
  WorldDirection,
  WorldDriveInput,
  WorldDrivePose,
} from "./developer-world";
import { approachingRamp, type Stunt, stepStunt } from "./world-motorsport.ts";

type Car = WorldDrivePose & { stunt: Stunt };
type FreeSpace = (x: number, z: number, afterDark: boolean) => boolean;

const MAX_SPEED = 16.5;
const CRUISE_SPEED = 9.6;
const BOOST_DRAIN = 31;
const RECHARGE = 19;

// Jump is an edge, not a held input. Key repeat is ignored by the caller and
// extra presses during the same simulation step cannot consume both jumps.
export function queueJump(stunt: Stunt) {
  if (stunt.jumps < 2) stunt.jumpQueued = true;
}

function updateBoost(state: Stunt, held: boolean, dt: number) {
  state.boosting = held && state.boost > 0;
  if (state.boosting) {
    state.boost = Math.max(0, state.boost - BOOST_DRAIN * dt);
    state.rechargeDelay = 0.65;
  } else {
    state.rechargeDelay = Math.max(0, state.rechargeDelay - dt);
    if (!held && !state.duration && state.rechargeDelay === 0) {
      state.boost = Math.min(100, state.boost + RECHARGE * dt);
    }
  }
}

function drive(
  player: Car,
  throttle: number,
  turn: number,
  brake: boolean,
  dt: number,
) {
  const boost = player.stunt.boosting;
  const sliding = brake && Math.abs(turn) > 0.13 && player.speed > 2.4;
  const target = boost
    ? MAX_SPEED
    : brake && !sliding
      ? 0
      : throttle * (throttle < 0 ? 4.5 : CRUISE_SPEED);
  const speed = Math.abs(player.speed);
  const rate = boost
    ? 17
    : brake && !sliding
      ? 21
      : player.speed * throttle < 0
        ? 18
        : sliding
          ? 3.8
          : !throttle
            ? 4.75
            : speed > Math.abs(target)
              ? 6
              : 14 - 7 * Math.min(speed / CRUISE_SPEED, 1);
  player.speed +=
    Math.sign(target - player.speed) *
    Math.min(rate * dt, Math.abs(target - player.speed));

  player.steering += (turn - player.steering) * (1 - Math.exp(-dt * 17));
  const desiredSlip = sliding ? player.steering * 0.83 : 0;
  const slip = player.slip ?? 0;
  player.slip =
    slip + (desiredSlip - slip) * (1 - Math.exp(-dt * (sliding ? 8 : 6.5)));

  // Tighter low-speed steering, a gentler arc under boost and a faster
  // rotating rear axle on the handbrake.
  const yawRate = sliding ? 3.42 : 2.98 - 1.62 * Math.min(speed / MAX_SPEED, 1);
  player.yaw +=
    player.steering *
    Math.min(speed / 2.9, 1) *
    yawRate *
    Math.sign(player.speed) *
    dt;
  const course = player.yaw - player.slip;
  player.stunt.vx = Math.sin(course) * player.speed;
  player.stunt.vz = Math.cos(course) * player.speed;
}

function fly(player: Car, turn: number, brake: boolean, dt: number) {
  const state = player.stunt;
  player.steering = 0;
  const steering =
    state.trick === "Jump" ||
    state.trick === "Double jump" ||
    state.trick === "Air roll";
  if (steering && !brake) player.yaw += turn * dt * 2.9;
  if (state.boosting) {
    // Apply thrust along the car's local forward axis. In particular, a
    // nose-up jump can turn into a sustained climb at the cost of fuel.
    const impulse = dt * 18;
    const forward = impulse * Math.cos(state.pitch);
    state.vx += forward * Math.sin(player.yaw + state.spin);
    state.vz += forward * Math.cos(player.yaw + state.spin);
    // Fade upward thrust near the top of the chase camera's range, leaving
    // the car to coast smoothly through its apex. Diving always works.
    const vertical = -impulse * Math.sin(state.pitch);
    const taper =
      vertical > 0 ? Math.max(0, Math.min(1, (4 - state.height) / 1.2)) : 1;
    state.lift = Math.min(6.7, state.lift + vertical * taper);
  }
  const speed = Math.hypot(state.vx, state.vz);
  if (speed > MAX_SPEED) {
    const scale = MAX_SPEED / speed;
    state.vx *= scale;
    state.vz *= scale;
  }
  player.speed = Math.min(MAX_SPEED, speed);
}

function move(player: Car, dt: number, afterDark: boolean, canWalk: FreeSpace) {
  const state = player.stunt;
  const nextX = player.x + state.vx * dt;
  const nextZ = player.z + state.vz * dt;
  if (canWalk(nextX, player.z, afterDark)) player.x = nextX;
  else state.vx = 0;
  if (canWalk(player.x, nextZ, afterDark)) player.z = nextZ;
  else state.vz = 0;
  // Retain motion parallel to a wall instead of freezing on contact.
  player.speed = Math.sign(player.speed) * Math.hypot(state.vx, state.vz);
}

export function stepCar(
  player: Car,
  input: ReadonlySet<WorldDirection>,
  dt: number,
  analog: WorldDriveInput | undefined,
  afterDark: boolean,
  canWalk: FreeSpace,
) {
  if (player.vehicle !== "rover" || !(dt > 0)) return;
  const throttle =
    Number(input.has("forward")) - Number(input.has("back")) ||
    (analog?.throttle ?? 0);
  const turn =
    Number(input.has("left")) - Number(input.has("right")) ||
    (analog?.steering ?? 0);
  const brake = input.has("brake");
  const boost = input.has("boost");
  const state = player.stunt;
  // Keep collision probes closer than 0.14 world units even
  // during a boosted dodge or a slow mobile frame.
  const elapsed = Math.min(0.1, dt);
  const steps = Math.ceil(elapsed * 120);
  const step = elapsed / steps;
  for (let i = 0; i < steps; i++) {
    updateBoost(state, boost, step);
    if (state.duration) fly(player, turn, brake, step);
    else drive(player, throttle, turn, brake && !approachingRamp(player), step);
    move(player, step, afterDark, canWalk);
    stepStunt(state, player, step, turn, brake, throttle);
  }
}
