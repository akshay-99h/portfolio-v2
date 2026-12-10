"use client";

import {
  Activity,
  Fuel,
  Gem,
  Pickaxe,
  RefreshCw,
  Rocket,
  Snowflake,
  Wrench,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type AnalyticsSummary,
  getLocalSummary,
  sendSingleEvent,
} from "../local-events";

const GAME_ID = "ice-climber-clicker";
const GAME_TITLE = "Ice Climber Clicker";

type Resource = {
  id: "ice" | "amber" | "coin";
  label: string;
  short: string;
  color: string;
};

const RESOURCES: readonly Resource[] = [
  { id: "ice", label: "Ice Shards", short: "ICE", color: "#818cf8" },
  { id: "amber", label: "Amber Ore", short: "AMB", color: "#2dd4bf" },
  { id: "coin", label: "Summit Coin", short: "SCN", color: "#fcd34d" },
] as const;

type ResourceId = (typeof RESOURCES)[number]["id"];
type ResourceMap = Record<ResourceId, number>;

type RockNode = {
  id: number;
  x: number;
  radius: number;
  hardness: number;
  maxHardness: number;
  kind: ResourceId;
  mined: boolean;
};

type ShaftNode = {
  id: number;
  x: number;
  width: number;
  depth: number;
  cooldownUntil: number;
};

type RuntimeGame = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  jumpQueued: boolean;
  wheelSpin: number;
  fuel: number;
  integrity: number;
  crystals: number;
  score: number;
  distance: number;
  altitude: number;
  timeMs: number;
  rocks: RockNode[];
  shafts: ShaftNode[];
  inventory: ResourceMap;
  ended: boolean;
  message: string;
  lastDamageAt: number;
  lastRunTickAt: number;
};

type UISnapshot = {
  x: number;
  y: number;
  speed: number;
  fuel: number;
  integrity: number;
  crystals: number;
  score: number;
  distance: number;
  altitude: number;
  timeSec: number;
  ended: boolean;
  message: string;
  nearRock: boolean;
  nearShaft: boolean;
  inventory: ResourceMap;
};

type Controls = {
  left: boolean;
  right: boolean;
};

type SparklineProps = {
  title: string;
  values: number[];
  stroke: string;
  glow: string;
};

