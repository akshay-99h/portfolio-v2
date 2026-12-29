import {
  groundFor,
  WORLD_STOPS,
  type WorldDrivePose,
} from "./developer-world.ts";
import {
  WORLD_DIRECTORY,
  type WorldDirectoryPlace,
} from "./world-directory.ts";
import {
  REVERSE_SPEED,
  RUN_SPEED,
  RUN_STEP,
  STEP_LENGTH,
  WALK_SPEED,
} from "./world-gait.ts";
import { clearLine, distance, islandPath, type Point } from "./world-path.ts";
import {
  closeToCar,
  type ParkedCar,
  parkCar,
  walkingClearance,
} from "./world-walking.ts";

type Traveler = WorldDrivePose & {
  parked: ParkedCar | null;
  helicopter?: ParkedCar;
};
export type GuideRoute = {
  path: Point[];
  facing?: number;
  arrival: string;
  pace: number;
  reverse?: boolean;
  driveAfter?: GuideRoute;
};
export type GuidedPlayer = Traveler & {
  guideRoute: (GuideRoute & { finish: (message: string) => void }) | null;
};
type GuidePlan =
  | { kind: "reply"; message: string }
  | { kind: "stop"; message: string }
  | {
      kind: "travel";
      message: string;
      pose: ParkedCar & { parked: ParkedCar | null };
      route: GuideRoute | null;
    };

const tidy = (s: string) =>
  s.toLowerCase().replace(/[-_]/g, " ").replace(/\s+/g, " ").trim();
const destinations = new Map<string, WorldDirectoryPlace>();
const aliases: Record<string, string[]> = {
  garage: ["car garage", "shop"],
  airport: ["airfield", "runway", "air port"],
  cape: ["lighthouse"],
  "city-dock": ["marina", "city dock"],
  "sky-park": ["skypark", "garden towers", "sky garden", "skyline"],
  "signal-dock": ["dock", "harbor", "harbour", "boat", "ship"],
  "windward-rally": ["rally"],
  "drag-strip": ["race", "drag"],
  arcade: ["games"],
  contact: ["tower"],
  verify: ["test lab", "cohort lab"],
  build: ["roam line"],
};
for (const place of WORLD_DIRECTORY) {
  const stop = WORLD_STOPS.find((s) => s.id === place.id);
  for (const key of [
    place.name,
    place.id,
    stop?.proof,
    ...(aliases[place.id] ?? []),
  ]) {
    if (key) destinations.set(tidy(key), place);
  }
}
function arrival(place: WorldDirectoryPlace): Point {
  if (place.id !== "garage" && place.destination.kind === "arrival") {
    const { x, z } = place.destination.position;
    return { x, z };
  }
  return {
    x: place.x,
    z:
      place.z +
      (place.destination.kind === "stop" && place.id !== "arcade" ? 1.24 : 0),
  };
}
const reply = (message: string): GuidePlan => ({ kind: "reply", message });
const steps = [
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];
const help =
  "Try “walk forward 5 steps”, “turn left”, “drive to the airport” or “stop”.";
const blocked =
  "I can’t find a clear path there. Try another direction or open the map.";

function pathBack(player: Traveler, car: ParkedCar, night: boolean) {
  const clear = walkingClearance(car, night, groundFor(player));
  const ground = groundFor(player);
  const candidates = Array.from({ length: 12 }, (_, i) => ({
    x: car.x + 1.4 * Math.sin((i * Math.PI) / 6),
    z: car.z + 1.4 * Math.cos((i * Math.PI) / 6),
  })).sort((a, b) => distance(player, a) - distance(player, b));
  for (const door of candidates) {
    if (!clearLine(door, car, (x, z) => ground(x, z, night))) continue;
    const path = islandPath(player, door, clear);
    if (path) return path;
  }
  return null;
}

