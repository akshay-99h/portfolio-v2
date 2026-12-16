"use client";

import { Maximize2, Wrench } from "lucide-react";
import type { ReactNode } from "react";
import type { WorldTelemetry } from "@/components/gl/scenes/developer-world";
import {
  coastline,
  DAY_FINDS,
  EAST_BANK_STREETS,
  NIGHT_FINDS,
  WINDWARD_COURSE,
  WORLD_BRIDGES,
  WORLD_DOCKS,
  WORLD_FINDS,
  WORLD_ISLANDS,
  type WorldPlaceId,
  type WorldVehicle,
} from "@/lib/data/developer-world";
import { ARCADE_ARRIVAL } from "@/lib/data/world-arcade";
import {
  AIRPORT,
  CANALS,
  GARAGE,
  STREETS,
  type Street,
} from "@/lib/data/world-city";
import type { WorldTheme } from "@/lib/data/world-themes";
import styles from "./world-hero.module.css";

const islandShapes = WORLD_ISLANDS.map((island, index) => ({
  id: island.id,
  points: coastline(island.width, island.depth, index * 2.3 + 1)
    .map(
      ([x, z]) => `${(x + island.x).toFixed(2)},${(z + island.z).toFixed(2)}`,
    )
    .join(" "),
}));

// The southern archipelago keeps its original scale when new islands are added.
const southernView = { x: -68, z: -59, width: 153, height: 108 };
const eastBankView = { x: 32.1, z: -14.8, width: 26.8, height: 20.5 };
export const ATLAS_BOUNDS = {
  city: { x: -155, z: -212, width: 396, height: 194 },
  islands: { x: -57, z: -47, width: 136, height: 85 },
  campus: { x: -13.4, z: -15, width: 38.5, height: 27 },
} as const;

export type AtlasView = keyof typeof ATLAS_BOUNDS;

export function atlasAt({ x, z }: WorldTelemetry): AtlasView {
  if (z <= -50) return "city";
  const campus = ATLAS_BOUNDS.campus;
  return x > campus.x &&
    x < campus.x + campus.width &&
    z > campus.z &&
    z < campus.z + campus.height
    ? "campus"
    : "islands";
}

// A path per road width keeps the street network static as the camera moves.
function paths(streets: Street[]) {
  const byWidth = new Map<number, string>();
  for (const { points, width } of streets) {
    const line = points
      .map(([x, z]) => `${x.toFixed(2)},${z.toFixed(2)}`)
      .join(" ");
    byWidth.set(width, `${byWidth.get(width) ?? ""}M${line}`);
  }
  return [...byWidth];
}
const streets = paths(STREETS);
const cityLayer = (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {paths(CANALS).map(([width, d]) => (
      <path key={width} d={d} stroke="#2dbdd2" strokeWidth={width} />
    ))}
    {streets.map(([width, d]) => (
      <path key={width} d={d} stroke="#293f46" strokeWidth={width} />
    ))}
    {streets
      .filter(([width]) => width >= 4)
      .map(([width, d]) => (
        <path
          key={width}
          d={d}
          stroke="#ffe5a0"
          strokeWidth=".62"
          strokeDasharray="2 1.5"
        />
      ))}
    <g transform={`translate(${AIRPORT.x} ${AIRPORT.z})`}>
      <rect fill="#95a8ab" x="-21" y="-4" width="42" height="16" />
      <rect fill="#273c42" x="-22" y="-11" width="44" height="6" />
      <path d="M-19 -8H19" stroke="#e9efed" strokeDasharray="2 2" />
    </g>
    <rect
      x={GARAGE.x - 3.5}
      y={GARAGE.z - 3}
      width="7"
      height="6"
      rx=".55"
      fill="#f5b268"
      stroke="#15262a"
      strokeWidth=".62"
    />
  </g>
);

type Atlas = {
  view: AtlasView;
  pins: ReactNode;
  showPlayer: boolean;
};

