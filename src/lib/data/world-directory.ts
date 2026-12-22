import {
  SCENIC_ARRIVALS,
  WINDWARD_COURSE,
  WORLD_DOCKS,
  WORLD_STOPS,
  type WorldStopId,
} from "./developer-world.ts";
import { ARCADE_ARRIVAL } from "./world-arcade.ts";
import {
  AIRPORT,
  AIRPORT_ARRIVAL,
  CAPE,
  CITY_DOCK,
  GARAGE,
  GARAGE_ARRIVAL,
  SKY_PARK,
} from "./world-city.ts";

export type Arrival = { x: number; z: number; yaw: number; pitch?: number };

export type WorldDirectoryPlace = {
  id: string;
  name: string;
  description: string;
  x: number;
  z: number;
  map: "islands" | "campus" | "city";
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
  {
    id: "garage",
    name: "Garage",
    description: "Drive onto the marked bay to change your car and paint.",
    x: GARAGE.x,
    z: GARAGE.z,
    map: "city",
    destination: { kind: "arrival", position: GARAGE_ARRIVAL },
  },
  {
    id: AIRPORT.id,
    name: "Airport",
    description:
      "Walk up to an aircraft to board. Fly the runway circuit or land the helicopter on an island and explore on foot.",
    x: AIRPORT.x,
    z: AIRPORT.z,
    map: "city",
    destination: {
      kind: "arrival",
      position: AIRPORT_ARRIVAL,
    },
  },
  {
    id: "junction",
    name: "Junction",
    description:
      "Follow the boulevard east through the city to the airport bridge.",
    x: 70,
    z: -135.5,
    map: "city",
    destination: { kind: "arrival", position: { x: 70, z: -135.5, yaw: 2.06 } },
  },
  {
    id: CAPE.id,
    name: "Cape",
    description:
      "Cross the western bridge to the lighthouse and look back at the skyline.",
    x: CAPE.x,
    z: CAPE.z,
    map: "city",
    destination: {
      kind: "arrival",
      position: { x: CAPE.x + 6, z: CAPE.z, yaw: -Math.PI / 2 },
    },
  },
  {
    id: "sky-park",
    name: "Sky Park",
    description:
      "Stop on the causeway for a view of the three towers and their rooftop garden.",
    x: SKY_PARK.x,
    z: SKY_PARK.z,
    map: "city",
    destination: {
      kind: "arrival",
      position: {
        x: 0,
        z: -38,
        yaw: Math.atan2(SKY_PARK.x + 1.1, SKY_PARK.z + 38),
        pitch: 0.04,
      },
    },
  },
  {
    id: CITY_DOCK.id,
    name: CITY_DOCK.name,
    description: "Board a boat on the south shore and sail to the islands.",
    x: CITY_DOCK.land[0],
    z: CITY_DOCK.land[1],
    map: "city",
    destination: {
      kind: "arrival",
      position: {
        x: CITY_DOCK.land[0],
        z: CITY_DOCK.land[1],
        yaw: CITY_DOCK.yaw,
      },
    },
  },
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
