import {
  FIXED_AIRPORT_OBSTACLES,
  HELICOPTER,
  helicopterBody,
} from "./airport.ts";
import {
  AIRPORT,
  CAPE,
  CITY,
  CITY_DOCK,
  CITY_SCENE,
  cityBlocks,
  GARAGE,
  inCanal,
} from "./world-city.ts";

export const WORLD_STOPS = [
  {
    id: "scope",
    name: "Planning",
    title: "Get clear on the problem.",
    description:
      "Agree on who the software is for, what the first version needs to do, and how we’ll know it works.",
    proof: "Tool Selector",
    href: "/projects/tool-selector",
    position: [-4.43, 0.16, -3.86],
    map: [42, 34],
  },
  {
    id: "build",
    name: "Workshop",
    title: "Make it real early.",
    description:
      "Try the core workflow early enough that your feedback can still change what gets built.",
    proof: "Roamline",
    href: "/projects/roamline",
    position: [-2.4, 0.16, -2.15],
    map: [48, 40],
  },
  {
    id: "verify",
    name: "Test lab",
    title: "Check the hard parts.",
    description:
      "Test the important flows, edge cases, and data handling before putting the software in users’ hands.",
    proof: "CohortLab",
    href: "/projects/cohortlab",
    position: [2.55, 0.16, -2.05],
    map: [63, 46],
  },
  {
    id: "deliver",
    name: "Launchpad",
    title: "Hand over something you can run.",
    description:
      "Get a working release and a clear handoff covering setup, ownership, and what to maintain.",
    proof: "Akxost OS",
    href: "/projects/akxost-os",
    position: [3.5, 0.16, 2.05],
    map: [65, 64],
  },
  {
    id: "library",
    name: "Library",
    title: "Read the engineering notes.",
    description:
      "I write about backend architecture, TypeScript, and the tradeoffs behind building software.",
    proof: "Writing",
    href: "/blog",
    position: [-9.6, 0.16, -2.25],
    map: [19, 31],
  },
  {
    id: "practice",
    name: "Practice room",
    title: "Build for deliberate practice.",
    description:
      "Interview Dojo breaks technical practice into short rounds with scoring and review.",
    proof: "Interview Dojo",
    href: "/projects/interview-dojo",
    position: [-9.55, 0.16, 1.78],
    map: [17, 50],
  },
  {
    id: "studio",
    name: "Image lab",
    title: "Make the steps visible.",
    description:
      "Patchbay puts image workflow steps on a canvas so you can inspect and adjust the process.",
    proof: "Patchbay",
    href: "/projects/patchbay",
    position: [21.35, 0.16, -2.1],
    map: [83, 51],
  },
  {
    id: "arcade",
    name: "Arcade",
    title: "Arcade",
    description:
      "Cross the circuit tiles or repeat the signal sequence on the ground pads.",
    proof: "Chrono Explorers",
    href: "/projects/chrono-explorers",
    position: [9.7, 0.16, -2.68],
    map: [85, 68],
  },
  {
    id: "contact",
    name: "Signal tower",
    title: "Tell me what you want to build.",
    description:
      "A short note about the problem, the people using it, and where you are today is enough to start.",
    proof: "Contact Akshay",
    href: "/contact",
    position: [0, 0.16, 7.2],
    map: [43, 83],
  },
] as const;

export type WorldStopId = (typeof WORLD_STOPS)[number]["id"];

export const WORLD_BUILDING_WIDTHS = {
  scope: 1.62,
  build: 1.78,
  verify: 1.56,
  deliver: 1.72,
  library: 1.85,
  practice: 1.31,
  studio: 1.57,
  arcade: 1.74,
  contact: 1.9,
} as const satisfies Record<WorldStopId, number>;
export const WORLD_BUILDING_HEIGHTS = {
  scope: 1.55,
  build: 1.93,
  verify: 2.35,
  deliver: 2.12,
  library: 1.78,
  practice: 1.59,
  studio: 2.52,
  arcade: 1.74,
  contact: 2.2,
} as const satisfies Record<WorldStopId, number>;

export const STATION_WALL_DEPTH = 1.33;
export const STATION_WALL_OFFSET = -0.15;

