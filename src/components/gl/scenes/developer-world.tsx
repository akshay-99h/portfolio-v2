"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useEffect, useMemo, useRef } from "react";
import {
  CatmullRomCurve3,
  type DirectionalLight,
  type Group,
  MathUtils,
  Object3D,
  OrthographicCamera,
  PerspectiveCamera,
  Raycaster,
  Vector3,
} from "three";

import { SceneCanvas } from "@/components/gl/scene-canvas";
import {
  CITY_APPROACH,
  DAY_FINDS,
  groundFor,
  HELIPAD,
  nearbyDock,
  nearbyWorldStop,
  STATION_WALL_DEPTH,
  STATION_WALL_OFFSET,
  stepWorldDrive,
  WINDWARD_COURSE,
  WORLD_BUILDING_WIDTHS,
  WORLD_EXHIBITS,
  WORLD_FINDS,
  WORLD_START,
  WORLD_STOPS,
  WORLD_TOUR,
  WORLD_TOUR_PATH,
  type WorldDirection,
  type WorldDockId,
  type WorldDriveInput,
  type WorldDrivePose,
  type WorldPlaceId,
  type WorldStopId,
} from "@/lib/data/developer-world";
import type { VehicleSpec } from "@/lib/data/garage";
import {
  type GroundArcadeState,
  type GroundTile,
  groundTileAt,
  isArcadeCourt,
} from "@/lib/data/world-arcade";
import {
  followWalkRoute,
  onAirfield,
  type Pilot,
  type WalkRoute,
} from "@/lib/data/world-boarding";
import {
  AIRPORT,
  AIRPORT_ARRIVAL,
  CAPE,
  CITY,
  GARAGE,
} from "@/lib/data/world-city";
import {
  type Aircraft,
  type Flight,
  stepFlight,
} from "@/lib/data/world-flight";
import {
  advanceGait,
  DRIVER_SCALE,
  EYE_HEIGHT,
  freshGait,
} from "@/lib/data/world-gait";
import {
  finishGuide,
  type GuidedPlayer,
  stepGuide,
} from "@/lib/data/world-guide";
import { stepCar } from "@/lib/data/world-handling";
import {
  type Sprint,
  STRIP,
  type Stunt,
  stepSprint,
} from "@/lib/data/world-motorsport";
import { BOARDING_END, boarding } from "@/lib/data/world-opening";
import type { WorldTheme } from "@/lib/data/world-themes";
import { type ParkedCar, stepWalk } from "@/lib/data/world-walking";
import { CityTraffic } from "./city-traffic";
import { CubeRover } from "./cube-rover";
import { ProjectExhibit } from "./developer-exhibit";
import { Landscape } from "./developer-landscape";
import { NeonSign } from "./east-bank";
import { GroundArcade } from "./ground-arcade";
import { WorldAirport } from "./world-airport";
import { WorldCape } from "./world-cape";
import { WorldDriver } from "./world-driver";
import { WorldGarage } from "./world-garage";
import { DragStrip, JumpRamps } from "./world-motorsport";
import { WorldRoads } from "./world-roads";
import { WorldDocks, WorldShip } from "./world-ship";

type WorldCameraView = "isometric" | "first" | "third" | "far";

type WorldPose = WorldDrivePose & {
  cameraView: WorldCameraView;
  mode: "roam" | "tour";
  tourProgress: number;
  introProgress: number;
  closingProgress: number;
  pitch: number;
  orbit: number;
  zoom: number;
  keys: Map<string, WorldDirection>;
  analog: WorldDriveInput;
  sprint: Sprint | null;
  stunt: Stunt;
  paused: boolean;
  parked: ParkedCar | null;
  helicopter?: ParkedCar;
  flight: Pilot | null;
  walkRoute: WalkRoute | null;
  guideRoute: GuidedPlayer["guideRoute"];
};

type WorldTelemetry = {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  dock: WorldDockId | null;
  helicopter?: ParkedCar;
  phase?: Flight["phase"];
  site?: Flight["site"];
  blocked?: boolean;
  altitude?: number;
  walkingTo?: Aircraft;
};

type DeveloperWorldProps = {
  vehicleSpec: VehicleSpec;
  garageOpen: boolean;
  roaming: boolean;
  arcade: GroundArcadeState;
  onArcadeTile: (tile: GroundTile) => void;
  pose: RefObject<WorldPose>;
  theme: WorldTheme;
  checkpoint: number | null;
  sprintActive: boolean;
  connect: (invalidate: () => void) => () => void;
  onUnavailable: () => void;
  onSelect: (id: WorldPlaceId) => void;
  onProject: (href: string) => void;
  activeExhibit?: WorldPlaceId;
  framedExhibit?: WorldStopId | null;
  onNearby: (id: WorldPlaceId | null) => void;
  onPosition: (position: WorldTelemetry) => void;
};

const TRACK_COLOR = "#9af5d3";
const JOURNEY = new CatmullRomCurve3(
  WORLD_TOUR_PATH.map(([x, z]) => new Vector3(x, 0.49, z)),
);
JOURNEY.arcLengthDivisions = 800;
const CAUSEWAY = new CatmullRomCurve3(
  CITY_APPROACH.map(([x, z]) => new Vector3(x, 0.505, z)),
);
const STARTING_CAR = CAUSEWAY.getPointAt(0);
CAUSEWAY.arcLengthDivisions = 800;

// Top surfaces of the flat scenery outside the road meshes.
function walkingSurface(x: number, z: number) {
  if (isArcadeCourt(x, z)) return groundTileAt(x, z) ? 0.208 : 0.185;
  const dx = Math.abs(x - GARAGE.x);
  if (dx < 3.32 && Math.abs(z - GARAGE.z) < 2.99) return 0.19;
  if (dx < 3.47 && Math.abs(z - GARAGE.z - 5.2) < 2.22) return 0.184;
  if (
    Math.abs(x - CITY.x) < CITY.width / 2 &&
    Math.abs(z - CITY.z) < CITY.depth / 2
  )
    return 0.18;
  if (onAirfield({ x, z })) {
    if (Math.hypot(x - HELIPAD.x, z - HELIPAD.z) < 3.76) return 0.196;
    return Math.abs(z - AIRPORT.z + 8) < 3 ? 0.183 : 0.175;
  }
  return 0.16;
}

function Block({
  at,
  size,
  color,
  radius = 0.07,
}: {
  at: [number, number, number];
  size: [number, number, number];
  color: string;
  radius?: number;
}) {
  return (
    <RoundedBox
      args={size}
      castShadow={size[1] >= 0.15}
      receiveShadow
      position={at}
      radius={Math.min(radius, Math.min(...size) * 0.49)}
      smoothness={2}
    >
      <meshStandardMaterial color={color} roughness={0.62} metalness={0.12} />
    </RoundedBox>
  );
}

