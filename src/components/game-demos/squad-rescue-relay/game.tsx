"use client";

import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Flame,
  Gauge,
  Menu,
  Pause,
  Play,
  RefreshCw,
  Snowflake,
  Trophy,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HoldButton } from "../hold-button";
import {
  type AnalyticsSummary,
  getLocalSummary,
  sendSingleEvent,
} from "../local-events";

const GAME_ID = "squad-rescue-relay";
const PERSONAL_BEST_KEY = "squad-rescue-relay-best-ms";

const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 540;
const SAFE_ZONE_WIDTH = 180;
const TOTAL_CIVILIANS = 8;
const TIME_LIMIT_MS = 180_000;
const PLAYER_RADIUS = 14;
const FIRE_SPREAD_FATAL_AFTER_MS = 150_000;

type GamePhase = "briefing" | "active" | "finished";
type GameResult = "pending" | "won" | "lost";

type Civilian = {
  id: string;
  x: number;
  y: number;
  rescued: boolean;
};

type FireZone = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type ToughZone = {
  id: string;
  x: number;
  y: number;
  radius: number;
  points: number;
  claimed: boolean;
};

type Hazard = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
};

type FloatingText = {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  ttlMs: number;
};

type Confetti = {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  ttlMs: number;
};

type RuntimeState = {
  runId: string;
  phase: GamePhase;
  result: GameResult;
  paused: boolean;
  elapsedMs: number;
  lastTickMs: number;
  player: {
    x: number;
    y: number;
    stunUntilMs: number;
    invulnerableUntilMs: number;
    heat: number;
  };
  civilians: Civilian[];
  carryingId: string | null;
  toughZones: ToughZone[];
  fireZones: FireZone[];
  hazards: Hazard[];
  score: number;
  rescuedCount: number;
  handoffs: number;
  combo: number;
  bestCombo: number;
  currentCarryBonus: number;
  fireSpread: number;
  fireSpreadAccumulatorMs: number;
  fireRecoveryAccumulatorMs: number;
  objectiveMessage: string;
  lastOutcome: string;
  floatingTexts: FloatingText[];
  confetti: Confetti[];
};

type ViewState = {
  runId: string;
  phase: GamePhase;
  result: GameResult;
  paused: boolean;
  elapsedMs: number;
  timeLeftMs: number;
  rescuedCount: number;
  score: number;
  combo: number;
  bestCombo: number;
  handoffs: number;
  heat: number;
  carrying: boolean;
  currentCarryBonus: number;
  objectiveMessage: string;
  lastOutcome: string;
  fireSpread: number;
};

function createRunId(): string {
  return `run-${crypto.randomUUID()}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function formatDuration(ms: number): string {
  const safeMs = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(safeMs / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const centis = Math.floor((safeMs % 1000) / 10);
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}.${centis.toString().padStart(2, "0")}`;
}

function distance(aX: number, aY: number, bX: number, bY: number): number {
  return Math.hypot(aX - bX, aY - bY);
}

function pointInRect(
  x: number,
  y: number,
  rect: { x: number; y: number; width: number; height: number },
): boolean {
  return (
    x >= rect.x &&
    x <= rect.x + rect.width &&
    y >= rect.y &&
    y <= rect.y + rect.height
  );
}

function rectCircleCollision(
  rect: { x: number; y: number; width: number; height: number },
  cx: number,
  cy: number,
  radius: number,
): boolean {
  const nearestX = clamp(cx, rect.x, rect.x + rect.width);
  const nearestY = clamp(cy, rect.y, rect.y + rect.height);
  return distance(cx, cy, nearestX, nearestY) <= radius;
}

function createCivilians(): Civilian[] {
  return Array.from({ length: TOTAL_CIVILIANS }).map((_, index) => ({
    id: `civilian-${index + 1}`,
    x: randomRange(620, 920),
    y: randomRange(90, 470),
    rescued: false,
  }));
}

function createToughZones(): ToughZone[] {
  return [
    { id: "tough-1", x: 340, y: 120, radius: 36, points: 35, claimed: false },
    { id: "tough-2", x: 520, y: 270, radius: 44, points: 50, claimed: false },
    { id: "tough-3", x: 420, y: 420, radius: 38, points: 40, claimed: false },
  ];
}

function createFireZones(): FireZone[] {
  return [
    { x: 640, y: 70, width: 280, height: 130 },
    { x: 700, y: 230, width: 220, height: 140 },
    { x: 620, y: 400, width: 260, height: 110 },
  ];
}

function createHazards(): Hazard[] {
  return [
    { id: "haz-1", x: 260, y: 175, width: 120, height: 20, vx: 66 },
    { id: "haz-2", x: 470, y: 250, width: 140, height: 20, vx: -82 },
    { id: "haz-3", x: 300, y: 330, width: 125, height: 20, vx: 90 },
  ];
}

function createRuntime(runId: string): RuntimeState {
  return {
    runId,
    phase: "briefing",
    result: "pending",
    paused: false,
    elapsedMs: 0,
    lastTickMs: 0,
    player: {
      x: 92,
      y: WORLD_HEIGHT / 2,
      stunUntilMs: 0,
      invulnerableUntilMs: 0,
      heat: 0,
    },
    civilians: createCivilians(),
    carryingId: null,
    toughZones: createToughZones(),
    fireZones: createFireZones(),
    hazards: createHazards(),
    score: 0,
    rescuedCount: 0,
    handoffs: 0,
    combo: 0,
    bestCombo: 0,
    currentCarryBonus: 0,
    fireSpread: 0,
    fireSpreadAccumulatorMs: 0,
    fireRecoveryAccumulatorMs: 0,
    objectiveMessage:
      "Start mission. Move into fire zones, pick civilians up, bring them home.",
    lastOutcome: "Rescue unit waiting for mission start.",
    floatingTexts: [],
    confetti: [],
  };
}