// Only accept an entire, recognised instruction. No network calls, executable
// text, or partial actions on an invalid request. Plan against a copy first.
export function planGuide(
  player: Traveler,
  input: string,
  night: boolean,
): GuidePlan {
  if (player.vehicle !== "rover") return reply("Come back on land first.");
  if (/-\s*\d/.test(input))
    return reply("Use a positive distance and say forward or backward.");
  const text = tidy(
    input
      .trim()
      .replace(/[.!?,]+$/g, "")
      .replace(/^((?:hey )?kai),/i, "$1"),
  )
    .replace(
      /^(?:hey |hi )?(?:kai )?(?:can you |could you |would you )?(?:please )?/,
      "",
    )
    .replace(/ please$/, "")
    .replace(
      /\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g,
      (word) => String(steps.indexOf(word) + 1),
    )
    .replace(/(\d) ?m\b/g, "$1 meters")
    .replace(/steps? to (?:the )?(left|right)$/, "steps $1")
    .replace(/^(?:let’s |let's )?go for a (walk|drive|run)$/, "$1 around")
    .replace(/^(show me around|explore|move around a bit)$/, "move around");
  if (/^(stop|stop moving|stop here|halt|cancel|brake|pause|wait)$/.test(text))
    return { kind: "stop", message: "Stopped. You’re in control." };
  if (/^(hi|hello|hey|help|what can you do|commands)$/.test(text))
    return reply(help);
  if (/^(where am i|where are (we|you)|location)$/.test(text)) {
    const near = WORLD_DIRECTORY.reduce((a, b) =>
      distance(player, a) < distance(player, b) ? a : b,
    );
    return reply(
      "We’re " +
        (player.parked ? "on foot" : "in the car") +
        ". The closest stop is " +
        near.name +
        ".",
    );
  }
  if (/^(where can (we|i|you) go|places|destinations)$/.test(text))
    return reply(`${WORLD_DIRECTORY.map((p) => p.name).join(", ")}.`);
  const exit = /^(get out|exit|leave)( of)?( the)?( car)?$/.test(text);
  const enter = /^(get in|get into|enter|board)( the)?( car)?$/.test(text);
  const turn = text.match(
    /^(?:turn|face|rotate|look) (left|right|around|north|south|east|west)$/,
  );
  const travel = text.match(
    /^(?:(walk|run|drive|move|go|head|take me|bring me|return|travel|back)(?: me)? )?(?:back (?!\d|by |for ))?(?:(?:over |back )?(?:to|towards?|at) )?(?:(?:the|my|our) )?(.+)$/,
  );
  const mode = travel?.[1];
  const target = travel?.[2] ?? "";
  const wander =
    target === "around" &&
    mode &&
    ["walk", "drive", "run", "move", "go"].includes(mode);
  const place = destinations.get(target);
  const back = target === "car" || target === "vehicle";
  const relative = target.match(
    /^(?:(\d{1,2}) (?:steps?|met(?:er|re)s?) )?(forward|forwards|ahead|straight|back|backwards?|left|right|north|south|east|west)(?: (?:by |for )?(\d{1,2})(?: steps?| met(?:er|re)s?)?)?$/,
  );
  if (!wander && !place && !relative && !turn && !enter && !exit && !back)
    return reply(help);
  if ((enter || back) && !player.parked)
    return reply("We’re already in the car.");
  if (exit && player.parked) return reply("We’re already on foot.");
  const next = { ...player };
  const ground = groundFor(player);
  const travelPlan = (
    message: string,
    route: GuideRoute | null,
  ): GuidePlan => ({
    kind: "travel",
    message,
    route,
    pose: { x: next.x, z: next.z, yaw: next.yaw, parked: next.parked },
  });
  let approach: Point[] | null = null;
  if ((exit || mode === "walk" || mode === "run") && !next.parked) {
    next.parked = parkCar(next, night, ground);
    if (!next.parked)
      return reply("The doors are blocked. Move the car a little first.");
    if (exit) return travelPlan("I’m out. Where should we walk?", null);
  } else if (next.parked && (enter || back || mode === "drive")) {
    const car = next.parked;
    if (
      distance(next, car) > 1.5 ||
      !clearLine(next, car, (x, z) => ground(x, z, night))
    ) {
      approach = pathBack(next, car, night);
      if (!approach)
        return reply(
          "I can’t reach the car from here. Try returning to its island first.",
        );
    }
    if (back)
      return approach
        ? travelPlan("Walking back to the car.", {
            path: approach,
            pace: WALK_SPEED,
            arrival: "I’m beside the car. Say “get in” to drive.",
          })
        : reply("The car is right here. Say “get in” to drive.");
    Object.assign(next, car);
    next.parked = null;
    if (enter && !approach)
      return travelPlan("I’m in. Where should we drive?", null);
  }

  const clear = walkingClearance(next.parked, night, ground);
  const pace = next.parked ? (mode === "run" ? RUN_SPEED : WALK_SPEED) : 10;
  const angles: Record<string, number> = {
    left: next.yaw + Math.PI / 2,
    right: next.yaw - Math.PI / 2,
    around: next.yaw + Math.PI,
    north: Math.PI,
    south: 0,
    east: Math.PI / 2,
    west: -Math.PI / 2,
  };
  if (turn)
    return travelPlan(`Turning ${turn[1]}.`, {
      path: [],
      pace,
      facing: angles[turn[1]],
      arrival: "Ready.",
    });
  let route: GuideRoute;
  let message: string;
  if (wander) {
    // Choose a short, reachable stroll from here, including on small islands.
    const path: Point[] = [];
    const lengths = next.parked
      ? [6 * STEP_LENGTH, 4 * STEP_LENGTH, 2 * STEP_LENGTH]
      : [5, 3, 1.5];
    let from: Point = next;
    for (const offset of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const yaw = next.yaw + offset;
      for (const length of lengths) {
        const end = {
          x: from.x + Math.sin(yaw) * length,
          z: from.z + Math.cos(yaw) * length,
        };
        if (clearLine(from, end, clear)) {
          path.push(end);
          from = end;
          break;
        }
      }
    }
    if (!path.length) return reply(blocked);
    message = next.parked
      ? "Let’s explore on foot."
      : "Let’s take a short drive.";
    route = { path, pace, arrival: "Back to you. Where next?" };
  } else if (enter) {
    route = { path: [], pace, arrival: "I’m in the car." };
    message = "Getting in.";
  } else if (place) {
    const end = arrival(place);
    if (distance(next, end) < 0.15 && !approach)
      return reply(`We’re already at ${place.name}.`);
    const path = islandPath(next, end, clear);
    if (!path) return reply(blocked);
    message =
      (next.parked ? (mode === "run" ? "Running" : "Walking") : "Driving") +
      " to " +
      place.name +
      ".";
    route = {
      path,
      pace,
      arrival: `We’re at ${place.name}.`,
      facing:
        place.destination.kind === "arrival" &&
        place.destination.position.pitch !== undefined
          ? place.destination.position.yaw
          : undefined,
    };
  } else if (relative) {
    const direction = relative[2];
    const count = Number(relative[1] ?? relative[3] ?? (next.parked ? 4 : 8));
    if (!count || count > 50 || (relative[1] && relative[3]))
      return reply("Pick a distance from 1 to 50 steps.");
    const facing = angles[direction] ?? next.yaw;
    const reverse = direction.startsWith("back");
    const sign = reverse ? -1 : 1;
    // A conversational step is one footfall. Bare distances retain the
    // existing map units used for navigation and driving.
    const onFootSteps =
      next.parked &&
      (/\bsteps?\b/.test(target) || (!relative[1] && !relative[3]));
    const amount =
      count *
      (onFootSteps ? (mode === "run" && !reverse ? RUN_STEP : STEP_LENGTH) : 1);
    const end = {
      x: next.x + sign * Math.sin(facing) * amount,
      z: next.z + sign * Math.cos(facing) * amount,
    };
    if (!clearLine(next, end, clear))
      return reply("That way is blocked. Try fewer steps or turn first.");
    message =
      (next.parked ? (mode === "run" ? "Running" : "Walking") : "Driving") +
      " " +
      direction +
      ".";
    route = {
      path: [end],
      pace: next.parked && reverse ? REVERSE_SPEED : pace,
      reverse,
      arrival: "Done. What’s next?",
    };
  } else return reply(help);
  if (approach) {
    Object.assign(next, player);
    return travelPlan(
      enter ? "Walking back to get in." : `Back to the car first. ${message}`,
      { path: approach, pace: WALK_SPEED, arrival: "", driveAfter: route },
    );
  }
  return travelPlan(message, route);
}

export function finishGuide(
  player: GuidedPlayer,
  message = "You’re in control.",
) {
  const route = player.guideRoute;
  if (!route) return;
  player.guideRoute = null;
  player.speed = player.steering = player.slip = 0;
  route.finish(message);
}

// The render loop drives both the guide and manual play. Recheck every
// travelled segment in case the night skyline or parked aircraft changed.
export function stepGuide(player: GuidedPlayer, dt: number, night: boolean) {
  const route = player.guideRoute;
  if (!route || dt <= 0) return;
  const elapsed = Math.min(dt, 0.1);
  const point = route.path[0];
  const goal = point
    ? Math.atan2(point.x - player.x, point.z - player.z) +
      (route.reverse ? Math.PI : 0)
    : route.facing;
  const change = (goal ?? player.yaw) - player.yaw;
  const turn = Math.atan2(Math.sin(change), Math.cos(change));
  const limit = elapsed * (player.parked ? 4.8 : 3.15);
  player.yaw += Math.max(-limit, Math.min(limit, turn));
  player.steering = Math.max(-1, Math.min(1, turn * 2));
  if (Math.abs(turn) > limit + (point ? 0.12 : 0)) {
    player.speed = 0;
    return;
  }
  if (point) {
    const length = distance(player, point);
    const pace = Math.min(
      route.pace,
      Math.abs(player.speed) + elapsed * 14,
      Math.sqrt(length * 24),
    );
    const travel = Math.min(length, pace * elapsed);
    const fraction = length > 0 ? travel / length : 1;
    const next = {
      x: player.x + (point.x - player.x) * fraction,
      z: player.z + (point.z - player.z) * fraction,
    };
    if (
      !clearLine(
        player,
        next,
        walkingClearance(player.parked, night, groundFor(player)),
      )
    ) {
      finishGuide(player, "The path is blocked. I’ve stopped here.");
      return;
    }
    player.x = next.x;
    player.z = next.z;
    player.speed = route.reverse ? -pace : pace;
    if (length - travel < 0.00001) route.path.shift();
    if (route.path.length) return;
  }
  if (route.driveAfter && player.parked) {
    const ground = groundFor(player);
    if (
      !closeToCar(player, player.parked) ||
      !clearLine(player, player.parked, (x, z) => ground(x, z, night))
    ) {
      finishGuide(player, blocked);
      return;
    }
    Object.assign(player, player.parked);
    player.parked = null;
    player.speed = player.steering = 0;
    player.guideRoute = { ...route.driveAfter, finish: route.finish };
    return;
  }
  finishGuide(player, route.arrival);
}