function StationBuilding({ kind }: { kind: WorldStopId }) {
  switch (kind) {
    case "scope":
      return (
        <group position={[-0.13, 0.13, -0.15]} rotation={[0, 0.22, 0]}>
          <Block at={[0, 0.13, 0]} size={[1.42, 0.23, 1.12]} color="#30555b" />
          <Block at={[0, 0.29, 0]} size={[1.24, 0.13, 0.97]} color="#bed3c5" />
          <Block
            at={[0, 0.37, -0.04]}
            size={[1.02, 0.055, 0.72]}
            color="#7ba8a0"
            radius={0.02}
          />
          {[-0.23, -0.03, 0.17].map((z) => (
            <Block
              key={z}
              at={[-0.07, 0.413, z]}
              size={[0.62, 0.022, 0.047]}
              color="#205a59"
              radius={0.008}
            />
          ))}
        </group>
      );
    case "build":
      return (
        <group position={[-0.11, 0.17, -0.34]}>
          <Block at={[0, 0.15, 0]} size={[1.65, 0.26, 1.18]} color="#376063" />
          <Block
            at={[-0.04, 0.65, -0.22]}
            size={[1.42, 0.89, 0.38]}
            color="#8caea4"
          />
          <Block
            at={[-0.04, 0.65, 0.008]}
            size={[1.18, 0.65, 0.1]}
            color="#12373e"
            radius={0.031}
          />
          {[0.47, 0.63, 0.78].map((y, i) => (
            <Block
              key={y}
              at={[-0.19 + i * 0.08, y, 0.07]}
              size={[0.65 - i * 0.13, 0.045, 0.02]}
              color="#5cead6"
              radius={0.009}
            />
          ))}
          <Block
            at={[0.07, 0.29, 0.4]}
            size={[0.9, 0.15, 0.31]}
            color="#bbd4c7"
            radius={0.045}
          />
        </group>
      );
    case "verify":
      return (
        <group position={[0.07, 0.16, -0.16]}>
          <Block at={[0, 0.14, 0]} size={[1.51, 0.25, 1.29]} color="#466c6c" />
          {[-0.58, 0.58].map((x) => (
            <Block
              key={x}
              at={[x, 0.62, -0.11]}
              size={[0.24, 0.95, 0.33]}
              color="#a4c7bd"
            />
          ))}
          <Block
            at={[0, 1.12, -0.11]}
            size={[1.42, 0.21, 0.35]}
            color="#c9e0d1"
          />
          <Block
            at={[0, 0.22, 0.24]}
            size={[0.69, 0.13, 0.59]}
            color="#a6c0b4"
            radius={0.041}
          />
          <mesh position={[0, 0.83, 0.065]}>
            <boxGeometry args={[0.86, 0.043, 0.028]} />
            <meshBasicMaterial color={TRACK_COLOR} toneMapped={false} />
          </mesh>
        </group>
      );
    case "deliver":
      return (
        <group position={[0.15, 0.14, 0.01]}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.68, 0.76, 0.25, 12]} />
            <meshStandardMaterial color="#59918b" roughness={0.55} />
          </mesh>
          <Block at={[0, 0.6, 0]} size={[0.53, 0.95, 0.53]} color="#bfddcd" />
          <Block at={[0, 1.05, 0]} size={[0.31, 0.24, 0.31]} color="#6cebd4" />
          {[0.43, 0.82].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.46, 0.025, 6, 32]} />
              <meshBasicMaterial color={TRACK_COLOR} toneMapped={false} />
            </mesh>
          ))}
        </group>
      );
    case "library":
      return (
        <group position={[0, 0, -0.19]}>
          <Block at={[0, 0.13, 0]} size={[1.77, 0.24, 1.32]} color="#466f68" />
          {[-0.64, -0.33, 0, 0.32, 0.64].map((x, index) => (
            <Block
              key={x}
              at={[x, 0.77 + (index % 2) * 0.1, -0.11]}
              size={[0.22, 1.05 + (index % 2) * 0.22, 0.69]}
              color={index % 2 ? "#61a39b" : "#c0d6bf"}
            />
          ))}
          <Block
            at={[0, 0.43, 0.34]}
            size={[1.59, 0.09, 0.22]}
            color="#1f4c46"
            radius={0.02}
          />
        </group>
      );
    case "practice":
      return (
        <group position={[0, 0, -0.18]}>
          <Block at={[0, 0.13, 0]} size={[1.62, 0.24, 1.25]} color="#466f68" />
          {[-0.46, 0, 0.46].map((x, index) => (
            <group key={x} position={[x, 0, 0]}>
              <Block
                at={[0, 0.45, 0.29 - index * 0.1]}
                size={[0.36, 0.42, 0.47]}
                color="#729d8e"
              />
              <Block
                at={[0, 0.78, 0.15 - index * 0.1]}
                size={[0.35, 0.35, 0.15]}
                color={index === 1 ? "#5cebd4" : "#c3d8be"}
              />
            </group>
          ))}
        </group>
      );
    case "studio":
      return (
        <group position={[0, 0, -0.18]}>
          <Block at={[0, 0.13, 0]} size={[1.73, 0.24, 1.3]} color="#466f68" />
          <Block
            at={[0, 0.76, -0.24]}
            size={[1.65, 0.98, 0.19]}
            color="#a4c7bd"
          />
          <Block
            at={[0, 0.76, -0.116]}
            size={[1.44, 0.74, 0.075]}
            color="#173b42"
            radius={0.03}
          />
          {[-0.47, 0, 0.47].map((x, index) => (
            <Block
              key={x}
              at={[x, 0.76 + (index === 1 ? 0.16 : -0.02), -0.062]}
              size={[0.26, 0.16, 0.04]}
              color={index === 1 ? "#5cebd4" : "#b9d9cb"}
              radius={0.02}
            />
          ))}
          <Block
            at={[0, 0.76, -0.07]}
            size={[1, 0.026, 0.024]}
            color="#65a49e"
            radius={0.01}
          />
        </group>
      );
    case "arcade":
      return (
        <group position={[0, 0, -0.19]} rotation={[0, -0.18, 0]}>
          <Block at={[0, 0.19, 0]} size={[1.73, 0.24, 1.31]} color="#466f68" />
          <Block
            at={[0, 0.87, -0.19]}
            size={[1.03, 1.35, 0.72]}
            color="#8ab7a6"
          />
          <Block
            at={[0, 1.03, 0.18]}
            size={[0.83, 0.56, 0.16]}
            color="#143940"
            radius={0.065}
          />
          <Block
            at={[0, 0.59, 0.36]}
            size={[1.02, 0.18, 0.46]}
            color="#c3dbc3"
          />
          <Block
            at={[-0.29, 0.725, 0.39]}
            size={[0.13, 0.16, 0.13]}
            color={TRACK_COLOR}
          />
          {[-0.19, 0.08, 0.24].map((x, i) => (
            <Block
              key={x}
              at={[x, 0.98 + (i % 2) * 0.17, 0.27]}
              size={[0.13, 0.12, 0.03]}
              color={TRACK_COLOR}
              radius={0.012}
            />
          ))}
        </group>
      );
    case "contact":
      return (
        <group position={[0, 0, -0.2]}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.83, 0.96, 0.25, 12]} />
            <meshStandardMaterial color="#497b71" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.94, 0]}>
            <cylinderGeometry args={[0.31, 0.52, 1.63, 10]} />
            <meshStandardMaterial color="#b4d4be" roughness={0.48} />
          </mesh>
          <Block at={[0, 1.83, 0]} size={[0.74, 0.31, 0.74]} color="#28605d" />
          <Block
            at={[0, 2.03, 0]}
            size={[0.42, 0.18, 0.42]}
            color={TRACK_COLOR}
          />
          {[1.7, 2.2].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.66, 0.027, 6, 28]} />
              <meshBasicMaterial color={TRACK_COLOR} toneMapped={false} />
            </mesh>
          ))}
        </group>
      );
  }
}