export const WORLD_ISLANDS = [
  { id: "campus", x: 0, z: -1.15, width: 11.9, depth: 10.7 },
  { id: "books", x: -9.6, z: -2.15, width: 5.75, depth: 12 },
  { id: "experiments", x: 9.65, z: -1.05, width: 5.75, depth: 13.1 },
  { id: "signal", x: -1.85, z: 7.95, width: 10.3, depth: 5.6 },
  { id: "basin", x: -22, z: -0.25, width: 17.2, depth: 13.4 },
  { id: "terraces", x: 23.7, z: -0.25, width: 18.2, depth: 15.2 },
  { id: "observatory", x: 0, z: -15, width: 18.2, depth: 15.2 },
  { id: "outpost", x: 0, z: 19, width: 20, depth: 14.8 },
  { id: "cloud-reef", x: 49, z: 11, width: 18, depth: 14 },
  { id: "mirage", x: -43, z: 17, width: 19, depth: 14 },
  { id: "aurora", x: 24, z: 29, width: 17, depth: 13 },
  { id: "windward", x: 0, z: -34, width: 33, depth: 21 },
  { id: "glassworks", x: 46, z: -6, width: 21, depth: 16 },
  { id: "orchard", x: -40, z: -0.25, width: 19, depth: 14 },
  { id: "tide-garden", x: 66, z: 25, width: 23, depth: 17 },
  { id: "arcade-court", x: 16.1, z: -14.7, width: 12.6, depth: 13.4 },
  CITY,
  AIRPORT,
  CAPE,
] as const;

export const WORLD_BRIDGES = [
  { x: 11.05, z: -8.25, width: 3.7, depth: 3.8, raise: 0.039 },
  { x: -6.36, z: -0.25, width: 2.75, depth: 3.95 },
  { x: 6.4, z: -0.25, width: 2.75, depth: 3.95 },
  { x: 0, z: 4.65, width: 3.9, depth: 2.45 },
  { x: -12.98, z: -0.25, width: 2.3, depth: 4.05 },
  { x: 13.45, z: -0.25, width: 3.7, depth: 4.05 },
  { x: 0, z: -5.75, width: 4.56, depth: 5.65 },
  { x: 0, z: 10.4, width: 4.56, depth: 4.25 },
  { x: 0, z: -23.4, width: 4.85, depth: 5.2 },
  { x: 34, z: -0.25, width: 6.8, depth: 3.8 },
  { x: -30.4, z: -0.25, width: 5.8, depth: 3.8 },
  { x: 0, z: -49, width: 6.2, depth: 19 },
  { x: 169, z: -103, width: 24, depth: 6 },
  { x: -102, z: -128, width: 21, depth: 5.6 },
] as const;

export const WORLD_LIMITS = {
  left: -150,
  right: 242,
  top: -209,
  bottom: 47,
} as const;
export const WORLD_START = {
  x: 0,
  z: 1.3,
  yaw: Math.PI,
  pitch: 0.185,
} as const;

export const SCENIC_ARRIVALS = [
  { name: "East Bank", x: 43.4, z: -3.7, yaw: 2.77 },
  { name: "West Orchard", x: -37.8, z: 1.1, yaw: -1.84 },
] as const;

export const EAST_BANK_STREETS = [
  { x: 44.75, z: -0.25, width: 17.6, depth: 3.2 },
  { x: 43.7, z: -5.7, width: 3.2, depth: 10.6 },
] as const;

export const GLASSWORKS = {
  x: 45.5,
  z: -10.65,
  width: 6.15,
  depth: 3.22,
  yaw: 0.12,
};
export const NIGHT_MARKET = {
  x: 40.15,
  z: -4.75,
  width: 2.23,
  depth: 1.09,
  yaw: 0,
};

// Keep the observatory landing lawn and the east quay open. These are
// permanent buildings, with illuminated signs added after sunset.
export const WORLD_TOWERS = [
  [-6.25, -15.1, 3.65, 9.52, 3.5],
  [-5.65, -19.35, 4.25, 9.52, 3.75],
  [6.45, -15.65, 3.95, 9.52, 3.45],
  [5.05, -19.75, 5.05, 8.21, 3.68],
  [29.45, -5.3, 4.78, 8.21, 3.72],
  [24.5, -5.78, 4.25, 9.52, 3.55],
  [37.25, -8.92, 3.8, 8.21, 3.52],
  [40.84, -10.46, 2.8, 10.83, 3.14],
  [52.35, -9.34, 4.6, 9.52, 4.16],
  [53.55, -4.55, 3.78, 6.9, 3.59],
  [50.28, -12.94, 3.12, 10.83, 2.55],
] as const;

