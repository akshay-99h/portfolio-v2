// The coupe is 2.505 model units long at 0.76 scale. The 1.22-unit
// standing rig should be roughly 41% of that length, in every camera.
export const DRIVER_SCALE = 0.64;
export const EYE_HEIGHT = (0.609 + 0.402 + 0.083) * DRIVER_SCALE;
export const WALK_SPEED = 0.82;
export const REVERSE_SPEED = 0.56;
export const RUN_SPEED = 2.16;
export const STEP_LENGTH = 0.32;
export const RUN_STEP = 0.56;
export const THIGH = 0.283;
export const SHIN = 0.268;
export const PELVIS = 0.609;
const ANKLE = 0.066;
const TAU = 2 * Math.PI;

export function freshGait() {
  return { walk: 0, pace: 0, run: 0, seated: 0, reach: 0 };
}
export type DriverMotion = ReturnType<typeof freshGait>;

const blend = (a: number, b: number, t: number) => a + (b - a) * t;
function smooth(t: number) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

// Advance by displacement after collision resolution. The same stride
// drives input, guided routes and reversing. Turning takes short steps.
export function advanceGait(
  m: DriverMotion,
  distance: number,
  turn: number,
  dt: number,
) {
  if (dt <= 0) return;
  const speed = Math.abs(distance) / dt;
  const pivot = Math.min(1, Math.abs(turn) / dt) * (1 - smooth(speed / 0.25));
  const run = smooth((speed - WALK_SPEED) / (RUN_SPEED - WALK_SPEED));
  const moving = Math.max(Math.min(1, speed / 0.45), pivot * 0.32);
  const response = 1 - Math.exp(-dt * (moving > m.pace ? 23 : 16));
  m.pace = blend(m.pace, moving, response);
  m.run = blend(m.run, run, response);
  m.seated = m.reach = 0;
  if (m.pace < 0.001 && !moving) {
    m.pace = m.walk = m.run = 0;
    return;
  }
  // A light joystick touch shortens each step as well as reducing cadence.
  const travel =
    distance / Math.max(0.3, moving) + Math.abs(turn) * 0.18 * pivot;
  m.walk =
    (m.walk + (Math.PI * travel) / blend(STEP_LENGTH, RUN_STEP, m.run)) % TAU;
}

function foot(m: DriverMotion, side: number) {
  const phase = m.walk / TAU + (side < 0 ? 0.5 : 0);
  const u = phase - Math.round(phase);
  const d = Math.abs(u);
  const stride = (2 * blend(STEP_LENGTH, RUN_STEP, m.run)) / DRIVER_SCALE;
  // Shorter ground contact at a run leaves a flight phase between steps.
  const stance = (2 * blend(0.25, 0.195, m.run)) / stride;
  const swing = Math.max(0, (d - stance * 0.5) / (1 - stance));
  // Linear counter-travel holds the shoe stationary on the ground.
  // Ease the airborne foot past the supporting leg and back to heel strike.
  const z = (smooth(swing) - d) * Math.sign(u) * stride * m.pace;
  const lift = Math.sin(Math.PI * swing) ** 2 * m.pace;
  const pitch = lift * (Math.sin(TAU * u) * 0.44 + 0.1);
  const sit = m.seated;
  // The inner foot crosses first. Keep the other shoe on the ground until
  // the hips drop to seat height, then tuck it over the sill.
  const tuck = side > 0 ? smooth(sit * 2) : smooth((sit - 0.5) / 0.42);
  const overSill = Math.sin(tuck * Math.PI);
  return {
    z: blend(z, 0.405, tuck),
    y:
      ANKLE +
      lift * blend(0.105, 0.24, m.run) +
      0.262 * tuck +
      overSill * 0.078,
    pitch: pitch - 0.052 * tuck,
  };
}
type Foot = ReturnType<typeof foot>;

function hipLimit(foot: Foot) {
  // Keep the knee slightly bent even at the longest reach.
  return (
    foot.y + Math.sqrt(Math.max(0, (THIGH + SHIN - 0.003) ** 2 - foot.z ** 2))
  );
}

function solveLeg(foot: Foot, hip: number) {
  const down = hip - foot.y;
  const cosine =
    (down * down + foot.z * foot.z - THIGH * THIGH - SHIN * SHIN) /
    (2 * THIGH * SHIN);
  const knee = Math.acos(Math.max(-1, Math.min(1, cosine)));
  const thigh =
    -Math.atan2(foot.z, down) -
    Math.atan2(SHIN * Math.sin(knee), THIGH + SHIN * Math.cos(knee));
  return { thigh, knee, ankle: foot.pitch - thigh - knee };
}

export function stridePose(m: DriverMotion) {
  const left = foot(m, -1),
    right = foot(m, 1);
  const swing = Math.sin(m.walk) * m.pace;
  const dip = Math.sin(m.seated * Math.PI);
  // The pelvis rises over a planted foot when walking. At running speed
  // the leg compresses on contact, then extends into the flight phase.
  const support =
    PELVIS -
    blend(0.072 * swing * swing, 0.099 * m.pace - 0.05 * swing * swing, m.run) -
    0.086 * m.reach;
  const hip = Math.min(
    blend(support, 0.337, smooth(m.seated * 1.45)),
    hipLimit(left),
    hipLimit(right),
  );
  return {
    hip,
    swing,
    dip,
    left: solveLeg(left, hip),
    right: solveLeg(right, hip),
  };
}