function toView(runtime: RuntimeState): ViewState {
  return {
    runId: runtime.runId,
    phase: runtime.phase,
    result: runtime.result,
    paused: runtime.paused,
    elapsedMs: runtime.elapsedMs,
    timeLeftMs: TIME_LIMIT_MS - runtime.elapsedMs,
    rescuedCount: runtime.rescuedCount,
    score: runtime.score,
    combo: runtime.combo,
    bestCombo: runtime.bestCombo,
    handoffs: runtime.handoffs,
    heat: Math.round(runtime.player.heat),
    carrying: runtime.carryingId !== null,
    currentCarryBonus: runtime.currentCarryBonus,
    objectiveMessage: runtime.objectiveMessage,
    lastOutcome: runtime.lastOutcome,
    fireSpread: runtime.fireSpread,
  };
}

function eventCount(summary: AnalyticsSummary | null, type: string): number {
  return summary?.totalsByType[type] ?? 0;
}

function randomConfettiPalette(): string[] {
  return ["#f8fafc", "#7aff8f", "#86a8ff", "#ffd166", "#ff7a90", "#78f0ff"];
}

function spawnConfetti(runtime: RuntimeState): void {
  const colors = randomConfettiPalette();
  for (let index = 0; index < 180; index += 1) {
    runtime.confetti.push({
      id: `confetti-${runtime.runId}-${index}-${Math.random().toString(16).slice(2, 6)}`,
      x: randomRange(180, 910),
      y: randomRange(20, 120),
      vx: randomRange(-140, 140),
      vy: randomRange(-40, 70),
      size: randomRange(3, 7),
      color: colors[index % colors.length] ?? "#f8fafc",
      ttlMs: randomRange(1500, 3000),
    });
  }
}