export const QUAY_BUILDINGS = WORLD_TOWERS.map(
  ([x, z, width, height, depth], index) => ({
    x,
    z,
    width,
    height,
    depth,
    yaw: 0,
    front: 1,
    style: index % 4,
    radius: Math.hypot(width, depth) * 0.5,
  }),
);

const DAY_BUILDINGS = [
  GLASSWORKS,
  ...FIXED_AIRPORT_OBSTACLES.map((o) => ({
    ...o,
    x: o.x + AIRPORT.x,
    z: o.z + AIRPORT.z,
  })),
  { x: CAPE.x - 6, z: CAPE.z, width: 2.4, depth: 2.4, yaw: 0 },
  { x: GARAGE.x, z: GARAGE.z - 2.87, width: 7, depth: 0.3, yaw: 0 },
  ...[-1, 1].map((side) => ({
    x: GARAGE.x + side * 3.2,
    z: GARAGE.z,
    width: 0.6,
    depth: 6,
    yaw: 0,
  })),
  ...WORLD_STOPS.map(({ id, position: [x, , z] }) => ({
    x,
    z: z + STATION_WALL_OFFSET,
    width: WORLD_BUILDING_WIDTHS[id],
    depth: id === "contact" ? 1.65 : STATION_WALL_DEPTH,
    yaw: 0,
  })),
  ...QUAY_BUILDINGS,
];
const NIGHT_BUILDINGS = [...DAY_BUILDINGS, NIGHT_MARKET];
const ROVER_CLEARANCE = 0.3;
export const HELIPAD = {
  x: AIRPORT.x + HELICOPTER.x,
  z: AIRPORT.z + HELICOPTER.z,
  yaw: HELICOPTER.yaw,
};

export function insideBuilding(
  x: number,
  z: number,
  building: (typeof DAY_BUILDINGS)[number],
  clearance = ROVER_CLEARANCE,
) {
  const deltaX = x - building.x;
  const deltaZ = z - building.z;
  const range = Math.max(building.width, building.depth) * 0.72 + clearance;
  if (Math.abs(deltaX) > range || Math.abs(deltaZ) > range) return false;
  const cos = Math.cos(building.yaw);
  const sin = Math.sin(building.yaw);
  const alongWidth = Math.max(
    0,
    Math.abs(deltaX * cos - deltaZ * sin) - building.width / 2,
  );
  const alongDepth = Math.max(
    0,
    Math.abs(deltaX * sin + deltaZ * cos) - building.depth / 2,
  );
  return alongWidth ** 2 + alongDepth ** 2 < clearance ** 2;
}

type SightPoint = { x: number; y: number; z: number };

// Shorten the camera arm at the first facade, even if the camera would end
// up on the other side of a narrow block. Test the local axes of rotated lots.
export function clearBoomFraction(player: SightPoint, eye: SightPoint) {
  const dx = eye.x - player.x,
    dz = eye.z - player.z,
    dy = eye.y - player.y;
  const reach = Math.hypot(dx, dz);
  let fraction = 1;
  const buildings = player.z < -46 ? CITY_SCENE.buildings : QUAY_BUILDINGS;
  for (const b of buildings) {
    const x = player.x - b.x,
      z = player.z - b.z;
    const limit = Math.max(b.width, b.depth) * 0.72 + 0.24 + reach * fraction;
    if (Math.abs(x) > limit || Math.abs(z) > limit) continue;
    const c = Math.cos(b.yaw),
      s = Math.sin(b.yaw);
    const u = c * x - s * z,
      v = s * x + c * z;
    const w = b.width / 2 + 0.2,
      d = b.depth / 2 + 0.2;
    // Parallel rays are outside the slab or remain in it for the whole segment.
    const du = c * dx - s * dz,
      dv = s * dx + c * dz;
    if (
      (Math.abs(du) < 1e-8 && Math.abs(u) > w) ||
      (Math.abs(dv) < 1e-8 && Math.abs(v) > d)
    )
      continue;
    const tx0 = (-w - u) / (du || 1e-12),
      tx1 = (w - u) / (du || 1e-12);
    const tz0 = (-d - v) / (dv || 1e-12),
      tz1 = (d - v) / (dv || 1e-12);
    const enter = Math.max(0, Math.min(tx0, tx1), Math.min(tz0, tz1));
    const leave = Math.min(fraction, Math.max(tx0, tx1), Math.max(tz0, tz1));
    if (
      enter > leave ||
      Math.min(player.y + dy * enter, player.y + dy * leave) > b.height + 0.4
    )
      continue;
    fraction = enter;
  }
  return fraction;
}

