export const CIRCUIT_WIDTH = 5;
export const CIRCUIT_CELLS = Array.from({ length: 25 }, (_, cell) => cell);
export const BLOCKS = new Set([2, 5, 8, 10, 16, 18, 20, 22]);
export const RELAYS = [6, 13, 19];
export const EXIT = 24;

export const CHANNELS = [
  { id: "cyan", label: "Cyan", mark: "●", color: "#90eddd" },
  { id: "amber", label: "Amber", mark: "▲", color: "#f7c77c" },
  { id: "coral", label: "Coral", mark: "◆", color: "#ff9e98" },
  { id: "cream", label: "Cream", mark: "■", color: "#f2e8ca" },
] as const;
export const PATTERNS = [
  [1, 3, 0],
  [2, 1, 0, 2],
  [3, 0, 2, 1, 3],
] as const;

export const ARCADE_ARRIVAL = { x: 11.05, z: -9.65, yaw: Math.PI } as const;
export const PULSE_BEAT = 820;

export type GroundTile = {
  game: "circuit" | "pulse";
  index: number;
  x: number;
  z: number;
};

export const CIRCUIT_TILES: GroundTile[] = CIRCUIT_CELLS.map((index) => ({
  game: "circuit",
  index,
  x: 11.05 + (index % CIRCUIT_WIDTH) * 1.19,
  z: -11.85 - Math.floor(index / CIRCUIT_WIDTH) * 1.19,
}));
export const PULSE_TILES: GroundTile[] = CHANNELS.map((_, index) => ({
  game: "pulse",
  index,
  x: 18.05 + (index % 2) * 1.83,
  z: -12.12 - Math.floor(index / 2) * 1.83,
}));
export const PULSE_START: GroundTile = {
  game: "pulse",
  index: -1,
  x: 18.965,
  z: -10.38,
};
const TILES = [...CIRCUIT_TILES, ...PULSE_TILES, PULSE_START];

type Pulse = {
  round: number;
  step: number;
  since: number;
  phase: "idle" | "show" | "repeat" | "retry" | "won";
};
export type GroundArcadeState = {
  active: "circuit" | "pulse" | null;
  trail: number[];
  pulse: Pulse;
};
type GroundArcadeAction =
  | { type: "tile"; tile: GroundTile; at: number }
  | { type: "pulse-ready"; since: number };

export const GROUND_ARCADE_START: GroundArcadeState = {
  active: null,
  trail: [],
  pulse: { round: 0, step: 0, since: 0, phase: "idle" },
};

export function canConnectCircuit(trail: number[], cell: number) {
  const end = trail.at(-1);
  if (
    end === undefined ||
    end === EXIT ||
    BLOCKS.has(cell) ||
    trail.includes(cell)
  )
    return false;
  const adjacent =
    Math.abs((end % CIRCUIT_WIDTH) - (cell % CIRCUIT_WIDTH)) +
      Math.abs(
        Math.floor(end / CIRCUIT_WIDTH) - Math.floor(cell / CIRCUIT_WIDTH),
      ) ===
    1;
  return (
    adjacent &&
    (cell !== EXIT || RELAYS.every((relay) => trail.includes(relay)))
  );
}

export function isArcadeCourt(x: number, z: number) {
  return x >= 9.4 && x <= 22.3 && z <= -8.4 && z >= -18.3;
}

export function groundTileAt(x: number, z: number) {
  if (!isArcadeCourt(x, z)) return undefined;
  return TILES.find((tile) => {
    const half = tile.game === "circuit" ? 0.56 : 0.72;
    return Math.abs(x - tile.x) < half && Math.abs(z - tile.z) < half;
  });
}

export function groundArcadeReducer(
  state: GroundArcadeState,
  action: GroundArcadeAction,
): GroundArcadeState {
  const pulse = state.pulse;
  if (action.type === "pulse-ready") {
    if (pulse.phase !== "show" || pulse.since !== action.since) return state;
    return { ...state, pulse: { ...pulse, phase: "repeat" } };
  }

  const { game, index } = action.tile;
  if (game === "circuit") {
    if (index === 0) return { ...state, active: game, trail: [0] };
    if (!canConnectCircuit(state.trail, index)) return state;
    return { ...state, active: game, trail: [...state.trail, index] };
  }

  if (index === -1) {
    return {
      ...state,
      active: game,
      pulse: {
        round: pulse.phase === "won" ? 0 : pulse.round,
        step: 0,
        since: action.at,
        phase: "show",
      },
    };
  }
  if (pulse.phase !== "repeat") return state;
  const pattern = PATTERNS[pulse.round];
  if (pattern[pulse.step] !== index)
    return { ...state, active: game, pulse: { ...pulse, phase: "retry" } };
  if (pulse.step + 1 < pattern.length)
    return {
      ...state,
      active: game,
      pulse: { ...pulse, step: pulse.step + 1 },
    };
  return {
    ...state,
    active: game,
    pulse:
      pulse.round + 1 === PATTERNS.length
        ? { ...pulse, phase: "won" }
        : {
            round: pulse.round + 1,
            step: 0,
            since: action.at + 550,
            phase: "show",
          },
  };
}