const BUILDINGS = {
  scope: {
    wall: "#c5bca7",
    roof: "#405e5b",
    glass: "#9ebbb3",
    height: 0.79,
  },
  build: {
    wall: "#aa846b",
    roof: "#4b5040",
    glass: "#93aaa9",
    height: 1.11,
  },
  verify: {
    wall: "#c9c7aa",
    roof: "#485d51",
    glass: "#8aaba1",
    height: 1.36,
  },
  deliver: {
    wall: "#c2b29a",
    roof: "#47666a",
    glass: "#92b2b1",
    height: 1.54,
  },
  library: {
    wall: "#b49b7f",
    roof: "#805b49",
    glass: "#a9b8a8",
    height: 1.04,
  },
  practice: {
    wall: "#bcb097",
    roof: "#435e52",
    glass: "#9bb3a1",
    height: 0.85,
  },
  studio: {
    wall: "#d3c6a8",
    roof: "#495847",
    glass: "#9ab4b6",
    height: 1.53,
  },
  arcade: {
    wall: "#a5aaa4",
    roof: "#4e5555",
    glass: "#baa49b",
    height: 1.13,
  },
} as const;

function BuildingDetails({
  kind,
  theme,
  width,
  height,
  gabled,
}: {
  kind: WorldStopId;
  theme: WorldTheme;
  width: number;
  height: number;
  gabled: boolean;
}) {
  const panel = theme.id === "night" ? "#315066" : "#b7ad91";
  return (
    <>
      {theme.id === "night" && (
        <>
          <mesh position={[0, height + 0.17, 0.711]}>
            <boxGeometry args={[width + 0.12, 0.022, 0.027]} />
            <meshBasicMaterial
              color={
                kind === "scope" || kind === "library" ? "#ff677f" : "#79ffec"
              }
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0.19, 0.636]}>
            <boxGeometry args={[width * 0.87, 0.022, 0.018]} />
            <meshBasicMaterial color="#65bada" toneMapped={false} />
          </mesh>
        </>
      )}
      <Block
        at={[0, 0.15, 0.55]}
        size={[width + 0.04, 0.14, 0.16]}
        color={theme.trim}
        radius={0.012}
      />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Block
            at={[side * width * 0.46, height / 2 + 0.13, 0.53]}
            size={[0.065, height * 0.94, 0.063]}
            color={theme.trim}
            radius={0.012}
          />
          <mesh
            position={[side * (width * 0.52), height * 0.62, -0.2]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <boxGeometry args={[0.65, height * 0.39, 0.045]} />
            <meshStandardMaterial
              color={theme.glass}
              roughness={0.27}
              metalness={0.32}
              emissive={theme.glass}
              emissiveIntensity={theme.id === "night" ? 0.85 : 0.09}
            />
          </mesh>
          {[-0.46, -0.18, 0.13].map((z) => (
            <Block
              key={z}
              at={[side * (width * 0.53), height * 0.62, z]}
              size={[0.045, height * 0.4, 0.028]}
              color={theme.trim}
              radius={0.008}
            />
          ))}
          <Block
            at={[side * (width * 0.53), height * 0.43, -0.18]}
            size={[0.07, 0.046, 0.75]}
            color={theme.trim}
            radius={0.008}
          />
          <Block
            at={[side * width * 0.34, height * 0.91, 0.61]}
            size={[0.16, 0.19, 0.095]}
            color={theme.trim}
            radius={0.02}
          />
          <mesh position={[side * width * 0.34, height * 0.91, 0.663]}>
            <boxGeometry args={[0.092, 0.093, 0.014]} />
            <meshBasicMaterial
              color={theme.id === "night" && side < 0 ? "#ff6381" : theme.glass}
              toneMapped={false}
            />
          </mesh>
          {gabled && (
            <group
              position={[side * width * 0.26, height + 0.356, -0.16]}
              rotation={[0, 0, -side * 0.34]}
            >
              {[-0.64, -0.28, 0.08, 0.44, 0.72].map((z) => (
                <Block
                  key={z}
                  at={[0, 0, z]}
                  size={[width * 0.58, theme.snow ? 0.028 : 0.02, 0.032]}
                  color={theme.snow ? theme.ground : theme.trim}
                  radius={0.008}
                />
              ))}
            </group>
          )}
        </group>
      ))}
      {!gabled && (
        <>
          <Block
            at={[0, height + 0.271, -0.15]}
            size={[width * 0.94, 0.024, 1.2]}
            color={theme.snow ? theme.ground : panel}
            radius={0.01}
          />
          <Block
            at={[-0.22, height + 0.35, -0.35]}
            size={[0.39, 0.13, 0.44]}
            color={theme.trim}
            radius={0.018}
          />
        </>
      )}
      {kind !== "studio" && kind !== "verify" && (
        <Block
          at={[0, 0.065, 0.68]}
          size={[width * 0.55, 0.1, 0.16]}
          color={panel}
          radius={0.015}
        />
      )}
    </>
  );
}

function Landmark({ kind, theme }: { kind: WorldStopId; theme: WorldTheme }) {
  if (kind === "contact") {
    return (
      <group>
        <Block at={[0, 0.12, 0]} size={[1.65, 0.24, 1.5]} color="#d5b07b" />
        <StationBuilding kind={kind} />
        <Block at={[0, 0.42, 0.27]} size={[0.19, 0.51, 0.08]} color="#226578" />
      </group>
    );
  }

  const design = BUILDINGS[kind];
  const { height } = design;
  const width = WORLD_BUILDING_WIDTHS[kind];
  const wall = theme.id === "night" ? "#36475d" : design.wall;
  const roof = theme.snow
    ? theme.ground
    : theme.id === "night"
      ? theme.trim
      : design.roof;
  const glass = theme.id === "summer" ? design.glass : theme.glass;
  const gabled = kind === "build" || kind === "library" || kind === "practice";
  const glassFront = kind === "verify" || kind === "studio";
  const bayDoor = kind === "build" || kind === "deliver";
  return (
    <group>
      <Block
        at={[0, 0.065, 0]}
        size={[width + 0.19, 0.13, 1.75]}
        color="#ac8e61"
      />
      <Block
        at={[0, height / 2 + 0.115, STATION_WALL_OFFSET]}
        size={[width, height, STATION_WALL_DEPTH]}
        color={wall}
      />
      {glassFront ? (
        <group>
          <Block
            at={[0, height * 0.58, 0.542]}
            size={[width * 0.9, height * 0.74, 0.085]}
            color="#184755"
          />
          <Block
            at={[0, height * 0.58, 0.589]}
            size={[width * 0.84, height * 0.66, 0.07]}
            color={glass}
          />
          {[-0.28, 0, 0.28].map((offset) => (
            <Block
              key={offset}
              at={[width * offset, height * 0.58, 0.641]}
              size={[0.052, height * 0.68, 0.05]}
              color="#285e62"
            />
          ))}
          <Block
            at={[0, height * 0.58, 0.652]}
            size={[width * 0.84, 0.059, 0.061]}
            color="#2f6371"
          />
        </group>
      ) : bayDoor ? (
        <group>
          <Block
            at={[0, height * 0.53, 0.55]}
            size={[width * 0.72, height * 0.86, 0.085]}
            color="#243b48"
          />
          {[0.25, 0.39, 0.53, 0.67, 0.81].map((level) => (
            <Block
              key={level}
              at={[0, height * level, 0.601]}
              size={[width * 0.63, 0.075, 0.046]}
              color={level === 0.81 ? glass : "#5b8391"}
            />
          ))}
        </group>
      ) : (
        <group>
          {[-0.31, 0.31].map((offset) => (
            <group
              key={offset}
              position={[width * offset, height * 0.64 + 0.1, 0.545]}
            >
              <Block
                at={[0, 0, 0]}
                size={[0.38, 0.37, 0.052]}
                color="#184755"
              />
              <Block
                at={[0, 0, 0.032]}
                size={[0.29, 0.29, 0.041]}
                color={glass}
              />
            </group>
          ))}
          <Block
            at={[0, 0.4, 0.54]}
            size={[0.33, 0.58, 0.065]}
            color="#29484b"
          />
        </group>
      )}
      {gabled ? (
        [-1, 1].map((side) => (
          <group
            key={side}
            position={[side * width * 0.26, height + 0.29, -0.16]}
            rotation={[0, 0, -side * 0.34]}
          >
            <Block
              at={[0, 0, 0]}
              size={[width * 0.59, 0.12, 1.61]}
              color={roof}
            />
          </group>
        ))
      ) : (
        <Block
          at={[0, height + 0.18, -0.16]}
          size={[width + 0.22, 0.18, 1.63]}
          color={roof}
        />
      )}
      {(kind === "scope" || kind === "library" || kind === "arcade") && (
        <group position={[0, height, 0.72]}>
          <Block
            at={[0, -0.03, 0]}
            size={[width * 0.88, 0.093, 0.45]}
            color={roof}
          />
          {[-0.36, 0.36].map((offset) => (
            <Block
              key={offset}
              at={[width * offset, -height * 0.47, 0.17]}
              size={[0.054, height * 0.96, 0.057]}
              color="#967150"
            />
          ))}
        </group>
      )}
      {kind === "deliver" && (
        <group position={[0.51, height + 0.23, -0.4]}>
          <Block
            at={[0, 0.37, 0]}
            size={[0.075, 0.74, 0.075]}
            color="#173c4c"
          />
          <Block at={[0, 0.54, 0]} size={[0.56, 0.047, 0.07]} color={glass} />
          <mesh position={[0, 0.78, 0]}>
            <sphereGeometry args={[0.078, 10, 8]} />
            <meshBasicMaterial color="#ffcf75" />
          </mesh>
        </group>
      )}
      {kind === "arcade" && (
        <NeonSign
          at={[0, height + 0.36, 0.665]}
          title="ARCADE"
          width={1.44}
          color={theme.track}
        />
      )}
      <BuildingDetails
        kind={kind}
        theme={theme}
        width={width}
        height={height}
        gabled={gabled}
      />
    </group>
  );
}