export const WINDWARD_COURSE = {
  start: [0, -12],
  checkpoints: [
    [0, -18.6],
    [0, -24.7],
    [0, -32.1],
    [9.3, -33.1],
    [10.2, -39.4],
    [3.4, -40],
    [-6.2, -39.4],
  ],
} as const;

export const WORLD_DOCKS = [
  {
    id: "signal-dock",
    name: "Signal dock",
    land: [2.08, 6.5],
    water: [5.12, 6.5],
    yaw: Math.PI / 2,
  },
  {
    id: "terrace-dock",
    name: "Terrace dock",
    land: [25.1, 6.2],
    water: [25.1, 9.25],
    yaw: 0,
  },
  {
    id: "reef-dock",
    name: "Cloud Reef dock",
    land: [41.55, 11],
    water: [38.3, 11],
    yaw: -Math.PI / 2,
  },
  {
    id: "mirage-dock",
    name: "Mirage dock",
    land: [-35.1, 16.5],
    water: [-31.65, 16.5],
    yaw: Math.PI / 2,
  },
  {
    id: "aurora-dock",
    name: "Aurora dock",
    land: [24.5, 23.8],
    water: [24.5, 20.35],
    yaw: Math.PI,
  },
  {
    id: "tide-dock",
    name: "Tide Garden dock",
    land: [56.3, 24.5],
    water: [52.2, 24.5],
    yaw: -Math.PI / 2,
  },
  CITY_DOCK,
] as const;

export type WorldDockId = (typeof WORLD_DOCKS)[number]["id"];
export type WorldVehicle = "rover" | "ship" | "jet" | "helicopter";
export type WorldDirection =
  | "forward"
  | "back"
  | "left"
  | "right"
  | "brake"
  | "boost";
export type WorldDriveInput = { throttle: number; steering: number };
export type WorldDrivePose = {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steering: number;
  slip?: number;
  vehicle: WorldVehicle;
};

export const WORLD_KEYS: Readonly<Record<string, WorldDirection>> = {
  w: "forward",
  a: "left",
  s: "back",
  d: "right",
  arrowup: "forward",
  arrowdown: "back",
  arrowleft: "left",
  arrowright: "right",
  f: "brake",
  shift: "boost",
};

export function coastline(width: number, depth: number, seed: number) {
  return Array.from({ length: 48 }, (_, index) => {
    const angle = (index / 48) * Math.PI * 2;
    const rounding = (value: number) =>
      Math.sign(value) * Math.abs(value) ** (width >= 200 ? 0.28 : 0.53);
    const variation =
      width >= 200
        ? 1 + 0.011 * Math.sin(angle * 7 + seed)
        : 1 +
          0.046 * Math.sin(angle * 5 + seed) +
          0.022 * Math.sin(angle * 9 - seed);
    return [
      rounding(Math.cos(angle)) * (width / 2) * variation,
      rounding(Math.sin(angle)) * (depth / 2) * variation,
    ] as const;
  });
}

const SHORES = WORLD_ISLANDS.map((area, index) => ({
  ...area,
  outline: coastline(area.width, area.depth, index * 2.3 + 1),
}));

function insideShore(x: number, z: number, shore: (typeof SHORES)[number]) {
  let inside = false;
  const localX = x - shore.x;
  const localZ = z - shore.z;
  if (
    Math.abs(localX) > shore.width * 0.55 ||
    Math.abs(localZ) > shore.depth * 0.55
  )
    return false;
  const vertices = shore.outline;
  for (
    let i = 0, previous = vertices.length - 1;
    i < vertices.length;
    previous = i++
  ) {
    const [ax, az] = vertices[i];
    const [bx, bz] = vertices[previous];
    if (
      az > localZ !== bz > localZ &&
      localX < ax + ((bx - ax) * (localZ - az)) / (bz - az)
    ) {
      inside = !inside;
    }
  }
  return inside;
}

export function islandAt(x: number, z: number) {
  return SHORES.find((shore) => insideShore(x, z, shore));
}

