import { getLocalSummary, sendSingleEvent } from "../local-events";

export const gameEventTypes = [
  "run_start",
  "jump",
  "collision",
  "speed_level_change",
  "shard_collect",
  "run_end",
] as const;

export type GameEventType = (typeof gameEventTypes)[number];
export type DeviceType = "desktop" | "tablet" | "mobile" | "unknown";
export type DifficultySegment = "novice" | "intermediate" | "advanced";

export type GameEvent = {
  eventId: string;
  eventTs: string;
  playerId: string;
  sessionId: string;
  runId: string;
  eventType: GameEventType;
  distance: number;
  speedLevel: number;
  obstacleType?: string;
  lane?: number;
  xPos?: number;
  yPos?: number;
  shardCount?: number;
  reactionMs?: number;
  deviceType: DeviceType;
  metadata?: Record<string, boolean | number | string>;
};

export type DifficultyConfigPayload = {
  segment: DifficultySegment;
  baseSpeed: number;
  speedRampDistance: number;
  obstacleSpawnMinMs: number;
  obstacleSpawnMaxMs: number;
  shardSpawnMinMs: number;
  shardSpawnMaxMs: number;
  obstacleHeightScale: number;
};

export const defaultDifficultyConfig: DifficultyConfigPayload = {
  segment: "novice",
  baseSpeed: 0.28,
  speedRampDistance: 450,
  obstacleSpawnMinMs: 1250,
  obstacleSpawnMaxMs: 1900,
  shardSpawnMinMs: 900,
  shardSpawnMaxMs: 1500,
  obstacleHeightScale: 0.9,
};

export type AnalyticsSummary = ReturnType<typeof getRunnerSummary>;

let lastObstacle: string | null = null;

export function getRunnerSummary() {
  return { ...getLocalSummary("frost-runner"), topFailureBucket: lastObstacle };
}

export function recordRunnerEvents(events: GameEvent[]) {
  for (const { runId, eventType, obstacleType } of events) {
    void sendSingleEvent({ gameId: "frost-runner", runId, eventType });
    if (eventType === "collision") lastObstacle = obstacleType ?? null;
  }
}