function WorldModel({
  vehicleSpec,
  garageOpen,
  roaming: freeDrive,
  arcade,
  onArcadeTile,
  pose,
  theme,
  checkpoint,
  sprintActive,
  connect,
  onUnavailable,
  onSelect,
  onProject,
  activeExhibit,
  framedExhibit,
  onNearby,
  onPosition,
}: DeveloperWorldProps) {
  const cube = useRef<Group>(null);
  const trick = useRef<Group>(null);
  const outline = useRef(false);
  const driver = useRef<Group>(null);
  const motion = useRef(freshGait());
  const roads = useRef<Group>(null);
  const floorProbe = useMemo(
    () => new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.36),
    [],
  );
  const door = useRef(0);
  const exhaust = useRef<Group>(null);
  const wheels = useRef<Group>(null);
  const framed = WORLD_EXHIBITS.find(({ stop }) => stop.id === framedExhibit);
  const sunlight = useRef<DirectionalLight>(null);
  const headlights = useRef<Group>(null);
  const beamTarget = useMemo(() => new Object3D(), []);
  const lightTarget = useMemo(() => new Object3D(), []);
  const ship = useRef<Group>(null);
  const moored = useRef<Group>(null);
  const canvas = useThree((state) => state.gl.domElement);
  const sceneCamera = useThree((state) => state.camera);
  const perspective = useRef(sceneCamera);
  const isometric = useMemo(
    () => new OrthographicCamera(-4, 4, 4, -4, 0.1, 320),
    [],
  );
  const invalidate = useThree((state) => state.invalidate);
  const state = useMemo(
    () => ({
      look: new Vector3(0, 0.22, 0),
      targetLook: new Vector3(),
      eye: new Vector3(),
      satellite: new Vector3(),
      tangent: new Vector3(),
      initialized: false,
      piloting: false,
      lastView: "tour" as WorldCameraView | "tour" | "monitor" | "garage",
      nearby: null as WorldPlaceId | null,
      wheelSpin: 0,
      nextTelemetry: 0,
      pedestrian: false,
      floor: 0.184,
    }),
    [],
  );

  useEffect(() => {
    const disconnect = connect(invalidate);
    canvas.addEventListener("webglcontextlost", onUnavailable);
    const animation = window.setInterval(invalidate, 80);
    return () => {
      canvas.removeEventListener("webglcontextlost", onUnavailable);
      window.clearInterval(animation);
      disconnect();
    };
  }, [canvas, connect, invalidate, onUnavailable]);

  useFrame(({ camera: currentCamera, set, size, clock, scene }, delta) => {
    const current = pose.current;
    const roaming = current.mode === "roam";
    let parked = roaming ? current.parked : null;
    const flight = roaming ? current.flight : null;
    const airfield = roaming && !flight && onAirfield(current);
    const view = roaming
      ? garageOpen
        ? "garage"
        : framed
          ? "monitor"
          : current.cameraView
      : "tour";
    const camera = view === "isometric" ? isometric : perspective.current;
    if (camera !== currentCamera) set({ camera });
    const dt = Math.min(delta || 1 / 30, 0.067);
    const switchView = view !== state.lastView;
    const visualCut =
      !!flight !== state.piloting ||
      (flight && view === "first") ||
      (switchView &&
        (view === "garage" ||
          state.lastView === "garage" ||
          view === "tour" ||
          state.lastView === "tour" ||
          view === "first" ||
          state.lastView === "first" ||
          view === "isometric" ||
          state.lastView === "isometric")) ||
      (roaming &&
        Math.hypot(current.x - state.look.x, current.z - state.look.z) > 16);
    const easing =
      state.initialized && !visualCut ? 1 - Math.exp(-9.5 * dt) : 1;
    state.lastView = view;
    state.piloting = !!flight;
    const { look, targetLook, eye, satellite, tangent } = state;
    const aspect = size.width / Math.max(size.height, 1);
    const zoomScale = 100 / current.zoom;
    const arcadeFraming =
      view === "isometric"
        ? 1 -
          MathUtils.smoothstep(
            Math.hypot(current.x - 15.5, current.z + 13.25),
            5,
            9.7,
          )
        : 0;
    if (view === "isometric") {
      const downtown =
        theme.id === "night" && aspect < 0.8
          ? 1 -
            MathUtils.smoothstep(
              Math.hypot(current.x - 44, current.z + 5),
              7,
              15,
            )
          : 0;
      const onFoot = parked ? 1 - arcadeFraming : 0;
      const span = flight
        ? Math.max(11, 6.8 / aspect) * zoomScale
        : Math.max(
            4.6 - 1.1 * onFoot,
            (2.85 -
              0.55 * onFoot +
              Math.max(1.05 * downtown, 2.35 * arcadeFraming)) /
              aspect,
          ) * zoomScale;
      if (isometric.top !== span || isometric.right !== span * aspect) {
        isometric.left = -span * aspect;
        isometric.right = span * aspect;
        isometric.top = span;
        isometric.bottom = -span;
        isometric.updateProjectionMatrix();
      }
    } else if (camera instanceof PerspectiveCamera) {
      const fov =
        view === "first"
          ? MathUtils.clamp((aspect < 0.8 ? 68 : 57) * zoomScale, 39, 94)
          : view === "third" || view === "far"
            ? flight
              ? (aspect < 0.8 ? 68 : 57) +
                Math.min(7, Math.abs(current.speed) * 0.22)
              : (aspect < 0.8 ? 62 : 50) + Math.abs(current.speed) * 0.83
            : 42;
      if (camera.fov !== fov || camera.aspect !== aspect) {
        camera.fov = fov;
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      }
    }

    const sailing = roaming && current.vehicle === "ship";
    if (roaming) {
      if (!current.paused) {
        if (current.sprint) {
          const race = current.sprint;
          stepSprint(race, dt);
          current.speed = race.speed;
          current.x = STRIP.lane;
          current.z = STRIP.start - race.distance;
          current.yaw = Math.PI;
        } else {
          const input = new Set(current.keys.values());
          if (
            input.size ||
            current.analog.throttle ||
            current.analog.steering
          ) {
            current.walkRoute = null;
            finishGuide(current);
          }
          if (flight) {
            stepFlight(current, flight, input, dt, current.analog);
          } else if (sailing)
            stepWorldDrive(
              current,
              input,
              dt,
              current.analog,
              theme.id === "night",
            );
          else if (current.guideRoute) {
            stepGuide(current, dt, theme.id === "night");
            if (!current.guideRoute || current.parked !== parked)
              state.nextTelemetry = 0;
            parked = current.parked;
          } else if (parked && current.walkRoute) followWalkRoute(current, dt);
          else if (parked)
            stepWalk(
              current,
              input,
              dt,
              current.analog,
              theme.id === "night",
              groundFor(current),
              parked,
            );
          else
            stepCar(
              current,
              input,
              dt,
              current.analog,
              theme.id === "night",
              groundFor(current),
            );
        }
      }
      const now = performance.now();
      if (now >= state.nextTelemetry) {
        state.nextTelemetry = now + 100;
        onPosition({
          x: current.x,
          z: current.z,
          yaw: current.yaw,
          speed: current.speed,
          dock: nearbyDock(current)?.id ?? null,
          helicopter: current.helicopter,
          phase: flight?.phase,
          site: flight?.site,
          blocked: flight?.blocked,
          altitude: flight?.altitude,
          walkingTo: current.walkRoute?.kind,
        });
      }
    }

    // Measure actual progress after physics and path following. A blocked
    // step, boarding, or changing the camera must never spin the legs.
    if (driver.current && parked && !flight) {
      const body = driver.current;
      const dx = current.x - body.position.x;
      const dz = current.z - body.position.z;
      const distance = Math.hypot(dx, dz);
      if (!state.pedestrian || distance > 0.65) {
        motion.current = freshGait();
      } else if (!current.paused) {
        const forward = dx * Math.sin(current.yaw) + dz * Math.cos(current.yaw);
        const rotation = current.yaw - body.rotation.y;
        advanceGait(
          motion.current,
          forward < 0 ? -distance : distance,
          Math.atan2(Math.sin(rotation), Math.cos(rotation)),
          dt,
        );
      }
      if (!state.pedestrian || distance > 0) {
        const { x, z } = current;
        // Sample the actual road ribbons so elevated bridges and the arcade
        // approach carry the shoes with them. Grass is lower than the asphalt.
        floorProbe.ray.origin.set(x, 0.4, z);
        const road =
          roads.current &&
          floorProbe.intersectObjects(roads.current.children, false)[0];
        state.floor = Math.max(road?.point.y ?? 0, walkingSurface(x, z));
      }
      body.position.set(current.x, state.floor + 0.001, current.z);
      body.rotation.y = current.yaw;
    }
    state.pedestrian = !!parked && !flight;

    const nearby =
      roaming && !sailing && !flight
        ? nearbyWorldStop(current.x, current.z, theme.id === "night")
        : null;
    if (nearby !== state.nearby) {
      state.nearby = nearby;
      onNearby(nearby);
    }

    const stunt = current.stunt;
    const lift = flight?.altitude ?? (roaming && !sailing ? stunt.height : 0);
    let facing = current.yaw;
    if (roaming) {
      satellite.set(current.x, sailing ? -0.28 : 0.505 + lift, current.z);
      if (flight) {
        const jet = flight.kind === "jet";
        const yaw = facing + current.orbit;
        const height = lift + (jet ? 1.5 : 1.6);
        if (view === "first") {
          const seat = jet ? 2.4 : 0.86;
          eye.set(
            current.x + Math.sin(facing) * seat,
            height,
            current.z + Math.cos(facing) * seat,
          );
          targetLook.set(
            eye.x + Math.sin(yaw) * 4,
            eye.y - 4 * (current.pitch + flight.pitch * 0.76),
            eye.z + Math.cos(yaw) * 4,
          );
        } else if (view === "isometric") {
          const azimuth = Math.PI / 4 + current.orbit;
          targetLook.set(current.x, height, current.z);
          eye.set(
            current.x + Math.sin(azimuth) * 48,
            height + 43,
            current.z + Math.cos(azimuth) * 48,
          );
        } else {
          // Keep the wings and rotor in the shorter dimension of the viewport.
          const far = view === "far";
          const distance =
            Math.max(jet ? 12.8 : 10.6, (jet ? 8.8 : 7.2) / aspect) *
            Math.max(0.8, zoomScale) *
            (far ? 1.65 : 1);
          // Tip the chase camera down during a hover so the projected skid
          // position remains visible throughout a vertical approach.
          const hover =
            !jet && flight.phase === "flying"
              ? (1 - MathUtils.smoothstep(Math.abs(current.speed), 1, 9)) *
                MathUtils.smoothstep(lift, 0, 5)
              : 0;
          const elevation = Math.min(
            1.45,
            current.pitch + (far ? 0.52 : 0.24) + hover * (far ? 0.56 : 0.83),
          );
          const lead =
            Math.min(distance * 0.13, 2.6) *
            Math.cos(current.orbit) *
            (1 - hover);
          targetLook.set(
            current.x + Math.sin(facing) * lead,
            height + 0.42 - hover * Math.min(4, lift * 0.45),
            current.z + Math.cos(facing) * lead,
          );
          eye.set(
            targetLook.x - Math.sin(yaw) * distance * Math.cos(elevation),
            targetLook.y + Math.sin(elevation) * distance,
            targetLook.z - Math.cos(yaw) * distance * Math.cos(elevation),
          );
        }
      } else if (view === "garage") {
        const narrow = aspect < 0.8;
        const landscape = size.height <= 576 && size.width >= 560;
        const offset = landscape ? 1.04 : 0;
        eye.set(
          current.x + 1.85 + offset,
          1.56,
          current.z + (narrow ? 4.65 : 2.77) - offset * 0.6,
        );
        targetLook.set(
          current.x + offset,
          0.16 - (narrow ? 0.22 : 0) + offset * 0.4,
          current.z - offset * 0.6,
        );
      } else if (view === "monitor" && framed) {
        const [x, y, z] = framed.position;
        const range =
          Math.max(4.1, 3.0 / aspect) * (1 + (150 - current.zoom) / 150);
        targetLook.set(
          x,
          y + ("screenHeight" in framed ? framed.screenHeight : 1.12),
          z,
        );
        eye.set(
          x + Math.sin(framed.yaw) * range * 0.87,
          targetLook.y + range * 0.49,
          z + Math.cos(framed.yaw) * range * 0.87,
        );
      } else if (view === "isometric") {
        const azimuth = Math.PI / 4 + current.orbit;
        const lead = aspect < 0.8 ? 0.95 : 0;
        const courtOffset = aspect < 0.8 ? 3.15 : 2.45;
        targetLook
          .set(
            current.x + courtOffset * arcadeFraming,
            0.34 + lift * 0.72,
            current.z - 1.35 * arcadeFraming,
          )
          .addScaledVector(
            tangent.set(Math.sin(facing), 0, Math.cos(facing)),
            lead,
          );
        eye.set(
          targetLook.x + Math.sin(azimuth) * 16,
          targetLook.y + 16 / Math.SQRT2,
          targetLook.z + Math.cos(azimuth) * 16,
        );
      } else if (view === "first") {
        const yaw = facing + current.orbit;
        eye.set(
          current.x + Math.sin(facing) * 0.28,
          sailing ? 0.38 : parked ? state.floor + EYE_HEIGHT : 1.15 + lift,
          current.z + Math.cos(facing) * 0.28,
        );
        targetLook.copy(eye);
        targetLook.x += Math.sin(yaw) * 4;
        targetLook.z += Math.cos(yaw) * 4;
        targetLook.y +=
          (WORLD_START.pitch - current.pitch) * 2.4 -
          (aspect < 0.8 ? 0.56 : 0.12);
      } else {
        const far = view === "far";
        // Show both aircraft on arrival, then track closer as the pilot
        // approaches either cabin. Portrait screens need more room for wings.
        const apron =
          airfield && !far
            ? 1 -
              MathUtils.smoothstep(
                Math.hypot(
                  current.x - AIRPORT_ARRIVAL.x,
                  current.z - AIRPORT_ARRIVAL.z,
                ),
                0.95,
                parked ? 4.4 : 8,
              )
            : 0;
        const besideHelicopter = !!(
          parked &&
          current.helicopter &&
          Math.hypot(
            current.x - current.helicopter.x,
            current.z - current.helicopter.z,
          ) < 5
        );
        const drivingDistance =
          Math.max(
            sailing ? 6.25 : parked ? 2.58 : 4.78,
            (parked ? 1.4 : 2.75) / aspect,
          ) *
          (far ? 1.68 : 1) *
          (airfield ? (parked ? 1.65 : 1.95) : besideHelicopter ? 1.45 : 1);
        const overview = Math.max(
          size.height < 400 ? 18 : 12.4,
          (aspect < 0.8 ? 15.6 : 19.8) / aspect,
        );
        const distance =
          zoomScale *
          MathUtils.lerp(
            drivingDistance,
            Math.max(drivingDistance, overview),
            apron * (parked ? 0.75 : 1),
          );
        const pitch = Math.min(
          1.25,
          current.pitch +
            (far ? 0.29 : 0) +
            (sailing
              ? 0.13
              : airfield
                ? 0.32 + apron * 0.14
                : besideHelicopter
                  ? 0.36
                  : 0),
        );
        const horizontal = Math.cos(pitch) * distance;
        const chaseYaw = facing + Math.PI + current.orbit;
        // Frame both lanes at the lights. Orbit around the car on a swipe.
        const lead =
          (parked ? 0.31 : 0.87) * Math.max(0, Math.cos(current.orbit));
        targetLook.set(
          (current.sprint ? 0 : current.x) + Math.sin(facing) * lead,
          sailing ? 0.26 : parked ? state.floor + 0.46 : 0.94 + lift * 0.87,
          current.z + Math.cos(facing) * lead,
        );
        eye.set(
          targetLook.x + Math.sin(chaseYaw) * horizontal,
          targetLook.y + Math.sin(pitch) * distance,
          targetLook.z + Math.cos(chaseYaw) * horizontal,
        );
      }
    } else {
      const progress = current.tourProgress;
      JOURNEY.getPointAt(progress, satellite);
      JOURNEY.getTangentAt(progress, tangent);
      const approach = MathUtils.smoothstep(
        current.introProgress,
        BOARDING_END,
        1,
      );
      if (current.introProgress < 1) {
        CAUSEWAY.getPointAt(approach, satellite);
        CAUSEWAY.getTangentAt(approach, tangent);
      }

      facing = Math.atan2(tangent.x, tangent.z);
      current.x = satellite.x;
      current.z = satellite.z;
      current.yaw = facing;

      const wide = Math.min(1, Math.max(0, (aspect - 0.9) / 0.55));
      const opening = Math.max(0, 1 - progress * 12);
      const turn = Math.sin(progress * Math.PI * 1.7);
      const basin = Math.exp(-(((progress - 0.37) / 0.115) ** 2));
      const coastApproach = Math.min(1, Math.max(0, (progress - 0.79) / 0.19));
      const elevation = coastApproach ** 2 * (3 - 2 * coastApproach);
      const lift =
        4.15 + opening * 3.85 + wide * 0.8 + elevation * 2.5 + basin * 1.9;
      const behind =
        5.05 +
        opening * 3.1 +
        Math.max(0, 0.85 - aspect) * 4.5 +
        basin * 2.2 -
        elevation * 2.9;
      const right = 3.15 + turn * 1.5 + elevation * 4.7 + opening * 1.1;
      const compact = size.width <= 720 || aspect <= 0.8;
      const chapter = WORLD_TOUR.findLast(({ at }) => progress >= at);
      const display = chapter && "preview" in chapter ? chapter.preview : null;
      const distance = display
        ? Math.hypot(
            display.position[0] - satellite.x,
            display.position[2] - satellite.z,
          )
        : 0;
      // Keep the screen framed on approach, then release the camera as the rover drives on.
      const framing = display
        ? 1 - MathUtils.smoothstep(distance, 5.8, 10.5)
        : 0;
      const blend =
        framing *
        MathUtils.clamp(1.03 - distance * 0.045, 0.78, 1) *
        (compact ? 1 : 0.9);
      const pullBack = framing * Math.max(0, distance - 2.7) * 0.42;
      const focusX =
        ((display?.position[0] ?? satellite.x) - satellite.x) * blend;
      const focusZ =
        ((display?.position[2] ?? satellite.z) - satellite.z) * blend;
      const frameX = 0.38 + wide * (2.5 + opening * 0.75);
      targetLook.set(
        satellite.x +
          focusX -
          frameX * MathUtils.lerp(1, compact ? 0.04 : 0.46, framing),
        MathUtils.lerp(
          0.66 + (1 - wide) * (0.54 * opening),
          compact ? 0.84 : 1.02,
          framing,
        ),
        satellite.z + focusZ - MathUtils.lerp(0.72, 0.15, framing),
      );
      eye.set(
        satellite.x + right + focusX * 0.83,
        lift + framing * 0.16 + pullBack * 0.49,
        satellite.z + behind + focusZ * 0.83 + pullBack,
      );
      if (current.introProgress < 1) {
        const walk = MathUtils.smoothstep(
          current.introProgress,
          0,
          BOARDING_END * 0.67,
        );
        const portrait = aspect <= 1.12 || size.width <= 720;
        const depart = MathUtils.smoothstep(approach, 0, 0.16);
        const cross = MathUtils.smoothstep(approach, 0.68, 1);
        const orbit =
          MathUtils.lerp(portrait ? -1.08 : -0.61, -0.77, walk) -
          depart * 2.26 +
          cross * 2.98;
        // Keep the whole approach in frame on tablets as well as phones.
        // The near shoulder and the opposite bumper set the horizontal bounds.
        const zoom =
          MathUtils.lerp(
            Math.max(portrait ? 5.8 : 5.12, (portrait ? 5.12 : 7.75) / aspect),
            Math.max(3.08, 3.85 / aspect),
            walk,
          ) +
          depart * 4;
        const pan =
          (1 - walk) * (portrait ? 0.7 : 1.21) +
          (portrait ? 0.17 : 0.36) * (1 - depart);
        const lookX = satellite.x - pan * Math.cos(0.72);
        const lookZ = satellite.z - pan * Math.sin(0.72);
        const drive = 1 - cross;
        targetLook.lerp(
          tangent.set(
            lookX,
            0.57 +
              (portrait ? Math.min(0.95, 0.48 / aspect) : 0) * (1 - walk) +
              0.35 * depart,
            lookZ,
          ),
          drive,
        );
        eye.lerp(
          tangent.set(
            lookX + Math.sin(orbit) * zoom,
            1.52 + 0.36 * (1 - walk) + 4.1 * depart,
            lookZ + Math.cos(orbit) * zoom,
          ),
          drive,
        );
      }
      const climb = MathUtils.smoothstep(current.closingProgress, 0, 1);
      if (climb) {
        const distance = Math.max(4.78, 2.75 / aspect);
        const height = 0.94 + Math.sin(WORLD_START.pitch) * distance;
        eye.lerp(
          tangent.set(
            satellite.x + 0.87 - distance * Math.cos(WORLD_START.pitch),
            height,
            satellite.z,
          ),
          climb,
        );
        eye.y += Math.sin(climb * Math.PI) * 5;
        targetLook.lerp(
          tangent.set(satellite.x + 0.87, 0.94, satellite.z),
          climb,
        );
        facing = MathUtils.lerp(facing, Math.PI / 2, climb);
      }
    }

    // Follow the player with the high-resolution part of the shadow map.
    if (sunlight.current) {
      const x = Math.round(satellite.x * 16) / 16;
      const z = Math.round(satellite.z * 16) / 16;
      const height = flight?.altitude ?? 0;
      lightTarget.position.set(x, height, z);
      sunlight.current.position.set(x - 11, height + 8, z - 10);
    }
    // At cruising altitude the ground-level fog would hide entire islands.
    if (scene.fog && "near" in scene.fog) {
      const altitude = MathUtils.smoothstep(flight?.altitude ?? 0, 0, 16);
      scene.fog.near = (theme.id === "night" ? 19 : 29) + 50 * altitude;
      scene.fog.far = (theme.id === "night" ? 90 : 132) + 152 * altitude;
    }
    look.lerp(targetLook, easing);
    camera.position.lerp(eye, easing);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    state.initialized = true;

    let settling =
      look.distanceToSquared(targetLook) > 0.00004 ||
      camera.position.distanceToSquared(eye) > 0.00008;
    if (cube.current) {
      outline.current =
        !parked &&
        !garageOpen &&
        (roaming || current.introProgress > BOARDING_END);
      cube.current.visible = !sailing && (view !== "first" || !!parked);
      if (parked) {
        satellite.set(parked.x, 0.505, parked.z);
        facing = parked.yaw;
      }
      // Keep the parked door aligned to the driver's hand even when scrolling backwards quickly.
      const anchored = !roaming && current.introProgress <= BOARDING_END;
      const distance = cube.current.position.distanceTo(satellite) * easing;
      cube.current.position.lerp(satellite, anchored ? 1 : easing);
      cube.current.scale.setScalar(0.76);
      state.wheelSpin +=
        (parked || (!roaming && current.introProgress <= BOARDING_END)
          ? 0
          : roaming
            ? current.speed * dt
            : Math.min(distance, 0.6)) /
        (0.215 * cube.current.scale.x);
      for (const wheel of wheels.current?.children ?? []) {
        wheel.rotation.x = state.wheelSpin;
        wheel.rotation.y =
          wheel.position.z > 0 && roaming && !parked
            ? current.steering * 0.33
            : 0;
      }
      const yaw = cube.current.rotation.y;
      cube.current.rotation.y +=
        Math.atan2(Math.sin(facing - yaw), Math.cos(facing - yaw)) *
        (anchored ? 1 : easing);
      settling ||= cube.current.position.distanceToSquared(satellite) > 0.00004;
    }

    if (driver.current) {
      const body = driver.current;
      const entering = !roaming && current.introProgress < BOARDING_END;
      body.visible = entering || (!!parked && !flight && view !== "first");
      door.current = 0;
      if (entering) {
        const frame = boarding(current.introProgress / BOARDING_END);
        door.current = frame.door;
        body.position.set(
          STARTING_CAR.x + frame.x,
          0.185,
          STARTING_CAR.z + frame.z,
        );
        body.rotation.y = frame.yaw;
        motion.current.walk = frame.walk;
        motion.current.seated = frame.seated;
        motion.current.pace = frame.pace;
        motion.current.reach = frame.reach;
        motion.current.run = 0;
        body.visible = frame.seated < 1 || frame.door > 0.08;
      }
    }
    if (exhaust.current) {
      exhaust.current.visible =
        roaming && !parked && !sailing && stunt.boosting;
      exhaust.current.scale.z = 0.97 + 0.21 * Math.sin(clock.elapsedTime * 51);
    }
    if (trick.current) {
      trick.current.rotation.set(
        roaming ? stunt.pitch : 0,
        roaming ? stunt.spin : 0,
        roaming ? stunt.roll : 0,
        "YXZ",
      );
    }
    if (headlights.current) {
      headlights.current.visible =
        !sailing &&
        !parked &&
        (roaming || current.introProgress >= BOARDING_END * 0.8);
      headlights.current.position.copy(satellite);
      headlights.current.rotation.y = facing;
    }
    if (ship.current) {
      ship.current.visible = sailing && view !== "first";
      if (sailing) {
        ship.current.position.copy(satellite);
        ship.current.position.y += Math.sin(clock.elapsedTime * 1.92) * 0.06;
        ship.current.rotation.set(
          Math.sin(clock.elapsedTime * 1.7) * 0.042,
          facing,
          current.steering * 0.074,
        );
      }
    }
    if (moored.current) moored.current.visible = !sailing;
    if (
      settling ||
      (roaming &&
        !current.paused &&
        ((flight && flight.phase !== "parked") ||
          (parked && motion.current.pace > 0.001) ||
          current.guideRoute ||
          current.walkRoute ||
          current.sprint?.finish === null ||
          stunt.duration > 0 ||
          (!parked && stunt.boost < 100) ||
          stunt.jumpQueued ||
          Math.abs(current.analog.throttle) > 0.001 ||
          Math.abs(current.analog.steering) > 0.001 ||
          current.keys.size > 0 ||
          Math.abs(current.speed) > 0.01))
    )
      invalidate();
  }, -1);

  const gates = WINDWARD_COURSE.checkpoints;
  const nextGate = checkpoint === null ? undefined : gates[checkpoint];

  return (
    <>
      <Landscape theme={theme} />
      <GroundArcade state={arcade} pose={pose} onChoose={onArcadeTile} />
      <group ref={roads}>
        <WorldRoads night={theme.id === "night"} />
      </group>
      {sprintActive ? (
        <DragStrip pose={pose} night={theme.id === "night"} />
      ) : freeDrive ? (
        <JumpRamps />
      ) : null}
      <CityTraffic pose={pose} night={theme.id === "night"} />
      <WorldDocks />
      <group position={[GARAGE.x, 0, GARAGE.z]}>
        <pointLight
          position={[-1.6, 2.75, 5.33]}
          intensity={theme.id === "night" ? 8 : 3.6}
          color="#fff0dd"
          distance={7}
        />
        <pointLight
          position={[1.5, 2.45, 1]}
          intensity={4.2}
          color="#e6f8ff"
          distance={5}
        />
        <WorldGarage night={theme.id === "night"} />
      </group>
      <group position={[AIRPORT.x, 0, AIRPORT.z]}>
        <WorldAirport pose={pose} night={theme.id === "night"} />
      </group>
      <group position={[CAPE.x, 0, CAPE.z]}>
        <WorldCape night={theme.id === "night"} />
      </group>
      <group ref={driver} scale={DRIVER_SCALE} visible={false}>
        <WorldDriver motion={motion} />
      </group>
      {theme.id === "night" && (
        <group ref={headlights}>
          <primitive object={beamTarget} position={[0, -0.38, 4]} />
          <spotLight
            position={[0, 0.02, 0.91]}
            target={beamTarget}
            color="#d4f1ff"
            intensity={28}
            distance={8}
            angle={0.49}
            penumbra={0.72}
          />
        </group>
      )}
      <group
        ref={moored}
        position={[5.72, -0.28, 6.5]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <WorldShip night={theme.id === "night"} />
      </group>
      <group ref={ship} visible={false}>
        <WorldShip pose={pose} night={theme.id === "night"} />
      </group>
      <hemisphereLight
        args={[theme.fill, theme.trim, theme.id === "night" ? 1.26 : 1.36]}
      />
      <primitive object={lightTarget} />
      <directionalLight
        ref={sunlight}
        target={lightTarget}
        castShadow
        color={theme.sun}
        intensity={
          theme.id === "night" ? 1.15 : theme.id === "christmas" ? 2.1 : 2.8
        }
        position={[-11, 8, -10]}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-normalBias={0.028}
      />
      <directionalLight
        color={theme.fill}
        intensity={theme.id === "night" ? 0.85 : 0.78}
        position={[6, 4, 8]}
      />
      <group
        ref={cube}
        position={STARTING_CAR}
        rotation={[0, -0.38, 0]}
        scale={0.73}
      >
        <group ref={trick}>
          <group ref={exhaust} visible={false} position={[0, -0.178, -0.98]}>
            {[-0.34, 0.34].map((x) => (
              <group key={x} position-x={x} rotation-x={-Math.PI / 2}>
                <mesh position-y={0.49}>
                  <coneGeometry args={[0.125, 1.24, 12]} />
                  <meshBasicMaterial
                    transparent
                    opacity={0.64}
                    depthWrite={false}
                    toneMapped={false}
                    color="#31e2ff"
                  />
                </mesh>
                <mesh position-y={0.24}>
                  <coneGeometry args={[0.082, 0.66, 12]} />
                  <meshBasicMaterial toneMapped={false} color="#fff7bc" />
                </mesh>
              </group>
            ))}
          </group>
          <CubeRover
            outline={outline}
            door={door}
            vehicleSpec={vehicleSpec}
            wheels={wheels}
            night={theme.id === "night"}
          />
        </group>
      </group>
      {WORLD_EXHIBITS.map(({ stop, ...exhibit }) => (
        <ProjectExhibit
          key={stop.id}
          featured={activeExhibit === stop.id || framedExhibit === stop.id}
          followCamera={freeDrive || activeExhibit === stop.id}
          lowered={!freeDrive && activeExhibit !== stop.id}
          {...exhibit}
          onOpen={() => {
            if (!pose.current.flight) onProject(stop.href);
          }}
        />
      ))}
      {WORLD_STOPS.map((stop) => (
        <group key={stop.id} position={[...stop.position]}>
          <Landmark kind={stop.id} theme={theme} />
          {/* biome-ignore lint/a11y/noStaticElementInteractions: The selected place can also be opened from the HTML directory. */}
          <mesh
            onClick={(event) => {
              if (pose.current.mode === "tour" || pose.current.flight) return;
              event.stopPropagation();
              onSelect(stop.id);
            }}
            position={[0, 0.59, 0]}
          >
            <boxGeometry args={[1.55, 1.62, 1.42]} />
            <meshBasicMaterial colorWrite={false} depthWrite={false} />
          </mesh>
        </group>
      ))}
      {nextGate && checkpoint !== null && (
        <group
          position={[nextGate[0], 0.17, nextGate[1]]}
          rotation={[
            0,
            Math.atan2(
              nextGate[0] - (gates[checkpoint - 1] ?? WINDWARD_COURSE.start)[0],
              nextGate[1] - (gates[checkpoint - 1] ?? WINDWARD_COURSE.start)[1],
            ),
            0,
          ]}
        >
          <mesh position={[0, 1.53, 0]}>
            <torusGeometry args={[1.47, 0.042, 8, 44, Math.PI]} />
            <meshBasicMaterial color="#ffdb88" toneMapped={false} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 1.47, 0, 0]}>
              <Block
                at={[0, 0.07, 0]}
                size={[0.31, 0.14, 0.25]}
                color={theme.trim}
              />
              <mesh position={[0, 0.8, 0]}>
                <cylinderGeometry args={[0.042, 0.042, 1.5, 6]} />
                <meshBasicMaterial color="#ffdb88" toneMapped={false} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.56, 1.66, 48]} />
            <meshBasicMaterial
              color="#ffdb88"
              opacity={0.73}
              transparent
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}
      {(theme.id === "night" ? WORLD_FINDS : DAY_FINDS).map((find) => (
        <group key={find.id} position={[...find.position]}>
          <Block at={[0, 0.055, 0]} size={[0.47, 0.11, 0.39]} color="#a66437" />
          <Block at={[0, 0.25, 0]} size={[0.29, 0.34, 0.23]} color="#d3914f" />
          {/* biome-ignore lint/a11y/noStaticElementInteractions: Finds are also available through the nearby-place button. */}
          <mesh
            position={[0, 0.56, 0]}
            rotation={[0.1, Math.PI / 4, 0.12]}
            onClick={(event) => {
              if (pose.current.mode !== "roam" || pose.current.flight) return;
              event.stopPropagation();
              onSelect(find.id);
            }}
          >
            <octahedronGeometry args={[0.21]} />
            <meshStandardMaterial
              color={"nightOnly" in find ? "#ff9fb1" : "#ffc582"}
              emissive={"nightOnly" in find ? "#d95069" : "#b56c2c"}
              emissiveIntensity={0.85}
              roughness={0.31}
            />
          </mesh>
        </group>
      ))}
    </>
  );
}

export default function DeveloperWorld(props: DeveloperWorldProps) {
  return (
    <SceneCanvas
      className="h-full w-full"
      fov={42}
      cameraZ={30}
      shadows
      stencil
    >
      <Suspense fallback={null}>
        <WorldModel {...props} />
      </Suspense>
    </SceneCanvas>
  );
}

export type { DeveloperWorldProps, WorldCameraView, WorldPose, WorldTelemetry };