// A helicopter away from its pad must be solid at the new site only.
// Pass null when testing terrain under the aircraft itself.
export function canWalk(
  x: number,
  z: number,
  afterDark: boolean,
  helicopter: typeof HELIPAD | null = HELIPAD,
) {
  if (
    helicopter &&
    Math.abs(helicopter.x - x) < 4.5 &&
    Math.abs(helicopter.z - z) < 4.5 &&
    insideBuilding(x, z, helicopterBody(helicopter))
  )
    return false;
  if (
    z < -50 &&
    x >= -96 &&
    x < 164 &&
    (cityBlocks(x, z)?.some((block) => insideBuilding(x, z, block)) ||
      inCanal(x, z))
  )
    return false;
  return (
    (WORLD_BRIDGES.some(
      (area) =>
        Math.abs(x - area.x) <= area.width / 2 + 0.08 &&
        Math.abs(z - area.z) <= area.depth / 2 - 0.06,
    ) ||
      islandAt(x, z) !== undefined) &&
    !(afterDark ? NIGHT_BUILDINGS : DAY_BUILDINGS).some((building) =>
      insideBuilding(x, z, building),
    )
  );
}

export function groundFor(player: { helicopter?: typeof HELIPAD }) {
  return player.helicopter
    ? (x: number, z: number, night: boolean) =>
        canWalk(x, z, night, player.helicopter)
    : canWalk;
}

export function clearRoverFromBuildings(
  player: WorldDrivePose,
  afterDark: boolean,
) {
  if (
    player.vehicle !== "rover" ||
    !(afterDark ? NIGHT_BUILDINGS : DAY_BUILDINGS).some((building) =>
      insideBuilding(player.x, player.z, building),
    )
  )
    return;

  // A change from day to night can introduce a facade around a parked rover.
  for (let radius = 0.25; radius <= 4; radius += 0.25) {
    for (let direction = 0; direction < 16; direction++) {
      const angle = (direction * Math.PI) / 8;
      const x = player.x + Math.cos(angle) * radius;
      const z = player.z + Math.sin(angle) * radius;
      if (!canWalk(x, z, afterDark)) continue;
      Object.assign(player, { x, z, speed: 0, steering: 0 });
      return;
    }
  }
}

function canSail(x: number, z: number) {
  return (
    x >= WORLD_LIMITS.left &&
    x <= WORLD_LIMITS.right &&
    z >= WORLD_LIMITS.top &&
    z <= WORLD_LIMITS.bottom &&
    !SHORES.some((shore) => insideShore(x, z, shore)) &&
    !WORLD_BRIDGES.some(
      (bridge) =>
        Math.abs(x - bridge.x) <= bridge.width / 2 + 0.2 &&
        Math.abs(z - bridge.z) <= bridge.depth / 2 + 0.2,
    )
  );
}

export function nearbyDock({ x, z, vehicle }: WorldDrivePose) {
  if (vehicle !== "ship" && vehicle !== "rover") return;
  const limit = vehicle === "ship" ? 3.2 : 2.1;
  return WORLD_DOCKS.find((dock) => {
    const [px, pz] = vehicle === "ship" ? dock.water : dock.land;
    return Math.hypot(x - px, z - pz) <= limit;
  });
}