export function WorldMinimap({
  position,
  parked,
  checkpoint,
  theme,
  visited,
  vehicle,
  atlas,
  onExpand,
}: {
  position: WorldTelemetry;
  parked?: { x: number; z: number } | null;
  checkpoint: number | null;
  theme: WorldTheme;
  visited: ReadonlySet<WorldPlaceId>;
  vehicle: WorldVehicle;
  atlas?: Atlas;
  onExpand?: () => void;
}) {
  const city = atlas ? atlas.view === "city" : position.z <= -50;
  const district =
    !atlas &&
    theme.id === "night" &&
    vehicle === "rover" &&
    position.x >= 34 &&
    position.x <= 56 &&
    position.z >= -14 &&
    position.z <= 3.2;
  const finds = district
    ? NIGHT_FINDS
    : theme.id === "night"
      ? WORLD_FINDS
      : DAY_FINDS;
  const found = finds.filter(({ id }) => visited.has(id)).length;
  const remaining = finds.length - found;
  const marker = district ? 0.57 : 1.65;
  const heading =
    (Math.atan2(Math.sin(position.yaw), Math.cos(position.yaw)) * 180) /
    Math.PI;
  const bounds = atlas
    ? ATLAS_BOUNDS[atlas.view]
    : city
      ? { x: position.x - 25.5, z: position.z - 18, width: 51, height: 36 }
      : district
        ? eastBankView
        : southernView;
  const scale =
    district || atlas?.view === "campus"
      ? 0.36
      : city
        ? atlas
          ? 2.65
          : 0.55
        : 1;
  const graphic = (
    <svg
      className={styles.mapSvg}
      viewBox={`${bounds.x} ${bounds.z} ${bounds.width} ${bounds.height}`}
      role="img"
      aria-label={
        city
          ? "City roads and canals. The gold bay marks the garage. The white arrow shows your position."
          : atlas
            ? "Island coastlines, bridges, docks, and discoveries."
            : district
              ? `East Bank streets. Pink diamonds mark night discoveries. You are the white arrow. ${found} of ${finds.length} discovered.`
              : `You are the white arrow. Diamonds show discoveries. Aqua squares mark docks. The plus sign marks the Arcade. ${found} of ${finds.length} discovered.`
      }
    >
      {islandShapes.map(({ id, points }) => (
        <polygon
          fill={theme.ground}
          stroke="#b2bda0"
          strokeWidth=".5"
          key={id}
          points={points}
        />
      ))}
      {WORLD_BRIDGES.map(({ x, z, width, depth }) => (
        <rect
          key={`${x}:${z}`}
          x={x - width / 2}
          y={z - depth / 2}
          width={width}
          height={depth}
          fill="#c6baa6"
        />
      ))}
      {city && cityLayer}
      {city && !atlas && (
        <Wrench
          x={GARAGE.x - 2.1}
          y={GARAGE.z - 2.1}
          size={4.2}
          color="#15262a"
          strokeWidth={3}
          aria-hidden="true"
        />
      )}
      {WORLD_DOCKS.map((dock) => (
        <rect
          key={dock.id}
          x={dock.water[0] - 1}
          y={dock.water[1] - 1}
          width="2"
          height="2"
          stroke="#1b291f"
          strokeWidth=".35"
          fill="#78e5df"
        >
          <title>{dock.name}</title>
        </rect>
      ))}
      {district &&
        EAST_BANK_STREETS.map(({ x, z, width, depth }) => (
          <rect
            key={x}
            x={x - width / 2}
            y={z - depth / 2}
            width={width}
            height={depth}
            fill="#83a6bd"
          />
        ))}
      {!atlas && !city && !district && (
        <g transform={`translate(${ARCADE_ARRIVAL.x} ${ARCADE_ARRIVAL.z})`}>
          <circle r="1.42" fill="#a3fff0" stroke="#254855" strokeWidth=".38" />
          <path d="M-.68 0H.68M0-.68V.68" stroke="#254855" strokeWidth=".31" />
          <title>Arcade</title>
        </g>
      )}
      {!city &&
        finds.map((find) => {
          const {
            id,
            name,
            position: [x, , z],
          } = find;
          const color = visited.has(id)
            ? "#79e5d4"
            : "nightOnly" in find
              ? "#ff9fb1"
              : "#f6bf75";
          return (
            <path
              key={id}
              d={`M0 ${-marker}L${marker} 0 0 ${marker} ${-marker} 0Z`}
              transform={`translate(${x} ${z})`}
              fill={color}
              stroke="#273328"
              strokeWidth={district ? ".16" : ".36"}
            >
              <title>
                {`${name} · ${visited.has(id) ? "Discovered" : "Undiscovered"}`}
              </title>
            </path>
          );
        })}
      {!city && !district && checkpoint !== null && (
        <>
          <polyline
            points={[WINDWARD_COURSE.start, ...WINDWARD_COURSE.checkpoints]
              .map((point) => point.join(","))
              .join(" ")}
            fill="none"
            stroke="#fff0ba"
            strokeWidth="1.25"
            strokeDasharray="2 1"
          />
          <circle
            cx={WINDWARD_COURSE.checkpoints[checkpoint][0]}
            cy={WINDWARD_COURSE.checkpoints[checkpoint][1]}
            r="2.35"
            fill="#ffd57b"
            stroke="#2b3027"
            strokeWidth=".65"
          >
            <title>Next rally checkpoint</title>
          </circle>
        </>
      )}
      {parked && (
        <g transform={`translate(${parked.x} ${parked.z}) scale(${scale})`}>
          <circle r="3.2" fill="#ffbd53" stroke="#091c2b" strokeWidth=".54" />
          <path
            stroke="#091c2b"
            fill="none"
            strokeWidth=".84"
            d="M-.78 1.84v-3.4H.4a1.06 1.06 0 1 1 0 2.12H-.78"
          />
          <title>Parked car</title>
        </g>
      )}
      {(!atlas || atlas.showPlayer) && (
        <path
          d="M0 3.3-2.3-1.8 0-.95 2.3-1.8Z"
          fill="#fffaf0"
          stroke="#26352b"
          strokeWidth=".55"
          data-player-marker=""
          transform={`translate(${position.x} ${position.z}) rotate(${-heading}) scale(${scale})`}
        />
      )}
    </svg>
  );

  if (atlas) {
    return (
      <div className={styles.atlasFrame}>
        <div
          className={styles.atlasGraphic}
          style={
            {
              "--map-ratio": bounds.width / bounds.height,
            } as React.CSSProperties
          }
        >
          {graphic}
          {atlas.pins}
        </div>
      </div>
    );
  }

  return (
    <aside
      className={styles.minimap}
      aria-label="Discovery minimap"
      data-district={district || city}
    >
      <div className={styles.mapCaption}>
        <span>
          {city
            ? "City"
            : district
              ? "East Bank"
              : vehicle === "ship"
                ? "Ship"
                : "Free drive"}
        </span>
        <span>
          {city
            ? "North ↑"
            : district
              ? `${found}/${finds.length} found`
              : `${remaining} left to find`}
        </span>
      </div>
      {onExpand ? (
        <button
          className={styles.expandMap}
          type="button"
          aria-label="Open world map"
          aria-keyshortcuts="M"
          onClick={onExpand}
        >
          {graphic}
          <Maximize2 aria-hidden="true" size={13} />
        </button>
      ) : (
        graphic
      )}
    </aside>
  );
}
