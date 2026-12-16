"use client";

import { Maximize2 } from "lucide-react";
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
  WORLD_LIMITS,
  type WorldPlaceId,
  type WorldVehicle,
} from "@/lib/data/developer-world";
import { ARCADE_ARRIVAL } from "@/lib/data/world-arcade";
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

export const ATLAS_BOUNDS = {
  islands: { x: -57, z: -47, width: 136, height: 85 },
  campus: { x: -13.4, z: -15, width: 38.5, height: 27 },
} as const;

export type AtlasView = keyof typeof ATLAS_BOUNDS;

type Atlas = {
  view: AtlasView;
  pins: ReactNode;
  showPlayer: boolean;
};

export function WorldMinimap({
  position,
  checkpoint,
  theme,
  visited,
  vehicle,
  atlas,
  onExpand,
}: {
  position: WorldTelemetry;
  checkpoint: number | null;
  theme: WorldTheme;
  visited: ReadonlySet<WorldPlaceId>;
  vehicle: WorldVehicle;
  atlas?: Atlas;
  onExpand?: () => void;
}) {
  const { left, right, top, bottom } = WORLD_LIMITS;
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
  const bounds = atlas ? ATLAS_BOUNDS[atlas.view] : undefined;
  const graphic = (
    <svg
      className={styles.mapSvg}
      viewBox={
        bounds
          ? `${bounds.x} ${bounds.z} ${bounds.width} ${bounds.height}`
          : district
            ? "32.1 -14.8 26.8 20.5"
            : `${left - 2} ${top - 2} ${right - left + 4} ${bottom - top + 4}`
      }
      role="img"
      aria-label={
        atlas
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
      {!atlas && !district && (
        <g transform={`translate(${ARCADE_ARRIVAL.x} ${ARCADE_ARRIVAL.z})`}>
          <circle r="1.42" fill="#a3fff0" stroke="#254855" strokeWidth=".38" />
          <path d="M-.68 0H.68M0-.68V.68" stroke="#254855" strokeWidth=".31" />
          <title>Arcade</title>
        </g>
      )}
      {finds.map((find) => {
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
              {name}
              {visited.has(id) ? " · Discovered" : " · Undiscovered"}
            </title>
          </path>
        );
      })}
      {!district && checkpoint !== null && (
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
      {(!atlas || atlas.showPlayer) && (
        <path
          d="M0 3.3-2.3-1.8 0-.95 2.3-1.8Z"
          fill="#fffaf0"
          stroke="#26352b"
          strokeWidth=".55"
          data-player-marker=""
          transform={`translate(${position.x} ${position.z}) rotate(${-heading})${district || atlas?.view === "campus" ? " scale(.36)" : ""}`}
        />
      )}
    </svg>
  );

  if (atlas && bounds) {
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
      data-district={district}
    >
      <div className={styles.mapCaption}>
        <span>
          {district ? "East Bank" : vehicle === "ship" ? "Ship" : "Free drive"}
        </span>
        <span>
          {district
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