export function stepWorldDrive(
  player: WorldDrivePose,
  directions: ReadonlySet<WorldDirection>,
  dt: number,
  analog?: WorldDriveInput,
  afterDark = false,
) {
  if (player.vehicle !== "rover" && player.vehicle !== "ship") return;
  const ship = player.vehicle === "ship";
  const throttle =
    Number(directions.has("forward")) - Number(directions.has("back")) ||
    (analog?.throttle ?? 0);
  const steering =
    Number(directions.has("left")) - Number(directions.has("right")) ||
    (analog?.steering ?? 0);
  // A pulled handbrake while turning loosens the rear tyres. The heading
  // changes before the direction of travel catches up as grip returns.
  const drifting =
    !ship &&
    directions.has("brake") &&
    Math.abs(steering) > 0.12 &&
    player.speed > 2.3;
  player.slip =
    (player.slip ?? 0) +
    ((drifting ? steering * 0.69 : 0) - (player.slip ?? 0)) *
      (1 - Math.exp(-dt * (drifting ? 7 : 5)));
  const braking = directions.has("brake") && !drifting;
  const target = braking
    ? 0
    : drifting
      ? Math.min(player.speed, throttle > 0 ? 4.5 : 0)
      : throttle * (throttle < 0 ? (ship ? 3.4 : 3) : ship ? 11.5 : 8.2);
  const opposed = player.speed * throttle < 0;
  const acceleration = drifting
    ? 2.4
    : braking
      ? 17
      : opposed
        ? 13
        : throttle
          ? ship
            ? 4.8
            : 6.5
          : ship
            ? 2.4
            : 4.1;
  const change = Math.min(acceleration * dt, Math.abs(target - player.speed));
  player.speed += Math.sign(target - player.speed) * change;
  player.steering += (steering - player.steering) * (1 - Math.exp(-dt * 11));
  if (Math.abs(player.speed) < 0.001) return;

  const turn = Math.min(Math.abs(player.speed) / 2.4, 1);
  player.yaw +=
    player.steering *
    turn *
    (ship ? 1.12 : drifting ? 2.46 : 1.76) *
    Math.sign(player.speed) *
    dt;
  const distance = player.speed * dt;
  const path = player.yaw - player.slip;
  const x = player.x + Math.sin(path) * distance;
  const z = player.z + Math.cos(path) * distance;
  const allowed = ship ? canSail : canWalk;
  const movedX = allowed(x, player.z, afterDark);
  if (movedX) player.x = x;
  const movedZ = allowed(player.x, z, afterDark);
  if (movedZ) player.z = z;
  if (
    (!movedX && !movedZ) ||
    Math.abs(x - player.x) + Math.abs(z - player.z) > Math.abs(distance) * 0.7
  ) {
    player.speed *= 0.36;
  }
}

export function nearbyWorldStop(x: number, z: number, afterDark = false) {
  let nearest: WorldPlaceId | null = null;
  let limit = 2.05 ** 2;
  for (const stop of WORLD_PLACES) {
    if ("nightOnly" in stop && !afterDark) continue;
    const distance = (x - stop.position[0]) ** 2 + (z - stop.position[2]) ** 2;
    if (distance > Math.min(limit, ("map" in stop ? 2.05 : 1.25) ** 2))
      continue;
    limit = distance;
    nearest = stop.id;
  }
  return nearest;
}