type EventMetadata = Record<string, string | number | boolean | null>;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function createRunId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `run-${crypto.randomUUID()}`;
  }

  return `run-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function hashNoise(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function createResourceMap(
  initializer: (resource: Resource) => number,
): ResourceMap {
  return RESOURCES.reduce((acc, resource) => {
    acc[resource.id] = initializer(resource);
    return acc;
  }, {} as ResourceMap);
}

function terrainAt(x: number): number {
  const hill =
    390 -
    Math.sin(x * 0.004) * 78 -
    Math.sin(x * 0.0092 + 1.7) * 44 -
    Math.sin(x * 0.0017 + 0.35) * 132;
  return clamp(hill, 130, 515);
}

function terrainSlope(x: number): number {
  return (terrainAt(x + 2) - terrainAt(x - 2)) / 4;
}

function buildRocks(): RockNode[] {
  return Array.from({ length: 220 }, (_, index) => {
    const seed = index + 1;
    const resource =
      RESOURCES[Math.floor(hashNoise(seed * 2.8) * RESOURCES.length)] ??
      RESOURCES[0];
    const x = 310 + index * 150 + Math.floor(hashNoise(seed * 4.1) * 100);
    const radius = 14 + Math.floor(hashNoise(seed * 1.5) * 13);
    const hardness = 3 + Math.floor(hashNoise(seed * 6.5) * 5);

    return {
      id: index,
      x,
      radius,
      hardness,
      maxHardness: hardness,
      kind: resource.id,
      mined: false,
    };
  });
}

function buildShafts(): ShaftNode[] {
  return Array.from({ length: 56 }, (_, index) => {
    const seed = index + 5;
    return {
      id: index,
      x: 760 + index * 690 + Math.floor(hashNoise(seed * 3.2) * 180),
      width: 90 + Math.floor(hashNoise(seed * 2.2) * 45),
      depth: 135 + Math.floor(hashNoise(seed * 7.4) * 125),
      cooldownUntil: 0,
    };
  });
}

function createRuntime(): RuntimeGame {
  const x = 60;
  const y = terrainAt(x) - 24;
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    onGround: true,
    jumpQueued: false,
    wheelSpin: 0,
    fuel: 100,
    integrity: 100,
    crystals: 180,
    score: 0,
    distance: x,
    altitude: 0,
    timeMs: 0,
    rocks: buildRocks(),
    shafts: buildShafts(),
    inventory: createResourceMap(() => 0),
    ended: false,
    message: "Mission online: climb, mine, and keep the rig intact.",
    lastDamageAt: 0,
    lastRunTickAt: 0,
  };
}

function snapshotFromRuntime(runtime: RuntimeGame): UISnapshot {
  const nearRock = runtime.rocks.some(
    (rock) => !rock.mined && Math.abs(rock.x - runtime.x) < 96,
  );
  const nearShaft = runtime.shafts.some(
    (shaft) =>
      Math.abs(shaft.x - runtime.x) < shaft.width * 0.8 &&
      runtime.timeMs >= shaft.cooldownUntil,
  );

  return {
    x: runtime.x,
    y: runtime.y,
    speed: runtime.vx,
    fuel: runtime.fuel,
    integrity: runtime.integrity,
    crystals: runtime.crystals,
    score: runtime.score,
    distance: runtime.distance,
    altitude: runtime.altitude,
    timeSec: runtime.timeMs / 1000,
    ended: runtime.ended,
    message: runtime.message,
    nearRock,
    nearShaft,
    inventory: { ...runtime.inventory },
  };
}

function formatTimer(timeSec: number) {
  const total = Math.max(0, Math.floor(timeSec));
  const minutes = Math.floor(total / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (total % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function smoothPath(points: Array<[number, number]>) {
  if (points.length === 0) {
    return "";
  }

  let path = `M ${points[0][0]} ${points[0][1]}`;
  for (let index = 1; index < points.length; index += 1) {
    const [x0, y0] = points[index - 1];
    const [x1, y1] = points[index];
    const cx = (x0 + x1) / 2;
    path += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
  }
  return path;
}

function SparklineChart({ title, values, stroke, glow }: SparklineProps) {
  const width = 288;
  const height = 108;
  const topPad = 12;
  const bottomPad = 14;
  const usableHeight = height - topPad - bottomPad;
  const min = Math.min(...values, 0);
  const max = Math.max(...values, min + 1);
  const range = max - min;
  const idBase = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const points = values.map<[number, number]>((value, index) => {
    const x = (index / Math.max(values.length - 1, 1)) * width;
    const normalized = (value - min) / range;
    const y = topPad + (1 - normalized) * usableHeight;
    return [x, y];
  });

  const path = smoothPath(points);
  const area = `${path} L ${width} ${height} L 0 ${height} Z`;

  return (
    <div className="stat-tile p-0">
      <div className="flex items-center justify-between px-3 pt-3">
        <p className="muted text-[11px] font-black uppercase tracking-[0.14em]">
          {title}
        </p>
        <p className="text-xs font-black">
          {Math.round(values[values.length - 1] ?? 0).toLocaleString()}
        </p>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-24 w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${idBase}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={glow} stopOpacity="0.42" />
            <stop offset="100%" stopColor={glow} stopOpacity="0" />
          </linearGradient>
        </defs>

        {Array.from({ length: 4 }).map((_, row) => {
          const y = topPad + row * ((height - topPad) / 4);
          return (
            <line
              key={y}
              x1="0"
              y1={y}
              x2={width}
              y2={y}
              stroke="rgba(255,255,255,0.12)"
              strokeDasharray="3 4"
            />
          );
        })}

        <path d={area} fill={`url(#${idBase}-fill)`} />
        <path
          d={path}
          stroke={glow}
          strokeWidth="5"
          fill="none"
          opacity="0.22"
        />
        <path d={path} stroke={stroke} strokeWidth="2.2" fill="none" />
        {points.length > 0 ? (
          <circle
            cx={points[points.length - 1][0]}
            cy={points[points.length - 1][1]}
            r="4"
            fill={stroke}
          />
        ) : null}
      </svg>
    </div>
  );
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  runtime: RuntimeGame,
  width: number,
  height: number,
  isMiningPulse: boolean,
) {
  const cameraX = runtime.x - width * 0.34;

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#93c5fd");
  sky.addColorStop(0.58, "#60a5fa");
  sky.addColorStop(1, "#1d4ed8");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const sunlight = ctx.createRadialGradient(
    width * 0.78,
    height * 0.2,
    20,
    width * 0.78,
    height * 0.2,
    120,
  );
  sunlight.addColorStop(0, "rgba(255,255,255,0.95)");
  sunlight.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sunlight;
  ctx.beginPath();
  ctx.arc(width * 0.78, height * 0.2, 120, 0, Math.PI * 2);
  ctx.fill();

  const drawParallax = (
    amplitude: number,
    freq: number,
    offsetY: number,
    color: string,
    parallax: number,
  ) => {
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let sx = 0; sx <= width; sx += 6) {
      const wx = cameraX * parallax + sx;
      const py =
        offsetY -
        Math.sin(wx * freq) * amplitude -
        Math.sin(wx * (freq * 0.52)) * (amplitude * 0.45);
      ctx.lineTo(sx, py);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  drawParallax(30, 0.0056, height * 0.55, "rgba(44,90,155,0.35)", 0.2);
  drawParallax(52, 0.0068, height * 0.64, "rgba(32,75,136,0.45)", 0.32);
  drawParallax(70, 0.0082, height * 0.72, "rgba(24,55,105,0.58)", 0.5);

  const terrainPath = new Path2D();
  terrainPath.moveTo(0, height);
  for (let sx = 0; sx <= width; sx += 3) {
    const wx = cameraX + sx;
    terrainPath.lineTo(sx, terrainAt(wx));
  }
  terrainPath.lineTo(width, height);
  terrainPath.closePath();

  const ground = ctx.createLinearGradient(0, 140, 0, height);
  ground.addColorStop(0, "#f8fafc");
  ground.addColorStop(0.32, "#dbeafe");
  ground.addColorStop(1, "#94a3b8");
  ctx.fillStyle = ground;
  ctx.fill(terrainPath);

  ctx.save();
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let sx = 0; sx <= width; sx += 4) {
    const wx = cameraX + sx;
    const ty = terrainAt(wx);
    if (sx === 0) {
      ctx.moveTo(sx, ty);
    } else {
      ctx.lineTo(sx, ty);
    }
  }
  ctx.stroke();
  ctx.restore();

  for (const shaft of runtime.shafts) {
    const sx = shaft.x - cameraX;
    if (sx < -220 || sx > width + 220) {
      continue;
    }

    const top = terrainAt(shaft.x);
    const left = sx - shaft.width / 2;
    const available = runtime.timeMs >= shaft.cooldownUntil;

    ctx.fillStyle = available ? "rgba(15,23,42,0.9)" : "rgba(30,41,59,0.86)";
    ctx.fillRect(left, top + 2, shaft.width, shaft.depth);
    ctx.strokeStyle = "rgba(251,191,36,0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(left, top + 2, shaft.width, shaft.depth);

    const railGap = (shaft.depth - 28) / 7;
    ctx.strokeStyle = "rgba(250,250,250,0.24)";
    for (let rail = 0; rail < 7; rail += 1) {
      const y = top + 18 + railGap * rail;
      ctx.beginPath();
      ctx.moveTo(left + 10, y);
      ctx.lineTo(left + shaft.width - 10, y);
      ctx.stroke();
    }

    ctx.fillStyle = available ? "rgba(34,197,94,0.25)" : "rgba(244,63,94,0.18)";
    ctx.fillRect(left + 5, top + 7, shaft.width - 10, 15);

    if (Math.abs(runtime.x - shaft.x) < shaft.width * 0.8) {
      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 12px 'DM Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(available ? "SHAFT READY" : "SHAFT COOLING", sx, top - 12);
    }
  }

  for (const rock of runtime.rocks) {
    if (rock.mined) {
      continue;
    }

    const sx = rock.x - cameraX;
    if (sx < -130 || sx > width + 130) {
      continue;
    }

    const sy = terrainAt(rock.x) - rock.radius;
    const hpPct = rock.hardness / rock.maxHardness;

    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.arc(sx, sy, rock.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(sx - 16, sy - rock.radius - 11, 32, 4);

    ctx.fillStyle =
      hpPct > 0.55 ? "#4ade80" : hpPct > 0.3 ? "#facc15" : "#f87171";
    ctx.fillRect(sx - 16, sy - rock.radius - 11, 32 * hpPct, 4);
  }

  const minerX = runtime.x - cameraX;
  const minerY = runtime.y;
  const tilt = clamp(terrainSlope(runtime.x) * 0.2, -0.45, 0.45);

  ctx.save();
  ctx.translate(minerX, minerY);
  ctx.rotate(tilt);

  ctx.fillStyle = "rgba(15,23,42,0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 23, 28, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const wheelRadius = 11;
  const wheelOffset = 17;
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(-wheelOffset, 18, wheelRadius, 0, Math.PI * 2);
  ctx.arc(wheelOffset, 18, wheelRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(
    -wheelOffset,
    18,
    wheelRadius - 3,
    runtime.wheelSpin,
    runtime.wheelSpin + Math.PI * 1.9,
  );
  ctx.arc(
    wheelOffset,
    18,
    wheelRadius - 3,
    runtime.wheelSpin,
    runtime.wheelSpin + Math.PI * 1.9,
  );
  ctx.stroke();

  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(-23, -2, 46, 19);
  ctx.fillStyle = "#93c5fd";
  ctx.fillRect(-8, -16, 19, 14);

  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(-2, -20, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#a16207";
  ctx.fillRect(17, 1, 20, 5);
  ctx.strokeStyle = "#fef3c7";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(36, 3);
  ctx.lineTo(43, -7);
  ctx.lineTo(48, 3);
  ctx.stroke();

  if (isMiningPulse) {
    for (let spark = 0; spark < 6; spark += 1) {
      const angle = (Math.PI * 2 * spark) / 6;
      const sx = 45 + Math.cos(angle) * 7;
      const sy = -1 + Math.sin(angle) * 7;
      ctx.strokeStyle = "#facc15";
      ctx.beginPath();
      ctx.moveTo(45, -1);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export default function Home() {
  const initialRuntime = useMemo(() => createRuntime(), []);
  const runtimeRef = useRef<RuntimeGame>(initialRuntime);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controlsRef = useRef<Controls>({ left: false, right: false });
  const emitRef = useRef<
    (eventType: string, valueNum?: number, metadata?: EventMetadata) => void
  >(() => {});

  const [runId, setRunId] = useState(createRunId);
  const [ui, setUi] = useState<UISnapshot>(() =>
    snapshotFromRuntime(initialRuntime),
  );
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [feed, setFeed] = useState<string[]>([
    "Rig online: move with A/D, jump with W/Space, mine with E.",
  ]);
  const [miners, setMiners] = useState(0);
  const [pickaxes, setPickaxes] = useState(1);
  const [prestige, setPrestige] = useState(0);
  const [minePulseAt, setMinePulseAt] = useState(0);
  const [altitudeSeries, setAltitudeSeries] = useState<number[]>(
    Array.from({ length: 26 }, () => 0),
  );
  const [crystalSeries, setCrystalSeries] = useState<number[]>(
    Array.from({ length: 26 }, () => 0),
  );

  const minersRef = useRef(0);
  const pickaxesRef = useRef(1);
  const prestigeRef = useRef(0);

  const minerCost = Math.floor(80 * 1.42 ** miners);
  const pickaxeCost = Math.floor(115 * 1.5 ** (pickaxes - 1));
  const prestigeRequirement = 2800 + prestige * 920;

  useEffect(() => {
    minersRef.current = miners;
  }, [miners]);

  useEffect(() => {
    pickaxesRef.current = pickaxes;
  }, [pickaxes]);

  useEffect(() => {
    prestigeRef.current = prestige;
  }, [prestige]);

  const refreshSummary = useCallback(() => {
    setSummary(getLocalSummary(GAME_ID));
  }, []);

  const emit = useCallback(
    (eventType: string, valueNum?: number, metadata?: EventMetadata) => {
      void sendSingleEvent({
        gameId: GAME_ID,
        runId,
        eventType,
        valueNum,
        metadata,
      });
    },
    [runId],
  );

  useEffect(() => {
    emitRef.current = emit;
  }, [emit]);

  const pushFeed = useCallback((message: string) => {
    setFeed((current) => [message, ...current].slice(0, 5));
  }, []);

  const updateUi = useCallback(() => {
    setUi(snapshotFromRuntime(runtimeRef.current));
  }, []);

  const restartRun = useCallback(() => {
    runtimeRef.current = createRuntime();
    setRunId(createRunId());
    setFeed(["New run deployed: summit route recalibrated."]);
    updateUi();
  }, [updateUi]);

  const queueJump = useCallback(() => {
    const runtime = runtimeRef.current;
    if (runtime.ended) {
      return;
    }
    runtime.jumpQueued = true;
  }, []);

  const mineNearby = useCallback(() => {
    const runtime = runtimeRef.current;
    if (runtime.ended) {
      return;
    }

    setMinePulseAt(performance.now());

    let closestRock: RockNode | null = null;
    let closestDistance = Number.POSITIVE_INFINITY;

    for (const rock of runtime.rocks) {
      if (rock.mined) {
        continue;
      }

      const distance = Math.abs(rock.x - runtime.x);
      if (distance < 98 && distance < closestDistance) {
        closestDistance = distance;
        closestRock = rock;
      }
    }

    if (closestRock) {
      const damage = pickaxesRef.current * (1.45 + prestigeRef.current * 0.28);
      closestRock.hardness -= damage;
      emitRef.current("mine_hit", Number(damage.toFixed(2)), {
        rock_id: closestRock.id,
        kind: closestRock.kind,
      });

      if (closestRock.hardness <= 0) {
        closestRock.mined = true;
        const qty = randomInt(3, 8) + prestigeRef.current;
        const crystalGain = qty * (6 + pickaxesRef.current * 1.2);

        runtime.inventory[closestRock.kind] += qty;
        runtime.crystals += crystalGain;
        runtime.score += qty * 16;
        runtime.message = `Boulder cracked: +${qty} ${closestRock.kind.toUpperCase()} (+${Math.round(crystalGain)} crystals)`;

        pushFeed(runtime.message);
        emitRef.current("rock_mined", qty, {
          kind: closestRock.kind,
          distance: Math.floor(runtime.distance),
        });
      } else {
        runtime.message = `Mining ${closestRock.kind.toUpperCase()} deposit...`;
      }

      updateUi();
      return;
    }

    let nearestShaft: ShaftNode | null = null;

    for (const shaft of runtime.shafts) {
      if (Math.abs(shaft.x - runtime.x) < shaft.width * 0.8) {
        nearestShaft = shaft;
        break;
      }
    }

    if (nearestShaft && runtime.timeMs >= nearestShaft.cooldownUntil) {
      nearestShaft.cooldownUntil = runtime.timeMs + 6400;
      const resource =
        RESOURCES[randomInt(0, RESOURCES.length - 1)] ?? RESOURCES[0];
      const qty = randomInt(5, 11) + prestigeRef.current;
      const crystalGain = qty * (8 + pickaxesRef.current);

      runtime.inventory[resource.id] += qty;
      runtime.crystals += crystalGain;
      runtime.fuel = Math.min(100, runtime.fuel + 15);
      runtime.score += qty * 11;
      runtime.message = `Shaft haul secured: +${qty} ${resource.short}, fuel restored.`;

      pushFeed(runtime.message);
      emitRef.current("shaft_extract", qty, {
        shaft_id: nearestShaft.id,
        kind: resource.id,
      });
      updateUi();
      return;
    }

    runtime.message =
      "No mineable node in range. Move close to rocks or shafts.";
    updateUi();
  }, [pushFeed, updateUi]);

  const buyMiner = useCallback(() => {
    const runtime = runtimeRef.current;
    if (runtime.ended || runtime.crystals < minerCost) {
      return;
    }

    runtime.crystals -= minerCost;
    setMiners((value) => value + 1);
    runtime.message = "Auto-miner deployed to support the climb.";
    pushFeed(runtime.message);

    emit("miner_buy", minerCost, {
      miners_after: miners + 1,
    });
    updateUi();
  }, [emit, minerCost, miners, pushFeed, updateUi]);

  const buyPickaxe = useCallback(() => {
    const runtime = runtimeRef.current;
    if (runtime.ended || runtime.crystals < pickaxeCost) {
      return;
    }

    runtime.crystals -= pickaxeCost;
    setPickaxes((value) => value + 1);
    runtime.message = "Pickaxe sharpened for harder ore nodes.";
    pushFeed(runtime.message);

    emit("upgrade_buy", pickaxeCost, {
      pickaxes_after: pickaxes + 1,
    });
    updateUi();
  }, [emit, pickaxeCost, pickaxes, pushFeed, updateUi]);

  const refuelRig = useCallback(() => {
    const runtime = runtimeRef.current;
    if (runtime.ended || runtime.crystals < 130 || runtime.fuel >= 100) {
      return;
    }

    runtime.crystals -= 130;
    runtime.fuel = Math.min(100, runtime.fuel + 32);
    runtime.message = "Fuel canisters loaded (+32).";
    emit("fuel_buy", 32, {
      crystals_left: Math.floor(runtime.crystals),
    });
    updateUi();
  }, [emit, updateUi]);

  const repairRig = useCallback(() => {
    const runtime = runtimeRef.current;
    if (runtime.ended || runtime.crystals < 160 || runtime.integrity >= 100) {
      return;
    }

    runtime.crystals -= 160;
    runtime.integrity = Math.min(100, runtime.integrity + 30);
    runtime.message = "Rig reinforced (+30 integrity).";
    emit("rig_repair", 30, {
      crystals_left: Math.floor(runtime.crystals),
    });
    updateUi();
  }, [emit, updateUi]);

  const doPrestige = useCallback(() => {
    const runtime = runtimeRef.current;
    if (runtime.altitude < prestigeRequirement) {
      return;
    }

    const nextPrestige = prestige + 1;
    setPrestige(nextPrestige);
    setMiners(0);
    setPickaxes(1);

    runtimeRef.current = createRuntime();
    setRunId(createRunId());
    setFeed(["Prestige complete: strata hardened, rewards amplified."]);

    emit("prestige", nextPrestige, {
      previous_altitude: runtime.altitude,
    });
    updateUi();
  }, [emit, prestige, prestigeRequirement, updateUi]);

  useEffect(() => {
    emit("run_start", 1, {
      mode: "miner_hill_canvas",
      prestige: prestigeRef.current,
    });
    void refreshSummary();
  }, [emit, refreshSummary]);

  useEffect(() => {
    const interval = window.setInterval(() => {}, 1700);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void refreshSummary();
    }, 13_000);

    return () => {
      window.clearInterval(interval);
    };
  }, [refreshSummary]);

  useEffect(() => {
    const historyTimer = window.setInterval(() => {
      const runtime = runtimeRef.current;
      setAltitudeSeries((current) => [...current.slice(1), runtime.altitude]);
      setCrystalSeries((current) => [...current.slice(1), runtime.crystals]);
    }, 1200);

    return () => {
      window.clearInterval(historyTimer);
    };
  }, []);

  useEffect(() => {
    const passiveTimer = window.setInterval(() => {
      const runtime = runtimeRef.current;
      if (runtime.ended || minersRef.current <= 0) {
        return;
      }

      const passive = minersRef.current * (0.9 + prestigeRef.current * 0.18);
      runtime.crystals += passive;
      runtime.score += passive * 0.7;

      emitRef.current("economy_tick", Number(passive.toFixed(3)), {
        miners: minersRef.current,
      });
      updateUi();
    }, 1000);

    return () => {
      window.clearInterval(passiveTimer);
    };
  }, [updateUi]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "ArrowLeft" || event.code === "KeyA") {
        controlsRef.current.left = true;
        event.preventDefault();
      }

      if (event.code === "ArrowRight" || event.code === "KeyD") {
        controlsRef.current.right = true;
        event.preventDefault();
      }

      if (
        event.code === "KeyW" ||
        event.code === "ArrowUp" ||
        event.code === "Space"
      ) {
        if (!event.repeat) {
          queueJump();
        }
        event.preventDefault();
      }

      if (event.code === "KeyE" && !event.repeat) {
        mineNearby();
      }

      if (event.code === "KeyR" && !event.repeat) {
        restartRun();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "ArrowLeft" || event.code === "KeyA") {
        controlsRef.current.left = false;
      }

      if (event.code === "ArrowRight" || event.code === "KeyD") {
        controlsRef.current.right = false;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [mineNearby, queueJump, restartRun]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };

    resize();
    window.addEventListener("resize", resize);

    let frame = 0;
    let previous = performance.now();
    let lastUiPaint = 0;

    const tick = (now: number) => {
      const runtime = runtimeRef.current;
      const dt = Math.min((now - previous) / 1000, 0.04);
      previous = now;

      runtime.timeMs += dt * 1000;

      if (!runtime.ended) {
        const controls = controlsRef.current;
        const driving = controls.left || controls.right;

        if (runtime.jumpQueued && runtime.onGround) {
          runtime.vy = -215;
          runtime.onGround = false;
          emitRef.current("jump", 1, {
            distance: Math.floor(runtime.distance),
          });
        }
        runtime.jumpQueued = false;

        const enginePower =
          runtime.fuel > 0 ? 170 + prestigeRef.current * 12 : 44;
        if (controls.left) {
          runtime.vx -= enginePower * dt;
        }
        if (controls.right) {
          runtime.vx += enginePower * dt;
        }

        runtime.vx *= runtime.onGround ? 0.942 : 0.985;
        runtime.vx = clamp(runtime.vx, -110, 190 + prestigeRef.current * 8);

        runtime.vy += 460 * dt;
        runtime.x = Math.max(0, runtime.x + runtime.vx * dt);
        runtime.y += runtime.vy * dt;

        const floor = terrainAt(runtime.x) - 24;
        if (runtime.y >= floor) {
          runtime.y = floor;
          runtime.vy = 0;
          runtime.onGround = true;
        } else {
          runtime.onGround = false;
        }

        runtime.wheelSpin += runtime.vx * dt * 0.09;
        runtime.distance = Math.max(runtime.distance, runtime.x);
        runtime.altitude = Math.max(
          runtime.altitude,
          Math.round((530 - terrainAt(runtime.x)) * 2.25),
        );
        runtime.score +=
          dt * (Math.abs(runtime.vx) * 0.22 + runtime.altitude * 0.0024);

        const drivingDrain = driving ? 3.4 : 0.5;
        runtime.fuel = Math.max(0, runtime.fuel - drivingDrain * dt);
        if (!driving && runtime.onGround) {
          runtime.fuel = Math.min(100, runtime.fuel + 1.2 * dt);
        }

        for (const rock of runtime.rocks) {
          if (rock.mined) {
            continue;
          }

          const rockY = terrainAt(rock.x) - rock.radius;
          const dx = runtime.x - rock.x;
          const dy = runtime.y + 12 - rockY;
          const hitDistance = rock.radius + 16;

          if (
            dx * dx + dy * dy <= hitDistance * hitDistance &&
            runtime.timeMs - runtime.lastDamageAt > 480
          ) {
            runtime.lastDamageAt = runtime.timeMs;
            runtime.integrity = Math.max(
              0,
              runtime.integrity - (6 + rock.radius * 0.16),
            );
            runtime.vx *= -0.24;
            runtime.message = "Boulder impact! Repair before hull failure.";
            pushFeed("Collision detected: rig integrity reduced.");

            emitRef.current("rock_hit", 1, {
              distance: Math.floor(runtime.distance),
              integrity: Math.round(runtime.integrity),
            });
          }
        }

        if (runtime.integrity <= 0) {
          runtime.ended = true;
          runtime.message = "Rig collapsed. Press Reset Run to redeploy.";
          emitRef.current("run_fail", runtime.score, {
            reason: "integrity_zero",
            distance: Math.floor(runtime.distance),
          });
        }

        if (runtime.timeMs - runtime.lastRunTickAt > 2200) {
          runtime.lastRunTickAt = runtime.timeMs;
          emitRef.current("run_tick", Math.floor(runtime.distance), {
            fuel: Math.round(runtime.fuel),
            integrity: Math.round(runtime.integrity),
            crystals: Math.round(runtime.crystals),
          });
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      drawScene(
        ctx,
        runtime,
        width,
        height,
        performance.now() - minePulseAt < 220,
      );

      if (now - lastUiPaint > 80) {
        setUi(snapshotFromRuntime(runtime));
        lastUiPaint = now;
      }

      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [minePulseAt, pushFeed]);

  useEffect(() => {
    return () => {
      const runtime = runtimeRef.current;
      void sendSingleEvent({
        gameId: GAME_ID,
        runId,
        eventType: "run_end",
        valueNum: Number(runtime.distance.toFixed(2)),
        metadata: {
          crystals: Math.floor(runtime.crystals),
          score: Math.floor(runtime.score),
          altitude: runtime.altitude,
        },
      });
    };
  }, [runId]);

  const eventCount = (eventType: string) =>
    summary?.totalsByType[eventType] ?? 0;

  return (
    <main className="h-screen overflow-hidden p-3 md:p-4">
      <div className="game-shell h-full">
        <div className="ic-layout">
          <section className="game-card ic-stage-card">
            <header className="ic-stage-header">
              <div>
                <p className="muted text-[11px] font-black uppercase tracking-[0.16em]">
                  Snowflake Miner Workflow
                </p>
                <h1 className="mt-1 flex items-center gap-2 text-2xl font-black uppercase tracking-[0.08em] md:text-3xl">
                  <Snowflake className="size-6" />
                  {GAME_TITLE}
                </h1>
                <p className="muted mt-1 text-xs font-semibold uppercase tracking-[0.08em]">
                  Mountain climb + shaft mining. Clear rocks, hold integrity,
                  maximize distance.
                </p>
              </div>

              <div className="ic-header-actions">
                <button
                  type="button"
                  className="game-button"
                  onClick={mineNearby}
                >
                  <Pickaxe className="mr-1 inline size-4" /> Mine
                </button>
                <button
                  type="button"
                  className="game-button"
                  onClick={restartRun}
                >
                  <RefreshCw className="mr-1 inline size-4" /> Reset Run
                </button>
              </div>
            </header>

            <div className="ic-stage-wrap">
              <canvas ref={canvasRef} className="ic-canvas" />

              <div className="ic-hud-top">
                <div className="ic-hud-pill">
                  DIST {Math.floor(ui.distance)}m
                </div>
                <div className="ic-hud-pill">ALT {ui.altitude}m</div>
                <div className="ic-hud-pill">SPD {ui.speed.toFixed(1)}</div>
                <div className="ic-hud-pill">
                  TIME {formatTimer(ui.timeSec)}
                </div>
              </div>

              <div className="ic-hud-bottom">
                <div className="ic-meter">
                  <span>FUEL</span>
                  <strong>{Math.round(ui.fuel)}%</strong>
                </div>
                <div className="ic-meter">
                  <span>INTEGRITY</span>
                  <strong>{Math.round(ui.integrity)}%</strong>
                </div>
                <div className="ic-meter">
                  <span>CRYSTALS</span>
                  <strong>{Math.floor(ui.crystals).toLocaleString()}</strong>
                </div>
                <div className="ic-meter">
                  <span>SCORE</span>
                  <strong>{Math.floor(ui.score).toLocaleString()}</strong>
                </div>
              </div>
            </div>

            <div className="ic-control-row">
              <button
                type="button"
                className="ic-control-btn"
                onPointerDown={() => {
                  controlsRef.current.left = true;
                }}
                onPointerUp={() => {
                  controlsRef.current.left = false;
                }}
                onPointerLeave={() => {
                  controlsRef.current.left = false;
                }}
              >
                Left (A)
              </button>
              <button
                type="button"
                className="ic-control-btn"
                onClick={queueJump}
              >
                Jump (W / Space)
              </button>
              <button
                type="button"
                className="ic-control-btn"
                onPointerDown={() => {
                  controlsRef.current.right = true;
                }}
                onPointerUp={() => {
                  controlsRef.current.right = false;
                }}
                onPointerLeave={() => {
                  controlsRef.current.right = false;
                }}
              >
                Right (D)
              </button>
              <button
                type="button"
                className={`ic-control-btn ${ui.nearRock || ui.nearShaft ? "ic-mine-ready" : ""}`}
                onClick={mineNearby}
              >
                Mine (E)
              </button>
            </div>

            <p className="ic-status">{ui.message}</p>
          </section>

          <aside className="ic-side-panel">
            <section className="game-card p-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="stat-tile py-2">
                  <p className="muted text-[11px] font-black uppercase">
                    Miners
                  </p>
                  <p className="text-lg font-black">{miners}</p>
                </div>
                <div className="stat-tile py-2">
                  <p className="muted text-[11px] font-black uppercase">
                    Pickaxe
                  </p>
                  <p className="text-lg font-black">Lv {pickaxes}</p>
                </div>
                <div className="stat-tile py-2">
                  <p className="muted text-[11px] font-black uppercase">
                    Prestige
                  </p>
                  <p className="text-lg font-black">{prestige}</p>
                </div>
                <div className="stat-tile py-2">
                  <p className="muted text-[11px] font-black uppercase">
                    Local events
                  </p>
                  <p className="text-lg font-black">
                    {summary?.totalEvents ?? 0}
                  </p>
                </div>
              </div>

              <div className="mt-2 space-y-2">
                <button
                  type="button"
                  className="game-button w-full text-left"
                  onClick={buyMiner}
                  disabled={ui.crystals < minerCost}
                >
                  <Gem className="mr-1 inline size-4" /> Hire Miner (
                  {minerCost.toLocaleString()})
                </button>
                <button
                  type="button"
                  className="game-button w-full text-left"
                  onClick={buyPickaxe}
                  disabled={ui.crystals < pickaxeCost}
                >
                  <Pickaxe className="mr-1 inline size-4" /> Upgrade Pickaxe (
                  {pickaxeCost.toLocaleString()})
                </button>
                <button
                  type="button"
                  className="game-button w-full text-left"
                  onClick={refuelRig}
                  disabled={ui.crystals < 130 || ui.fuel >= 100}
                >
                  <Fuel className="mr-1 inline size-4" /> Refuel (+32)
                </button>
                <button
                  type="button"
                  className="game-button w-full text-left"
                  onClick={repairRig}
                  disabled={ui.crystals < 160 || ui.integrity >= 100}
                >
                  <Wrench className="mr-1 inline size-4" /> Repair (+30)
                </button>
                <button
                  type="button"
                  className="game-button w-full text-left"
                  onClick={doPrestige}
                  disabled={ui.altitude < prestigeRequirement}
                >
                  <Rocket className="mr-1 inline size-4" /> Prestige (
                  {prestigeRequirement.toLocaleString()}m)
                </button>
              </div>
            </section>

            <section className="game-card p-3">
              <p className="text-sm font-black uppercase tracking-[0.12em]">
                Resource Bay
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {RESOURCES.map((resource) => (
                  <div key={resource.id} className="stat-tile py-2">
                    <p className="muted text-[10px] font-black uppercase">
                      {resource.short}
                    </p>
                    <p className="text-sm font-black">
                      {Math.round(ui.inventory[resource.id])}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <SparklineChart
                  title="Altitude"
                  values={altitudeSeries}
                  stroke="#818cf8"
                  glow="#818cf8"
                />
                <SparklineChart
                  title="Crystals"
                  values={crystalSeries}
                  stroke="#2dd4bf"
                  glow="#2dd4bf"
                />
              </div>
            </section>

            <section className="game-card p-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-black uppercase tracking-[0.12em]">
                  Mission Feed
                </p>
                <button
                  type="button"
                  className="game-button !px-2 !py-1 text-xs"
                  onClick={refreshSummary}
                >
                  Sync
                </button>
              </div>

              <div className="mt-2 space-y-1.5">
                {feed.map((entry, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: Repeated log lines can have the same text.
                  <p key={`${entry}-${index}`} className="ic-feed-line">
                    {entry}
                  </p>
                ))}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="stat-tile py-2">
                  <p className="muted text-[11px] font-black uppercase">
                    Events
                  </p>
                  <p className="text-sm font-black">
                    {summary?.totalEvents ?? 0}
                  </p>
                </div>
                <div className="stat-tile py-2">
                  <p className="muted text-[11px] font-black uppercase">Runs</p>
                  <p className="text-sm font-black">
                    {eventCount("run_start")}
                  </p>
                </div>
                <div className="stat-tile py-2">
                  <p className="muted text-[11px] font-black uppercase">
                    Mined
                  </p>
                  <p className="text-sm font-black">
                    {eventCount("rock_mined") + eventCount("shaft_extract")}
                  </p>
                </div>
                <div className="stat-tile py-2">
                  <p className="muted text-[11px] font-black uppercase">
                    Status
                  </p>
                  <p className="flex items-center gap-1 text-sm font-black">
                    <Activity className="size-3.5" />{" "}
                    {ui.ended ? "Ended" : "Live"}
                  </p>
                </div>
              </div>

              <p className="muted mt-2 text-[11px] font-semibold">
                Controls: <code>A/D</code> move, <code>W/Space</code> jump,{" "}
                <code>E</code> mine, <code>R</code> reset.
              </p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
