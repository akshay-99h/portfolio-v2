import type {
  WorldDirection,
  WorldDriveInput,
  WorldDrivePose,
} from "./developer-world";

import { REVERSE_SPEED, RUN_SPEED, WALK_SPEED } from "./world-gait.ts";

export type WorldCameraView = "isometric" | "first" | "third" | "far";
type Walker = WorldDrivePose & {
  cameraView?: WorldCameraView;
  orbit?: number;
};

// The isometric camera orbits a fixed world axis. The other three views
// store their orbit relative to the driver's body.
export function walkingViewYaw({
  cameraView,
  yaw,
  orbit = 0,
}: Pick<Walker, "cameraView" | "yaw" | "orbit">) {
  return (cameraView === "isometric" ? Math.PI + Math.PI / 4 : yaw) + orbit;
}

export type ParkedCar = Pick<WorldDrivePose, "x" | "z" | "yaw">;
type FreeSpace = (x: number, z: number, afterDark: boolean) => boolean;

// Local offsets from the center. Prefer the driver's door at -X, then try the opposite
// side, corners and bumpers when parking against a wall or beside a quay.
const EXITS = [
  [-0.95, 0],
  [0.95, 0],
  [-0.95, -0.8],
  [0.95, -0.8],
  [-0.95, 0.8],
  [0.95, 0.8],
  [0, -1.4],
  [0, 1.4],
] as const;

export function parkCar(
  current: WorldDrivePose,
  afterDark: boolean,
  canWalk: FreeSpace,
): ParkedCar | null {
  if (current.vehicle !== "rover") return null;
  const { x, z, yaw } = current;
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  for (const [side, along] of EXITS) {
    const dx = side * cos + along * sin;
    const dz = along * cos - side * sin;
    // Check the entire exit path to avoid hopping across a thin obstruction.
    let clear = true;
    for (let i = 1; i <= 16; i++) {
      if (!canWalk(x + (dx * i) / 16, z + (dz * i) / 16, afterDark)) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;
    current.x = x + dx;
    current.z = z + dz;
    current.speed = current.steering = current.slip = 0;
    return { x, z, yaw };
  }
  return null;
}

export function closeToCar(
  current: Pick<WorldDrivePose, "x" | "z">,
  parked: ParkedCar | null | undefined,
) {
  return (
    !!parked && Math.hypot(current.x - parked.x, current.z - parked.z) <= 2
  );
}

export function walkingClearance(
  parked: ParkedCar | null | undefined,
  afterDark: boolean,
  canWalk: FreeSpace,
) {
  const sin = parked ? Math.sin(parked.yaw) : 0;
  const cos = parked ? Math.cos(parked.yaw) : 1;
  return (x: number, z: number) => {
    if (parked) {
      // The shared vehicle body at 0.76 scene scale plus walking clearance.
      const dx = x - parked.x,
        dz = z - parked.z;
      const side = Math.max(0, Math.abs(dx * cos - dz * sin) - 0.48);
      const along = Math.max(0, Math.abs(dx * sin + dz * cos) - 0.96);
      if (side * side + along * along < 0.18 ** 2) return false;
    }
    return canWalk(x, z, afterDark);
  };
}

export function stepWalk(
  current: Walker,
  input: ReadonlySet<WorldDirection>,
  dt: number,
  analog: WorldDriveInput | undefined,
  afterDark: boolean,
  canWalk: FreeSpace,
  parked?: ParkedCar | null,
) {
  if (current.vehicle !== "rover" || !(dt > 0)) return;
  const throttle =
    Number(input.has("forward")) - Number(input.has("back")) ||
    (analog?.throttle ?? 0);
  const steering =
    Number(input.has("left")) - Number(input.has("right")) ||
    (analog?.steering ?? 0);
  const cameraRelative = current.cameraView !== undefined;
  const reverse = throttle < 0;
  const pace = reverse
    ? REVERSE_SPEED
    : input.has("boost")
      ? RUN_SPEED
      : WALK_SPEED;
  const strength = cameraRelative
    ? Math.min(1, Math.hypot(throttle, steering))
    : Math.abs(throttle);
  const target = input.has("brake")
    ? 0
    : (reverse ? -strength : strength) * pace;
  const view = walkingViewYaw(current);
  // Positive steering points left. Reverse walks backwards using the same
  // camera axes, so crossing through zero never flips the view.
  const heading =
    view + Math.atan2(reverse ? -steering : steering, Math.abs(throttle));
  const elapsed = Math.min(0.1, dt);
  const steps = Math.ceil(elapsed * 120);
  const h = elapsed / steps;
  const clear = walkingClearance(parked, afterDark, canWalk);

  current.steering = steering;
  current.slip = 0;
  for (let i = 0; i < steps; i++) {
    // Camera-less actors use their own steering frame.
    if (!cameraRelative) current.yaw += steering * h * 3.25;
    if (!target) {
      current.speed = 0;
      continue;
    }
    if (cameraRelative) {
      const turn = heading - current.yaw;
      const angle = Math.atan2(Math.sin(turn), Math.cos(turn));
      current.yaw += Math.sign(angle) * Math.min(Math.abs(angle), 14 * h);
      // Counter-rotate the orbit as the character turns. Holding W after
      // dragging the camera must follow a straight line, not a spiral.
      if (current.cameraView !== "isometric")
        current.orbit = view - current.yaw;
      if (target * current.speed < 0) current.speed = 0;
    }
    const delta = target - current.speed;
    current.speed += Math.sign(delta) * Math.min(Math.abs(delta), 8 * h);
    const direction = cameraRelative ? heading : current.yaw;
    const x = current.x + Math.sin(direction) * current.speed * h;
    const z = current.z + Math.cos(direction) * current.speed * h;
    const oldX = current.x,
      oldZ = current.z;
    if (clear(x, current.z)) current.x = x;
    if (clear(current.x, z)) current.z = z;
    if (Math.hypot(current.x - oldX, current.z - oldZ) < 1e-8)
      current.speed = 0;
  }
}