export const WORLD_FINDS = [
  {
    id: "brief",
    name: "A pencilled brief",
    title: "Name the first real workflow.",
    description:
      "Start with one person, one job, and what they need to get done. That gives a prototype something concrete to prove.",
    proof: "Tool Selector",
    href: "/projects/tool-selector",
    position: [-1.65, 0.16, 0.65],
  },
  {
    id: "trail",
    name: "A route sample",
    title: "Real data has gaps.",
    description:
      "A recorded route can jump or double back. In Roamline, inspecting the map and its playback together makes bad segments easier to spot.",
    proof: "Roamline",
    href: "/projects/roamline",
    position: [-4.1, 0.16, -2.4],
  },
  {
    id: "fixture",
    name: "A sample event file",
    title: "Make a bug easy to replay.",
    description:
      "A small, repeatable input helps you check edge cases. CohortLab includes sample data you can load without using a private dataset.",
    proof: "CohortLab",
    href: "/projects/cohortlab",
    position: [4.1, 0.16, -0.9],
  },
  {
    id: "journal",
    name: "Notes by the pier",
    title: "Leave the reasoning with the code.",
    description:
      "A short note about constraints and trade-offs lets the next person see why a choice was made.",
    proof: "Writing",
    href: "/blog",
    position: [-8, 0.16, -0.95],
  },
  {
    id: "handoff",
    name: "A release checklist",
    title: "Make the first run repeatable.",
    description:
      "Setup, a quick smoke test, and the steps to recover belong in the same handoff as the code.",
    proof: "Akxost OS",
    href: "/projects/akxost-os",
    position: [1.66, 0.16, 6.65],
  },
  {
    id: "circuit",
    name: "Practice circuit",
    title: "Make progress visible.",
    description:
      "Interview Dojo keeps a record of short practice rounds so you can see what to work on next.",
    proof: "Interview Dojo",
    href: "/projects/interview-dojo",
    position: [-23.1, 0.16, 1.7],
  },
  {
    id: "observatory",
    name: "The observatory",
    title: "Pick tools around the workflow.",
    description:
      "The same technology can be a good fit for one job and a poor fit for another. Start with the constraints.",
    proof: "Developer toolkit",
    href: "/tech",
    position: [1.93, 0.16, -16.25],
  },
  {
    id: "outpost",
    name: "Southern outpost",
    title: "Make the first step easy.",
    description:
      "Chrono Explorers breaks maths practice into short challenges with a clear next puzzle.",
    proof: "Chrono Explorers",
    href: "/projects/chrono-explorers",
    position: [-1.35, 0.16, 20.5],
  },
  {
    id: "terraces",
    name: "Far terrace",
    title: "See what ran and why.",
    description:
      "Patchbay lets you inspect the individual steps of an image workflow alongside its output.",
    proof: "Patchbay",
    href: "/projects/patchbay",
    position: [27.4, 0.16, 1.7],
  },
  {
    id: "relay-reef",
    name: "Reef relay",
    title: "Repair the circuit.",
    description: "Use all three relays to get a signal across the reef.",
    proof: "Circuit Run",
    href: "/world#arcade",
    game: "circuit",
    position: [47, 0.16, 10.8],
  },
  {
    id: "mirage-signal",
    name: "Mirage signal",
    title: "Catch the transmission.",
    description: "Remember the beacon sequence and send it back.",
    proof: "Pulse Sequence",
    href: "/world#arcade",
    game: "pulse",
    position: [-42, 0.16, 16],
  },
  {
    id: "aurora-log",
    name: "Aurora log",
    title: "Leave a trail others can follow.",
    description:
      "A record of where you went and how you got there makes exploration easier to share.",
    proof: "Roamline",
    href: "/projects/roamline",
    position: [22.5, 0.16, 29.1],
  },
  {
    id: "windward",
    name: "Windward overlook",
    title: "Looking out from Windward.",
    description:
      "From here you can see the observatory and the bridges you drove across to get here.",
    proof: "Developer toolkit",
    href: "/tech",
    position: [5.3, 0.16, -38.5],
  },
  {
    id: "glassworks",
    name: "The Glassworks",
    title: "Light through the roof.",
    description:
      "The Glassworks is a sheltered place to see the lights come on around the east bank.",
    proof: "Patchbay",
    href: "/projects/patchbay",
    position: [46.5, 0.16, -8],
  },
  {
    id: "orchard",
    name: "West Orchard",
    title: "An orchard facing the sound.",
    description:
      "The open lanes here are wide enough to turn around and look back across the islands.",
    proof: "Writing",
    href: "/blog",
    position: [-42.5, 0.16, 2.4],
  },
  {
    id: "tide-garden",
    name: "Tide Garden",
    title: "The far shore.",
    description:
      "Take the boat here from Signal dock or sail in from the other islands. Walk the shore for the best view back across the water.",
    proof: "Roamline",
    href: "/projects/roamline",
    position: [68, 0.16, 24.4],
  },
  {
    id: "night-market",
    name: "Night market",
    title: "The market opens after dark.",
    description:
      "This courtyard is the first of three night stops. Follow the street lights east to Taxi dispatch, or head uphill to the Signal relay.",
    proof: "Circuit Run",
    href: "/world#arcade",
    game: "circuit",
    position: [41.45, 0.16, -4.15],
    nightOnly: true,
  },
  {
    id: "taxi-dispatch",
    name: "Taxi dispatch",
    title: "Last ride across East Bank.",
    description:
      "The dispatch log tracks each cab around the waterfront loop. The marked centre of the avenue is open for the rover.",
    proof: "Roamline",
    href: "/projects/roamline",
    position: [49.7, 0.16, -2.65],
    nightOnly: true,
  },
  {
    id: "east-bank-relay",
    name: "Signal relay",
    title: "Send a signal through the city.",
    description:
      "Repeat the relay’s light sequence to send the transmission across East Bank.",
    proof: "Pulse Sequence",
    href: "/world#arcade",
    game: "pulse",
    position: [45.42, 0.16, -7.25],
    nightOnly: true,
  },
] as const;

export const NIGHT_FINDS = WORLD_FINDS.filter((find) => "nightOnly" in find);
export const DAY_FINDS = WORLD_FINDS.filter((find) => !("nightOnly" in find));

export type WorldPlaceId = WorldStopId | (typeof WORLD_FINDS)[number]["id"];
export const WORLD_PLACES = [...WORLD_STOPS, ...WORLD_FINDS];

