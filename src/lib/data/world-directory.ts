import {
  SCENIC_ARRIVALS,
  WINDWARD_COURSE,
  WORLD_DOCKS,
  WORLD_STOPS,
  type WorldStopId,
} from "./developer-world";
import { ARCADE_ARRIVAL } from "./world-arcade";

type Arrival = { x: number; z: number; yaw: number };

export type WorldDirectoryPlace = {
  id: string;
  name: string;
  description: string;
  x: number;
  z: number;
  map: "islands" | "campus";
  destination:
    | { kind: "stop"; stop: WorldStopId }
    | { kind: "arrival"; position: Arrival }
    | { kind: "drag" }
    | { kind: "rally" };
};

export const RALLY_ARRIVAL = {
  x: WINDWARD_COURSE.start[0],
  z: WINDWARD_COURSE.start[1],
  yaw: Math.PI,
} as const;

const signalDock = WORLD_DOCKS[0];

export const WORLD_DIRECTORY: WorldDirectoryPlace[] = [
  ...WORLD_STOPS.map(
    (stop): WorldDirectoryPlace => ({
      id: stop.id,
      name: stop.name,
      description: stop.description,
      x: stop.id === "arcade" ? ARCADE_ARRIVAL.x : stop.position[0],
      z: stop.id === "arcade" ? ARCADE_ARRIVAL.z : stop.position[2],
      map: "campus",
      destination: { kind: "stop", stop: stop.id },
    }),
  ),
  {
    id: signalDock.id,
    name: signalDock.name,
    description: "Board a ship and set out across the islands.",
    x: signalDock.land[0],
    z: signalDock.land[1],
    map: "campus",
    destination: {
      kind: "arrival",
      position: {
        x: signalDock.land[0],
        z: signalDock.land[1],
        yaw: signalDock.yaw,
      },
    },
  },
  {
    id: "windward-rally",
    name: "Windward rally",
    description:
      "Drive through seven checkpoints and try to beat your best time.",
    x: RALLY_ARRIVAL.x,
    z: RALLY_ARRIVAL.z,
    map: "islands",
    destination: { kind: "rally" },
  },
  {
    id: "drag-strip",
    name: "Drag race",
    description:
      "Race the orange coupe. Shift in the green zone to pull ahead.",
    x: 0,
    z: -31,
    map: "islands",
    destination: { kind: "drag" },
  },
  ...SCENIC_ARRIVALS.map(
    (place, index): WorldDirectoryPlace => ({
      id: index === 0 ? "east-bank" : "west-orchard",
      name: place.name,
      description:
        index === 0
          ? "Cross the waterfront to the Glassworks and explore its streets after dark."
          : "Drive the open lanes along the sound and look back across the islands.",
      x: place.x,
      z: place.z,
      map: "islands",
      destination: { kind: "arrival", position: place },
    }),
  ),
];