function drawPerson(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bodyColor: string,
  accentColor: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(0, -9, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bodyColor;
  ctx.fillRect(-6, -3, 12, 15);

  ctx.fillStyle = accentColor;
  ctx.fillRect(-7.5, 0, 3, 9);
  ctx.fillRect(4.5, 0, 3, 9);
  ctx.fillRect(-5.5, 12, 4, 8);
  ctx.fillRect(1.5, 12, 4, 8);
  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number,
): void {
  let rotation = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(x, y - outerRadius);
  for (let index = 0; index < spikes; index += 1) {
    ctx.lineTo(
      x + Math.cos(rotation) * outerRadius,
      y + Math.sin(rotation) * outerRadius,
    );
    rotation += step;
    ctx.lineTo(
      x + Math.cos(rotation) * innerRadius,
      y + Math.sin(rotation) * innerRadius,
    );
    rotation += step;
  }
  ctx.lineTo(x, y - outerRadius);
  ctx.closePath();
}

export default function Page() {
  const runtimeRef = useRef<RuntimeState | null>(null);
  if (runtimeRef.current === null) {
    runtimeRef.current = createRuntime(createRunId());
  }

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchRef = useRef<Record<string, boolean>>({});
  const layoutRef = useRef({ width: WORLD_WIDTH, height: WORLD_HEIGHT });

  const [view, setView] = useState<ViewState>(() =>
    toView(runtimeRef.current as RuntimeState),
  );
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [logLines, setLogLines] = useState<string[]>([]);
  const [personalBestMs, setPersonalBestMs] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const pushLog = useCallback((line: string) => {
    setLogLines((current) => [line, ...current].slice(0, 7));
  }, []);

  const syncView = useCallback(() => {
    setView(toView(runtimeRef.current as RuntimeState));
  }, []);

  const trackEvent = useCallback(
    (input: Parameters<typeof sendSingleEvent>[0]) => sendSingleEvent(input),
    [],
  );

  const refreshSummary = useCallback(() => {
    setSummary(getLocalSummary(GAME_ID));
  }, []);

  const finalizeRun = useCallback(
    async (result: GameResult, reason: string) => {
      const runtime = runtimeRef.current as RuntimeState;
      if (runtime.phase !== "active") {
        return;
      }

      runtime.phase = "finished";
      runtime.result = result;
      runtime.paused = false;
      runtime.lastOutcome =
        result === "won"
          ? "All civilians rescued. Clean extraction complete."
          : `Mission failed: ${reason.replaceAll("_", " ")}.`;

      if (result === "won") {
        spawnConfetti(runtime);
        setMenuOpen(true);
        if (typeof window !== "undefined") {
          const bestRaw = window.localStorage.getItem(PERSONAL_BEST_KEY);
          const best = bestRaw ? Number(bestRaw) : Number.POSITIVE_INFINITY;
          if (runtime.elapsedMs < best) {
            window.localStorage.setItem(
              PERSONAL_BEST_KEY,
              String(runtime.elapsedMs),
            );
            setPersonalBestMs(runtime.elapsedMs);
            pushLog("New personal best recorded.");
          }
        }
      }

      syncView();
      pushLog(
        result === "won"
          ? "Mission complete. Fireline secured."
          : `Run ended: ${reason.replaceAll("_", " ")}.`,
      );

      await trackEvent({
        gameId: GAME_ID,
        eventType: "race_result",
        runId: runtime.runId,
        valueStr: result,
        valueNum: runtime.elapsedMs,
        metadata: {
          reason,
          rescued_count: runtime.rescuedCount,
          score: runtime.score,
          combo: runtime.bestCombo,
          fire_spread: runtime.fireSpread,
        },
      });

      await trackEvent({
        gameId: GAME_ID,
        eventType: "run_end",
        runId: runtime.runId,
        valueStr: result,
        valueNum: runtime.score,
        metadata: {
          elapsed_ms: runtime.elapsedMs,
          rescued_count: runtime.rescuedCount,
          handoffs: runtime.handoffs,
          best_combo: runtime.bestCombo,
          fire_spread: runtime.fireSpread,
          final_heat: Math.round(runtime.player.heat),
        },
      });

      await refreshSummary();
    },
    [pushLog, refreshSummary, syncView, trackEvent],
  );

  const startMission = useCallback(() => {
    const runtime = runtimeRef.current as RuntimeState;
    if (runtime.phase !== "briefing") {
      return;
    }

    runtime.phase = "active";
    runtime.paused = false;
    runtime.lastTickMs = performance.now();
    runtime.objectiveMessage =
      "Rescue civilians from fire. Bring them to safe zone. Use tough zones for bonus points.";
    runtime.lastOutcome = "Mission started.";
    setMenuOpen(false);
    syncView();
    pushLog("Mission started. Move with WASD or arrows.");

    void trackEvent({
      gameId: GAME_ID,
      eventType: "run_start",
      runId: runtime.runId,
      metadata: {
        target_civilians: TOTAL_CIVILIANS,
        time_limit_ms: TIME_LIMIT_MS,
      },
    });

    void trackEvent({
      gameId: GAME_ID,
      eventType: "mission_start",
      runId: runtime.runId,
      metadata: {
        map: "fireline-alpha",
      },
    });
  }, [pushLog, syncView, trackEvent]);

  const resetMission = useCallback(
    async (trackReset = true) => {
      const next = createRuntime(createRunId());
      runtimeRef.current = next;
      setLogLines([]);
      syncView();
      pushLog("New mission briefing loaded.");

      if (trackReset) {
        await trackEvent({
          gameId: GAME_ID,
          eventType: "mission_reset",
          runId: next.runId,
          metadata: {
            target_civilians: TOTAL_CIVILIANS,
          },
        });
      }
    },
    [pushLog, syncView, trackEvent],
  );

  const togglePause = useCallback(() => {
    const runtime = runtimeRef.current as RuntimeState;
    if (runtime.phase !== "active") {
      return;
    }

    runtime.paused = !runtime.paused;
    runtime.lastOutcome = runtime.paused ? "Paused." : "Resumed.";
    runtime.lastTickMs = performance.now();
    syncView();
  }, [syncView]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const bestRaw = window.localStorage.getItem(PERSONAL_BEST_KEY);
    if (bestRaw) {
      const parsed = Number(bestRaw);
      if (Number.isFinite(parsed) && parsed > 0) {
        setPersonalBestMs(parsed);
      }
    }

    void refreshSummary();

    const runId = (runtimeRef.current as RuntimeState).runId;
    void trackEvent({
      gameId: GAME_ID,
      eventType: "session_start",
      runId,
      metadata: {
        mode: "2d_rescue",
      },
    });

    return () => {
      const runtime = runtimeRef.current as RuntimeState;
      void sendSingleEvent({
        gameId: GAME_ID,
        eventType: "session_end",
        runId: runtime.runId,
        valueNum: runtime.elapsedMs,
        metadata: {
          phase: runtime.phase,
          rescued_count: runtime.rescuedCount,
          score: runtime.score,
        },
      });
    };
  }, [refreshSummary, trackEvent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(rect.width * ratio));
      canvas.height = Math.max(1, Math.floor(rect.height * ratio));
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      layoutRef.current.width = rect.width;
      layoutRef.current.height = rect.height;
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.code === "ArrowUp" ||
        event.code === "ArrowDown" ||
        event.code === "ArrowLeft" ||
        event.code === "ArrowRight" ||
        event.code === "Space"
      ) {
        event.preventDefault();
      }

      keysRef.current[event.code] = true;

      if (event.code === "Enter") {
        startMission();
      }

      if (event.code === "Escape" || event.code === "KeyM") {
        setMenuOpen((current) => !current);
      }

      if (event.code === "KeyP") {
        togglePause();
      }

      if (event.code === "KeyR") {
        void resetMission();
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      keysRef.current[event.code] = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    let animationId = 0;
    let lastViewSyncAt = 0;

    const addFloatingText = (
      runtime: RuntimeState,
      text: string,
      color: string,
      x: number,
      y: number,
      ttlMs = 900,
    ) => {
      runtime.floatingTexts.push({
        id: `${runtime.runId}-txt-${Math.random().toString(16).slice(2, 6)}`,
        text,
        color,
        x,
        y,
        ttlMs,
      });
    };

    const updateGame = (runtime: RuntimeState, nowMs: number) => {
      const deltaMs =
        runtime.lastTickMs > 0 ? Math.min(50, nowMs - runtime.lastTickMs) : 16;
      runtime.lastTickMs = nowMs;
      const deltaSeconds = deltaMs / 1000;

      if (runtime.phase === "active" && !runtime.paused) {
        runtime.elapsedMs += deltaMs;

        if (runtime.elapsedMs >= TIME_LIMIT_MS) {
          void finalizeRun("lost", "time_limit");
          return;
        }

        let moveX = 0;
        let moveY = 0;
        if (
          touchRef.current.ArrowUp ||
          keysRef.current.ArrowUp ||
          keysRef.current.KeyW
        ) {
          moveY -= 1;
        }
        if (
          touchRef.current.ArrowDown ||
          keysRef.current.ArrowDown ||
          keysRef.current.KeyS
        ) {
          moveY += 1;
        }
        if (
          touchRef.current.ArrowLeft ||
          keysRef.current.ArrowLeft ||
          keysRef.current.KeyA
        ) {
          moveX -= 1;
        }
        if (
          touchRef.current.ArrowRight ||
          keysRef.current.ArrowRight ||
          keysRef.current.KeyD
        ) {
          moveX += 1;
        }

        const length = Math.hypot(moveX, moveY) || 1;
        moveX /= length;
        moveY /= length;

        const sprinting = !!(
          touchRef.current.ShiftLeft ||
          keysRef.current.ShiftLeft ||
          keysRef.current.ShiftRight
        );
        const inFire = runtime.fireZones.some((zone) =>
          pointInRect(runtime.player.x, runtime.player.y, zone),
        );

        const stunned = nowMs < runtime.player.stunUntilMs;
        let speed = runtime.carryingId ? 170 : 210;
        if (sprinting && !runtime.carryingId) {
          speed += 95;
        }
        if (inFire) {
          speed *= 0.72;
        }
        if (runtime.player.heat > 70) {
          speed *= 0.82;
        }
        if (stunned) {
          speed = 0;
        }

        runtime.player.x = clamp(
          runtime.player.x + moveX * speed * deltaSeconds,
          PLAYER_RADIUS,
          WORLD_WIDTH - PLAYER_RADIUS,
        );
        runtime.player.y = clamp(
          runtime.player.y + moveY * speed * deltaSeconds,
          PLAYER_RADIUS,
          WORLD_HEIGHT - PLAYER_RADIUS,
        );

        const heatRise = inFire ? (sprinting ? 44 : 28) : 0;
        const heatCool = inFire ? 0 : 16;
        runtime.player.heat = clamp(
          runtime.player.heat +
            heatRise * deltaSeconds -
            heatCool * deltaSeconds,
          0,
          100,
        );

        for (const hazard of runtime.hazards) {
          hazard.x += hazard.vx * deltaSeconds;
          if (hazard.x < 210 || hazard.x + hazard.width > 620) {
            hazard.vx *= -1;
            hazard.x = clamp(hazard.x, 210, 620 - hazard.width);
          }

          if (
            nowMs > runtime.player.invulnerableUntilMs &&
            rectCircleCollision(
              {
                x: hazard.x,
                y: hazard.y,
                width: hazard.width,
                height: hazard.height,
              },
              runtime.player.x,
              runtime.player.y,
              PLAYER_RADIUS,
            )
          ) {
            runtime.player.stunUntilMs = nowMs + 700;
            runtime.player.invulnerableUntilMs = nowMs + 1200;
            runtime.combo = 0;
            runtime.player.heat = clamp(runtime.player.heat + 18, 0, 100);
            runtime.lastOutcome = "Hit by debris in the tough lane.";
            addFloatingText(
              runtime,
              "-combo",
              "#ff9fa8",
              runtime.player.x,
              runtime.player.y - 18,
            );
            pushLog("Debris hit. Combo reset.");

            void trackEvent({
              gameId: GAME_ID,
              eventType: "relay_mishap",
              runId: runtime.runId,
              valueStr: "debris_collision",
              metadata: {
                x: Math.round(runtime.player.x),
                y: Math.round(runtime.player.y),
                carrying: runtime.carryingId !== null,
              },
            });

            if (runtime.carryingId) {
              const dropped = runtime.civilians.find(
                (civilian) => civilian.id === runtime.carryingId,
              );
              if (dropped) {
                dropped.x = clamp(runtime.player.x + 24, 200, 920);
                dropped.y = clamp(runtime.player.y + 10, 40, 500);
              }
              runtime.carryingId = null;
              runtime.currentCarryBonus = 0;
            }
          }
        }

        if (runtime.player.heat >= 100) {
          runtime.player.heat = 74;
          runtime.combo = 0;
          runtime.score = Math.max(0, runtime.score - 55);
          runtime.player.stunUntilMs = nowMs + 900;
          runtime.player.invulnerableUntilMs = nowMs + 1200;
          runtime.lastOutcome = "Overheated in fireline. Regroup.";
          addFloatingText(
            runtime,
            "-55",
            "#ff7a90",
            runtime.player.x,
            runtime.player.y - 22,
          );
          pushLog("Overheat penalty.");

          void trackEvent({
            gameId: GAME_ID,
            eventType: "relay_mishap",
            runId: runtime.runId,
            valueStr: "overheat",
            metadata: {
              elapsed_ms: Math.round(runtime.elapsedMs),
              rescued_count: runtime.rescuedCount,
            },
          });

          if (runtime.carryingId) {
            const dropped = runtime.civilians.find(
              (civilian) => civilian.id === runtime.carryingId,
            );
            if (dropped) {
              dropped.x = clamp(runtime.player.x + 20, 200, 920);
              dropped.y = clamp(runtime.player.y + 16, 40, 500);
            }
            runtime.carryingId = null;
            runtime.currentCarryBonus = 0;
          }
        }

        if (runtime.carryingId) {
          const carried = runtime.civilians.find(
            (civilian) => civilian.id === runtime.carryingId,
          );
          if (carried) {
            carried.x = runtime.player.x - 18;
            carried.y = runtime.player.y + 18;
          }

          for (const zone of runtime.toughZones) {
            if (zone.claimed) {
              continue;
            }
            const within =
              distance(runtime.player.x, runtime.player.y, zone.x, zone.y) <=
              zone.radius;
            if (within) {
              zone.claimed = true;
              runtime.currentCarryBonus += zone.points;
              runtime.score += zone.points;
              addFloatingText(
                runtime,
                `+${zone.points}`,
                "#ffd166",
                zone.x,
                zone.y - 12,
              );
              runtime.lastOutcome = `Tough lane cleared +${zone.points}.`;
              pushLog(`Bonus zone captured (+${zone.points}).`);

              void trackEvent({
                gameId: GAME_ID,
                eventType: "tough_zone_bonus",
                runId: runtime.runId,
                valueNum: zone.points,
                metadata: {
                  zone_id: zone.id,
                  rescued_count: runtime.rescuedCount,
                },
              });
            }
          }

          if (runtime.player.x <= SAFE_ZONE_WIDTH - PLAYER_RADIUS) {
            const delivered = runtime.civilians.find(
              (civilian) => civilian.id === runtime.carryingId,
            );
            if (delivered) {
              delivered.rescued = true;
              delivered.x = 76 + runtime.rescuedCount * 8;
              delivered.y = 76 + (runtime.rescuedCount % 4) * 26;
            }

            runtime.carryingId = null;
            runtime.rescuedCount += 1;
            runtime.handoffs += 1;
            runtime.combo += 1;
            runtime.bestCombo = Math.max(runtime.bestCombo, runtime.combo);

            const deliveryPoints =
              120 + runtime.currentCarryBonus + runtime.combo * 15;
            runtime.score += deliveryPoints;
            runtime.lastOutcome = `Civilian secured +${deliveryPoints}.`;
            runtime.objectiveMessage =
              runtime.rescuedCount === TOTAL_CIVILIANS
                ? "All civilians secured. Hold position."
                : "Return to fire zone for next rescue.";
            runtime.fireSpread = Math.max(0, runtime.fireSpread - 1);
            addFloatingText(
              runtime,
              `+${deliveryPoints}`,
              "#7aff8f",
              runtime.player.x + 12,
              runtime.player.y - 20,
              1100,
            );
            pushLog(
              `Rescue ${runtime.rescuedCount}/${TOTAL_CIVILIANS} completed (+${deliveryPoints}).`,
            );

            void trackEvent({
              gameId: GAME_ID,
              eventType: "rescue_dropoff",
              runId: runtime.runId,
              valueNum: deliveryPoints,
              metadata: {
                rescued_count: runtime.rescuedCount,
                combo: runtime.combo,
                carry_bonus: runtime.currentCarryBonus,
                elapsed_ms: Math.round(runtime.elapsedMs),
              },
            });

            void trackEvent({
              gameId: GAME_ID,
              eventType: "relay_handoff",
              runId: runtime.runId,
              valueNum: runtime.handoffs,
              metadata: {
                rescued_count: runtime.rescuedCount,
              },
            });

            runtime.currentCarryBonus = 0;
            runtime.toughZones = runtime.toughZones.map((zone) => ({
              ...zone,
              claimed: false,
            }));
          }
        } else {
          const nearest = runtime.civilians.find(
            (civilian) =>
              !civilian.rescued &&
              distance(
                runtime.player.x,
                runtime.player.y,
                civilian.x,
                civilian.y,
              ) <= 24,
          );
          if (nearest) {
            runtime.carryingId = nearest.id;
            runtime.currentCarryBonus = 0;
            runtime.combo = Math.max(0, runtime.combo);
            runtime.objectiveMessage =
              "Civilian picked up. Bring them to the safe zone on the left.";
            runtime.lastOutcome = "Pickup successful.";
            pushLog("Civilian picked up.");

            void trackEvent({
              gameId: GAME_ID,
              eventType: "rescue_pickup",
              runId: runtime.runId,
              metadata: {
                civilian_id: nearest.id,
                x: Math.round(nearest.x),
                y: Math.round(nearest.y),
              },
            });
          }
        }

        runtime.fireSpreadAccumulatorMs += deltaMs;
        runtime.fireRecoveryAccumulatorMs += deltaMs;
        const spreadThreshold = clamp(
          12_000 + runtime.rescuedCount * 900,
          12_000,
          18_000,
        );
        if (runtime.fireSpreadAccumulatorMs >= spreadThreshold) {
          runtime.fireSpreadAccumulatorMs = 0;
          const spreadChance = runtime.carryingId ? 0.14 : 0.22;
          if (Math.random() < spreadChance) {
            runtime.fireSpread = Math.min(
              TOTAL_CIVILIANS,
              runtime.fireSpread + 1,
            );
            void trackEvent({
              gameId: GAME_ID,
              eventType: "fire_spread",
              runId: runtime.runId,
              valueNum: runtime.fireSpread,
            });
          }
        }

        if (runtime.fireRecoveryAccumulatorMs >= 10_000) {
          runtime.fireRecoveryAccumulatorMs = 0;
          if (runtime.fireSpread > 0) {
            runtime.fireSpread -= 1;
            void trackEvent({
              gameId: GAME_ID,
              eventType: "fire_contained",
              runId: runtime.runId,
              valueNum: runtime.fireSpread,
            });
          }
        }

        if (
          runtime.fireSpread >= TOTAL_CIVILIANS &&
          runtime.elapsedMs >= FIRE_SPREAD_FATAL_AFTER_MS &&
          runtime.rescuedCount < TOTAL_CIVILIANS
        ) {
          void finalizeRun("lost", "fire_spread");
          return;
        }

        if (runtime.rescuedCount >= TOTAL_CIVILIANS) {
          void trackEvent({
            gameId: GAME_ID,
            eventType: "stork_stand_complete",
            runId: runtime.runId,
            valueNum: runtime.elapsedMs,
            metadata: {
              score: runtime.score,
              combo: runtime.bestCombo,
            },
          });
          void finalizeRun("won", "all_rescued");
          return;
        }
      }

      runtime.floatingTexts = runtime.floatingTexts
        .map((item) => ({
          ...item,
          y: item.y - deltaSeconds * 26,
          ttlMs: item.ttlMs - deltaMs,
        }))
        .filter((item) => item.ttlMs > 0);

      runtime.confetti = runtime.confetti
        .map((piece) => ({
          ...piece,
          x: piece.x + piece.vx * deltaSeconds,
          y: piece.y + piece.vy * deltaSeconds,
          vy: piece.vy + 240 * deltaSeconds,
          ttlMs: piece.ttlMs - deltaMs,
        }))
        .filter((piece) => piece.ttlMs > 0 && piece.y < WORLD_HEIGHT + 120);
    };

    const drawGame = (runtime: RuntimeState, nowMs: number) => {
      const width = layoutRef.current.width;
      const height = layoutRef.current.height;
      context.clearRect(0, 0, width, height);

      const scale = Math.min(width / WORLD_WIDTH, height / WORLD_HEIGHT);
      const offsetX = (width - WORLD_WIDTH * scale) / 2;
      const offsetY = (height - WORLD_HEIGHT * scale) / 2;

      context.save();
      context.translate(offsetX, offsetY);
      context.scale(scale, scale);

      const gradient = context.createLinearGradient(
        0,
        0,
        WORLD_WIDTH,
        WORLD_HEIGHT,
      );
      gradient.addColorStop(0, "#080d1a");
      gradient.addColorStop(0.6, "#0f162b");
      gradient.addColorStop(1, "#1d1022");
      context.fillStyle = gradient;
      context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      context.strokeStyle = "rgba(138, 168, 255, 0.16)";
      context.lineWidth = 1;
      for (let x = 0; x < WORLD_WIDTH; x += 32) {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x, WORLD_HEIGHT);
        context.stroke();
      }
      for (let y = 0; y < WORLD_HEIGHT; y += 32) {
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(WORLD_WIDTH, y);
        context.stroke();
      }

      context.fillStyle = "#123123";
      context.fillRect(0, 0, SAFE_ZONE_WIDTH, WORLD_HEIGHT);
      context.strokeStyle = "#7aff8f";
      context.lineWidth = 3;
      context.strokeRect(3, 3, SAFE_ZONE_WIDTH - 6, WORLD_HEIGHT - 6);
      context.fillStyle = "rgba(122, 255, 143, 0.2)";
      context.fillRect(SAFE_ZONE_WIDTH - 20, 0, 20, WORLD_HEIGHT);
      context.fillStyle = "#e9ffe8";
      context.font = "700 18px ui-sans-serif";
      context.fillText("SAFE ZONE", 24, 30);

      for (const zone of runtime.fireZones) {
        context.fillStyle = "rgba(255, 82, 96, 0.18)";
        context.fillRect(zone.x, zone.y, zone.width, zone.height);
        context.strokeStyle = "rgba(255, 120, 132, 0.78)";
        context.lineWidth = 2.2;
        context.strokeRect(zone.x, zone.y, zone.width, zone.height);

        for (let flame = 0; flame < 7; flame += 1) {
          const px = zone.x + 18 + flame * ((zone.width - 36) / 6);
          const pulse = Math.sin(nowMs * 0.004 + flame * 0.7) * 8;
          const topY = zone.y + zone.height - 18 - pulse;
          context.fillStyle = "rgba(255, 180, 96, 0.86)";
          context.beginPath();
          context.moveTo(px - 8, zone.y + zone.height - 6);
          context.quadraticCurveTo(px, topY, px + 8, zone.y + zone.height - 6);
          context.fill();
        }
      }

      context.fillStyle = "#ffd166";
      context.font = "700 16px ui-sans-serif";
      context.fillText("FIRELINE", 738, 32);

      for (const hazard of runtime.hazards) {
        context.fillStyle = "rgba(255, 106, 106, 0.28)";
        context.fillRect(hazard.x, hazard.y, hazard.width, hazard.height);
        context.strokeStyle = "#ff8898";
        context.lineWidth = 2;
        context.strokeRect(hazard.x, hazard.y, hazard.width, hazard.height);

        for (let index = 0; index < 5; index += 1) {
          const cellX = hazard.x + 8 + index * 22;
          context.beginPath();
          context.moveTo(cellX, hazard.y + hazard.height / 2);
          context.lineTo(cellX + 9, hazard.y + 4);
          context.lineTo(cellX + 9, hazard.y + hazard.height - 4);
          context.closePath();
          context.fillStyle = "rgba(255, 194, 204, 0.9)";
          context.fill();
        }
      }

      for (const zone of runtime.toughZones) {
        context.save();
        context.globalAlpha = zone.claimed ? 0.23 : 1;
        context.fillStyle = "rgba(255, 209, 102, 0.14)";
        context.beginPath();
        context.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = "#ffd166";
        context.lineWidth = 2;
        context.stroke();
        drawStar(context, zone.x, zone.y, 5, 11, 5.2);
        context.fillStyle = "#fff5cc";
        context.font = "700 13px ui-sans-serif";
        context.fillText(`+${zone.points}`, zone.x - 15, zone.y + 26);
        context.restore();
      }

      for (const civilian of runtime.civilians) {
        if (civilian.rescued) {
          drawPerson(context, civilian.x, civilian.y, "#7aff8f", "#c7ffcf");
          continue;
        }

        if (runtime.carryingId === civilian.id) {
          drawPerson(context, civilian.x, civilian.y, "#ffcf7d", "#fff4cc");
          continue;
        }

        drawPerson(context, civilian.x, civilian.y, "#ff8fa0", "#ffd6de");
      }

      drawPerson(
        context,
        runtime.player.x,
        runtime.player.y,
        "#86a8ff",
        "#d6e3ff",
      );
      if (runtime.phase === "active" && runtime.carryingId) {
        context.strokeStyle = "rgba(255,255,255,0.8)";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(runtime.player.x - 2, runtime.player.y + 2);
        context.lineTo(runtime.player.x - 18, runtime.player.y + 14);
        context.stroke();
      }

      for (const text of runtime.floatingTexts) {
        context.fillStyle = text.color;
        context.font = "700 16px ui-sans-serif";
        context.fillText(text.text, text.x, text.y);
      }

      for (const piece of runtime.confetti) {
        context.fillStyle = piece.color;
        context.fillRect(piece.x, piece.y, piece.size, piece.size);
      }

      if (runtime.phase === "briefing") {
        context.fillStyle = "rgba(4, 8, 16, 0.72)";
        context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        context.fillStyle = "#f8f8fb";
        context.font = "700 30px ui-sans-serif";
        context.fillText("Rescue Briefing", 338, 218);
        context.font = "600 18px ui-sans-serif";
        context.fillText(
          "Move with WASD/Arrow keys. Sprint with Shift. Avoid debris. Save everyone.",
          160,
          255,
        );
        context.fillText("Press Enter or Start Mission.", 338, 286);
      }

      if (runtime.paused && runtime.phase === "active") {
        context.fillStyle = "rgba(4, 8, 16, 0.52)";
        context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        context.fillStyle = "#f8f8fb";
        context.font = "700 28px ui-sans-serif";
        context.fillText("Paused", 430, 266);
      }

      if (runtime.phase === "finished") {
        context.fillStyle = "rgba(4, 8, 16, 0.42)";
        context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        context.fillStyle = runtime.result === "won" ? "#7aff8f" : "#ff9fa8";
        context.font = "700 34px ui-sans-serif";
        context.fillText(
          runtime.result === "won" ? "Mission Success" : "Mission Failed",
          330,
          250,
        );
        context.fillStyle = "#f8f8fb";
        context.font = "600 18px ui-sans-serif";
        context.fillText(runtime.lastOutcome, 250, 285);
      }

      context.restore();
    };

    const frame = (nowMs: number) => {
      const runtime = runtimeRef.current as RuntimeState;
      updateGame(runtime, nowMs);
      drawGame(runtime, nowMs);

      if (nowMs - lastViewSyncAt > 80) {
        setView(toView(runtime));
        lastViewSyncAt = nowMs;
      }

      animationId = window.requestAnimationFrame(frame);
    };

    animationId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(animationId);
      observer.disconnect();
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [
    finalizeRun,
    pushLog,
    resetMission,
    startMission,
    togglePause,
    trackEvent,
  ]);

  const rescueProgress = useMemo(
    () => Math.round((view.rescuedCount / TOTAL_CIVILIANS) * 100),
    [view.rescuedCount],
  );

  return (
    <main>
      <div className="game-shell space-y-5">
        <section className="game-card p-4 md:p-5">
          <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="muted text-xs font-black uppercase tracking-[0.24em]">
                Snowflake Rescue Ops
              </p>
              <h1 className="mt-1 flex items-center gap-2 text-2xl font-black uppercase tracking-[0.08em] md:text-3xl">
                <Snowflake className="size-7" /> Fireline Rescue Field
              </h1>
              <p className="muted mt-1 text-xs uppercase tracking-[0.12em]">
                WASD / Arrows move | Shift sprint | P pause | R reset | M menu
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 lg:max-w-[52%]">
              <div className="stat-tile min-w-[102px] px-3 py-2">
                <p className="muted text-[10px] font-black uppercase">Score</p>
                <p className="text-sm font-black">
                  {view.score.toLocaleString()}
                </p>
              </div>
              <div className="stat-tile min-w-[102px] px-3 py-2">
                <p className="muted text-[10px] font-black uppercase">
                  Rescued
                </p>
                <p className="text-sm font-black">
                  {view.rescuedCount}/{TOTAL_CIVILIANS}
                </p>
              </div>
              <div className="stat-tile min-w-[102px] px-3 py-2">
                <p className="muted text-[10px] font-black uppercase">Heat</p>
                <p className="text-sm font-black">{view.heat}%</p>
              </div>
              <div className="stat-tile min-w-[102px] px-3 py-2">
                <p className="muted text-[10px] font-black uppercase">
                  Fire Spread
                </p>
                <p className="text-sm font-black">{view.fireSpread}</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <canvas
              ref={canvasRef}
              className="aspect-[16/9] w-full rounded-xl border border-[var(--border)] bg-[var(--input)]"
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-end p-3">
              <button
                type="button"
                className="pointer-events-auto rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-xs font-black uppercase tracking-[0.08em] text-[var(--foreground)]"
                onClick={() => setMenuOpen((current) => !current)}
              >
                <Menu className="mr-1 inline size-4" />
                {menuOpen ? "Close Menu" : "Main Menu"}
              </button>
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-start p-3">
              <div className="rounded-lg border border-[var(--border)] bg-black/70 px-3 py-2 text-white">
                <p className="text-[10px] font-black uppercase tracking-[0.12em]">
                  Time Left
                </p>
                <p className="text-lg font-black tabular-nums">
                  {formatDuration(view.timeLeftMs)}
                </p>
              </div>
            </div>

            {view.phase === "active" && !view.paused && !menuOpen && (
              <fieldset
                className="touch-controls absolute inset-x-0 bottom-1 z-10"
                aria-label="Rescue controls"
              >
                {[
                  ["ArrowLeft", "Move left", "←"],
                  ["ArrowUp", "Move up", "↑"],
                  ["ArrowDown", "Move down", "↓"],
                  ["ArrowRight", "Move right", "→"],
                  ["ShiftLeft", "Sprint", "Sprint"],
                ].map(([key, label, text]) => (
                  <HoldButton
                    key={key}
                    label={label}
                    onHold={(held) => {
                      touchRef.current[key] = held;
                    }}
                  >
                    {text}
                  </HoldButton>
                ))}
              </fieldset>
            )}

            {view.phase === "briefing" && !menuOpen ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <button
                  type="button"
                  className="pointer-events-auto rounded-full bg-white px-8 py-3 text-base font-black uppercase tracking-[0.08em] text-black shadow-sm transition hover:bg-white/90"
                  onClick={startMission}
                >
                  <Play className="mr-2 inline size-4" />
                  Start Mission
                </button>
              </div>
            ) : null}

            {menuOpen ? (
              <div className="absolute inset-0 z-20 bg-black/45 p-3 sm:p-4">
                <div className="h-full overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xl font-black uppercase tracking-[0.08em]">
                      Main Menu
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {view.phase === "active" ? (
                        <button
                          type="button"
                          className="game-button"
                          onClick={togglePause}
                        >
                          {view.paused ? (
                            <>
                              <Play className="mr-1 inline size-4" /> Resume
                            </>
                          ) : (
                            <>
                              <Pause className="mr-1 inline size-4" /> Pause
                            </>
                          )}
                        </button>
                      ) : null}
                      {view.phase === "briefing" ? (
                        <button
                          type="button"
                          className="game-button"
                          onClick={startMission}
                        >
                          <Play className="mr-1 inline size-4" /> Start
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="game-button"
                        onClick={() => void resetMission()}
                      >
                        <RefreshCw className="mr-1 inline size-4" /> New Run
                      </button>
                      <button
                        type="button"
                        className="game-button"
                        onClick={refreshSummary}
                      >
                        <Activity className="mr-1 inline size-4" /> Refresh
                        Stats
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
                    <div className="space-y-5">
                      <article className="space-y-3">
                        <h3 className="flex items-center gap-2 text-lg font-black uppercase tracking-[0.08em]">
                          <Users className="size-5" /> Mission Log
                        </h3>
                        <p className="muted text-sm">{view.lastOutcome}</p>
                        <div className="space-y-2">
                          {logLines.length > 0 ? (
                            logLines.map((line, index) => (
                              <div
                                key={`log-${index + 1}`}
                                className="stat-tile p-2 text-xs font-semibold uppercase tracking-[0.08em]"
                              >
                                {line}
                              </div>
                            ))
                          ) : (
                            <div className="stat-tile p-2 text-xs font-semibold uppercase tracking-[0.08em]">
                              Waiting for first action.
                            </div>
                          )}
                        </div>
                      </article>

                      <article className="space-y-2">
                        <h3 className="flex items-center gap-2 text-lg font-black uppercase tracking-[0.08em]">
                          <Trophy className="size-5" /> Mission Notes
                        </h3>
                        <div className="stat-tile flex items-center gap-2 text-xs uppercase tracking-[0.1em]">
                          <ArrowRight className="size-3.5" /> Carry through
                          tough zones for bonus points.
                        </div>
                        <div className="stat-tile flex items-center gap-2 text-xs uppercase tracking-[0.1em]">
                          <AlertTriangle className="size-3.5" /> Debris hits
                          reset combo and can drop civilians.
                        </div>
                        <div className="stat-tile flex items-center gap-2 text-xs uppercase tracking-[0.1em]">
                          <Flame className="size-3.5" /> Rescue all{" "}
                          {TOTAL_CIVILIANS} before fire spread maxes out.
                        </div>
                      </article>
                    </div>

                    <div className="space-y-5">
                      <article className="space-y-3">
                        <h3 className="flex items-center gap-2 text-lg font-black uppercase tracking-[0.08em]">
                          <Gauge className="size-5" /> Current Stats
                        </h3>
                        <div className="stat-grid">
                          <div className="stat-tile">
                            <p className="muted text-xs font-black uppercase">
                              Run
                            </p>
                            <p className="text-lg font-black">
                              {view.runId.slice(0, 10)}
                            </p>
                          </div>
                          <div className="stat-tile">
                            <p className="muted text-xs font-black uppercase">
                              Score
                            </p>
                            <p className="text-lg font-black">
                              {view.score.toLocaleString()}
                            </p>
                          </div>
                          <div className="stat-tile">
                            <p className="muted text-xs font-black uppercase">
                              Progress
                            </p>
                            <p className="text-lg font-black">
                              {rescueProgress}%
                            </p>
                          </div>
                          <div className="stat-tile">
                            <p className="muted text-xs font-black uppercase">
                              Best Time
                            </p>
                            <p className="text-lg font-black">
                              {personalBestMs
                                ? formatDuration(personalBestMs)
                                : "N/A"}
                            </p>
                          </div>
                          <div className="stat-tile">
                            <p className="muted text-xs font-black uppercase">
                              Combo
                            </p>
                            <p className="text-lg font-black">
                              x{Math.max(1, view.bestCombo)}
                            </p>
                          </div>
                          <div className="stat-tile">
                            <p className="muted text-xs font-black uppercase">
                              Sync
                            </p>
                            <p className="text-lg font-black">Local</p>
                          </div>
                        </div>
                      </article>

                      <article className="space-y-3">
                        <h3 className="flex items-center gap-2 text-lg font-black uppercase tracking-[0.08em]">
                          <Activity className="size-5" /> Session activity
                        </h3>
                        <div className="space-y-2">
                          <div className="stat-tile flex items-center justify-between text-sm font-semibold">
                            <span>Total Events</span>
                            <strong>
                              {(summary?.totalEvents ?? 0).toLocaleString()}
                            </strong>
                          </div>
                          <div className="stat-tile flex items-center justify-between text-sm font-semibold">
                            <span>Sessions</span>
                            <strong>{summary?.totalSessions ?? 0}</strong>
                          </div>
                          <div className="stat-tile flex items-center justify-between text-sm font-semibold">
                            <span>Rescue Pickups</span>
                            <strong>
                              {eventCount(summary, "rescue_pickup")}
                            </strong>
                          </div>
                          <div className="stat-tile flex items-center justify-between text-sm font-semibold">
                            <span>Dropoffs</span>
                            <strong>
                              {eventCount(summary, "rescue_dropoff")}
                            </strong>
                          </div>
                          <div className="stat-tile flex items-center justify-between text-sm font-semibold">
                            <span>Tough Zone Bonus</span>
                            <strong>
                              {eventCount(summary, "tough_zone_bonus")}
                            </strong>
                          </div>
                          <div className="stat-tile flex items-center justify-between text-sm font-semibold">
                            <span>Mishaps</span>
                            <strong>
                              {eventCount(summary, "relay_mishap")}
                            </strong>
                          </div>
                        </div>
                      </article>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