export const WORLD_TOUR_PATH = [
  [0, -5.2],
  [0, -3.6],
  [0, -1.4],
  [0.55, 0.5],
  [0.82, 2.08],
  [0.12, 2.93],
  [-1.48, 2.09],
  [-3.15, 2.4],
  [-4.9, 1.64],
  [-5.1, 0.29],
  [-5.72, -0.25],
  [-6.54, -0.25],
  [-7.22, -0.25],
  [-8.76, -0.25],
  [-10.8, -0.25],
  [-12.98, -0.25],
  [-15.5, -0.25],
  [-18.6, -0.52],
  [-21.15, -1.0],
  [-22.5, -0.25],
  [-21.17, 0.85],
  [-18.2, 0.53],
  [-15.5, -0.25],
  [-12.98, -0.25],
  [-10.8, -0.25],
  [-8.18, -0.38],
  [-7.22, -0.25],
  [-6.55, -0.25],
  [-5.69, -0.25],
  [-4.37, -0.38],
  [-2.55, -0.63],
  [-0.55, -0.82],
  [1.32, -0.62],
  [3.58, -0.25],
  [5.58, -0.25],
  [6.56, -0.25],
  [7.34, -0.25],
  [8.65, -0.52],
  [10.7, -0.3],
  [13.45, -0.25],
  [16.1, -0.25],
  [18.7, -0.42],
  [21.15, -0.51],
  [23.8, 0.27],
] as const;

// Leave the forecourt and join the campus route at the north bridge.
export const CITY_APPROACH = [
  [GARAGE.x, GARAGE.z + 6.4],
  [GARAGE.x, -114],
  [-7.7, -112.28],
  [-3, -113.04],
  [-0.45, -112.52],
  [0, -109],
  [0, -96],
  [0, -67],
  [0, -42],
  [0, -24],
  [0, -12],
  WORLD_TOUR_PATH[0],
] as const;

export const WORLD_TOUR = [
  {
    id: "scope",
    label: "Plan",
    at: 0.072,
    line: "Start with one workflow and a clear definition of done.",
    preview: {
      src: "/work-previews/tool-selector-roadmap.png",
      position: [-1.73, 0.16, 3.59],
      yaw: 0.74,
      screenHeight: 1.59,
      glow: "#67f8e1",
      alt: "Tool Selector showing the roadmap builder and an example software stack",
    },
  },
  {
    id: "library",
    label: "Research",
    at: 0.164,
    line: "Trace the constraints and write down the decisions that matter.",
  },
  {
    id: "build",
    label: "Build",
    at: 0.62,
    line: "Put a working prototype in people’s hands early.",
    preview: {
      src: "/work-previews/roamline-studio-2026.jpg",
      position: [-0.42, 0.16, 1.31],
      yaw: 1.35,
      glow: "#6bf3ed",
      alt: "Roamline playing a sample trip with a route map and timeline",
    },
  },
  {
    id: "verify",
    label: "Test",
    at: 0.72,
    line: "Exercise the edge cases with repeatable inputs.",
    preview: {
      src: "/work-previews/cohortlab-report.png",
      position: [4.92, 0.16, -1.54],
      yaw: 0.83,
      screenHeight: 1.4,
      glow: "#ffcc91",
      alt: "CohortLab showing a weekly retention report built from sample event data",
    },
  },
  {
    id: "studio",
    label: "Release",
    at: 0.89,
    line: "Ship a working system with setup and handoff someone can use.",
    preview: {
      src: "/work-previews/patchbay-workflow.jpg",
      position: [20.44, 0.16, 1.27],
      yaw: 1.48,
      glow: "#8af1ce",
      alt: "Patchbay showing the steps, reference image, and output of a sample image workflow",
    },
  },
] as const;

export const WORLD_EXHIBITS = WORLD_TOUR.flatMap((chapter) => {
  if (!("preview" in chapter)) return [];
  const stop = WORLD_STOPS.find(({ id }) => id === chapter.id);
  return stop ? [{ ...chapter.preview, stop }] : [];
});

export function nearbyWorldExhibit(x: number, z: number) {
  let nearest: (typeof WORLD_EXHIBITS)[number] | undefined;
  let limit = 4.75 ** 2;
  for (const exhibit of WORLD_EXHIBITS) {
    const [px, , pz] = exhibit.position;
    const distance = (px - x) ** 2 + (pz - z) ** 2;
    if (distance >= limit) continue;
    limit = distance;
    nearest = exhibit;
  }
  return nearest;
}
