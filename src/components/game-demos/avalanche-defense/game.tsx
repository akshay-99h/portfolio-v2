"use client";

import {
  Menu,
  RefreshCw,
  Shield,
  Snowflake,
  Swords,
  Target,
  TriangleAlert,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type AnalyticsSummary,
  getLocalSummary,
  sendSingleEvent,
} from "../local-events";

const GAME_ID = "avalanche-defense";

const ROWS = 5;
const COLS = 8;
const TICK_MS = 120;
const BASE_ZONE_PCT = 14;

type TowerKind = "cannon" | "frost" | "rail";

type CellTower = {
  kind: TowerKind;
};

type GridState = (CellTower | null)[][];

type Enemy = {
  id: string;
  row: number;
  hp: number;
  maxHp: number;
  progress: number;
  speed: number;
  slowUntil: number;
  bounty: number;
};

type SpawnEnemy = Omit<Enemy, "progress" | "slowUntil"> & {
  delayTick: number;
};

const TOWER_CONFIG: Record<
  TowerKind,
  {
    label: string;
    cost: number;
    damage: number;
    cooldownMs: number;
    range: number;
    accent: string;
  }
> = {
  cannon: {
    label: "Cannon",
    cost: 90,
    damage: 24,
    cooldownMs: 900,
    range: 3.1,
    accent: "var(--chart-3)",
  },
  frost: {
    label: "Frost",
    cost: 70,
    damage: 11,
    cooldownMs: 760,
    range: 2.5,
    accent: "var(--chart-4)",
  },
  rail: {
    label: "Rail",
    cost: 130,
    damage: 38,
    cooldownMs: 1400,
    range: 4.6,
    accent: "var(--chart-1)",
  },
};

function createRunId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `run-${crypto.randomUUID()}`;
  }

  return `run-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

function createGrid(): GridState {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => null),
  );
}

function buildSpawnQueue(wave: number): SpawnEnemy[] {
  const enemyCount = 6 + wave * 2;
  const queue = Array.from({ length: enemyCount }, (_, index) => {
    const row = Math.floor(Math.random() * ROWS);
    const hp = 52 + wave * 18 + (index % 4) * 15;
    const speed = 0.52 + wave * 0.03 + Math.random() * 0.07;
    const bounty = 20 + wave * 4 + (index % 3) * 3;
    return {
      id: `w${wave}-e${index}-${Math.floor(Math.random() * 9999)}`,
      row,
      hp,
      maxHp: hp,
      speed,
      bounty,
      delayTick: index * 6 + Math.floor(Math.random() * 4),
    };
  });

  return queue.sort((a, b) => a.delayTick - b.delayTick);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function TowerModel({
  kind,
  size = "board",
}: {
  kind: TowerKind;
  size?: "small" | "board" | "hero";
}) {
  return (
    <span
      className={`avd-model avd-model-${kind} avd-model-${size}`}
      aria-hidden="true"
    >
      <span className="avd-model-shadow" />
      <span className="avd-model-plate" />

      {kind === "cannon" ? (
        <>
          <span className="avd-model-cannon-body" />
          <span className="avd-model-cannon-barrel" />
        </>
      ) : null}

      {kind === "frost" ? (
        <>
          <span className="avd-model-frost-crystal avd-crystal-a" />
          <span className="avd-model-frost-crystal avd-crystal-b" />
          <span className="avd-model-frost-crystal avd-crystal-c" />
        </>
      ) : null}

      {kind === "rail" ? (
        <>
          <span className="avd-model-rail-post" />
          <span className="avd-model-rail-beam avd-rail-beam-a" />
          <span className="avd-model-rail-beam avd-rail-beam-b" />
          <span className="avd-model-rail-emitter" />
        </>
      ) : null}
    </span>
  );
}

export default function Page() {
  const [runId, setRunId] = useState(() => createRunId());
  const [wave, setWave] = useState(0);
  const [baseHp, setBaseHp] = useState(100);
  const [credits, setCredits] = useState(260);
  const [upgradeTier, setUpgradeTier] = useState(1);
  const [selectedTower, setSelectedTower] = useState<TowerKind>("cannon");
  const [grid, setGrid] = useState<GridState>(() => createGrid());
  const [enemies, setEnemies] = useState<Enemy[]>([]);
  const [pendingSpawns, setPendingSpawns] = useState(0);
  const [waveActive, setWaveActive] = useState(false);
  const [lastWaveResult, setLastWaveResult] = useState(
    "Set your defense layout, then launch wave 1.",
  );
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const gridRef = useRef<GridState>(grid);
  const hpRef = useRef(baseHp);
  const creditsRef = useRef(credits);
  const upgradeRef = useRef(upgradeTier);
  const waveRef = useRef(wave);
  const waveActiveRef = useRef(waveActive);
  const enemiesRef = useRef<Enemy[]>(enemies);
  const loopRef = useRef<number | null>(null);
  const spawnQueueRef = useRef<SpawnEnemy[]>([]);
  const shotCooldownRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    gridRef.current = grid;
  }, [grid]);

  useEffect(() => {
    hpRef.current = baseHp;
  }, [baseHp]);

  useEffect(() => {
    creditsRef.current = credits;
  }, [credits]);

  useEffect(() => {
    upgradeRef.current = upgradeTier;
  }, [upgradeTier]);

  useEffect(() => {
    waveRef.current = wave;
  }, [wave]);

  useEffect(() => {
    waveActiveRef.current = waveActive;
  }, [waveActive]);

  useEffect(() => {
    enemiesRef.current = enemies;
  }, [enemies]);

  const refreshSummary = useCallback(() => {
    setSummary(getLocalSummary(GAME_ID));
  }, []);

  useEffect(() => {
    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "run_start",
      runId,
      metadata: {
        starter_credits: 260,
      },
    });

    void refreshSummary();
  }, [refreshSummary, runId]);

  useEffect(() => {
    return () => {
      if (loopRef.current !== null) {
        window.clearInterval(loopRef.current);
      }
    };
  }, []);

  const towerCounts = useMemo(() => {
    let cannon = 0;
    let frost = 0;
    let rail = 0;

    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const tower = grid[row][col];
        if (!tower) {
          continue;
        }

        if (tower.kind === "cannon") {
          cannon += 1;
        } else if (tower.kind === "frost") {
          frost += 1;
        } else {
          rail += 1;
        }
      }
    }

    return { cannon, frost, rail };
  }, [grid]);

  const defensePower = useMemo(() => {
    const base =
      towerCounts.cannon * 14 + towerCounts.frost * 9 + towerCounts.rail * 20;
    const tierBoost = 1 + (upgradeTier - 1) * 0.2;
    return Math.round(base * tierBoost);
  }, [towerCounts, upgradeTier]);

  const eventCount = (type: string) => summary?.totalsByType[type] ?? 0;

  const placeTower = (row: number, col: number) => {
    if (waveActiveRef.current) {
      setLastWaveResult("Placement locked while wave is active.");
      return;
    }

    if (hpRef.current <= 0) {
      return;
    }

    if (gridRef.current[row][col]) {
      setLastWaveResult("Cell already occupied. Pick an empty lane tile.");
      return;
    }

    const selectedConfig = TOWER_CONFIG[selectedTower];
    if (creditsRef.current < selectedConfig.cost) {
      setLastWaveResult(
        `${selectedConfig.label} requires ${selectedConfig.cost} credits.`,
      );
      return;
    }

    const nextGrid = gridRef.current.map((cells) => [...cells]);
    nextGrid[row][col] = { kind: selectedTower };
    gridRef.current = nextGrid;
    setGrid(nextGrid);

    const creditsNext = creditsRef.current - selectedConfig.cost;
    creditsRef.current = creditsNext;
    setCredits(creditsNext);

    setLastWaveResult(
      `${selectedConfig.label} placed on lane ${row + 1}, slot ${col + 1}.`,
    );

    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "tower_place",
      runId,
      valueNum: selectedConfig.cost,
      valueStr: selectedTower,
      metadata: {
        row,
        col,
        wave: waveRef.current,
        credits_left: creditsNext,
      },
    });
  };

  const upgradeGrid = () => {
    if (waveActiveRef.current) {
      setLastWaveResult("Grid upgrades are allowed between waves only.");
      return;
    }

    const cost = 140 + upgradeRef.current * 55;
    if (creditsRef.current < cost || hpRef.current <= 0) {
      return;
    }

    const nextCredits = creditsRef.current - cost;
    const nextTier = upgradeRef.current + 1;

    creditsRef.current = nextCredits;
    setCredits(nextCredits);
    upgradeRef.current = nextTier;
    setUpgradeTier(nextTier);

    setLastWaveResult(`Grid tech upgraded to tier ${nextTier}.`);

    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "tower_upgrade",
      runId,
      valueNum: nextTier,
      metadata: {
        cost,
        wave: waveRef.current,
      },
    });
  };

  const finishWave = useCallback(
    (
      waveNumber: number,
      leakedDamage: number,
      leakedUnits: number,
      defeatedUnits: number,
    ) => {
      if (loopRef.current !== null) {
        window.clearInterval(loopRef.current);
        loopRef.current = null;
      }

      spawnQueueRef.current = [];
      shotCooldownRef.current.clear();
      setPendingSpawns(0);
      setWaveActive(false);
      setEnemies([]);
      enemiesRef.current = [];

      void sendSingleEvent({
        gameId: GAME_ID,
        eventType: "wave_end",
        runId,
        valueNum: waveNumber,
        metadata: {
          leaked_damage: leakedDamage,
          leaked_units: leakedUnits,
          defeated_units: defeatedUnits,
          hp_after: hpRef.current,
          credits_after: creditsRef.current,
        },
      });

      if (hpRef.current <= 0) {
        setLastWaveResult(
          `Base lost on wave ${waveNumber}. Reset to run again.`,
        );
        void sendSingleEvent({
          gameId: GAME_ID,
          eventType: "run_end",
          runId,
          valueNum: waveNumber,
          valueStr: "defeat",
        });
      } else {
        setLastWaveResult(
          `Wave ${waveNumber} clear. ${defeatedUnits} enemies removed, ${leakedUnits} leaks.`,
        );
      }

      void refreshSummary();
    },
    [refreshSummary, runId],
  );

  const startWave = () => {
    if (waveActiveRef.current || hpRef.current <= 0) {
      return;
    }

    const waveNumber = waveRef.current + 1;
    waveRef.current = waveNumber;
    setWave(waveNumber);
    setWaveActive(true);
    setLastWaveResult(`Wave ${waveNumber} deployed. Hold the line.`);

    const spawnQueue = buildSpawnQueue(waveNumber);
    spawnQueueRef.current = spawnQueue;
    setPendingSpawns(spawnQueue.length);
    enemiesRef.current = [];
    setEnemies([]);
    shotCooldownRef.current.clear();

    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "wave_start",
      runId,
      valueNum: waveNumber,
      metadata: {
        spawn_count: spawnQueue.length,
        defense_power: defensePower,
      },
    });

    let tick = 0;
    let leakedDamageTotal = 0;
    let leakedUnitsTotal = 0;
    let defeatedUnitsTotal = 0;

    loopRef.current = window.setInterval(() => {
      tick += 1;
      const now = performance.now();
      const queue = spawnQueueRef.current;
      const activeEnemies = [...enemiesRef.current];
      const gridSnapshot = gridRef.current;
      const damageMultiplier = 1 + (upgradeRef.current - 1) * 0.2;

      while (queue.length > 0 && queue[0].delayTick <= tick) {
        const spawn = queue.shift();
        if (!spawn) {
          break;
        }

        activeEnemies.push({
          ...spawn,
          progress: COLS - 0.08,
          slowUntil: 0,
        });
      }

      for (let row = 0; row < ROWS; row += 1) {
        for (let col = 0; col < COLS; col += 1) {
          const tower = gridSnapshot[row][col];
          if (!tower) {
            continue;
          }

          const key = `${row}-${col}`;
          const config = TOWER_CONFIG[tower.kind];
          const cooldownUntil = shotCooldownRef.current.get(key) ?? 0;
          if (cooldownUntil > now) {
            continue;
          }

          let targetIndex = -1;
          let nearestProgress = Number.POSITIVE_INFINITY;

          for (let index = 0; index < activeEnemies.length; index += 1) {
            const enemy = activeEnemies[index];
            if (enemy.row !== row || enemy.hp <= 0) {
              continue;
            }

            const distance = enemy.progress - col;
            if (distance < 0 || distance > config.range) {
              continue;
            }

            if (enemy.progress < nearestProgress) {
              nearestProgress = enemy.progress;
              targetIndex = index;
            }
          }

          if (targetIndex === -1) {
            continue;
          }

          const baseDamage = config.damage * damageMultiplier;
          if (tower.kind === "rail") {
            const primaryProgress = activeEnemies[targetIndex].progress;
            for (let index = 0; index < activeEnemies.length; index += 1) {
              const enemy = activeEnemies[index];
              if (enemy.row !== row || enemy.hp <= 0) {
                continue;
              }

              if (Math.abs(enemy.progress - primaryProgress) <= 1.3) {
                enemy.hp -= baseDamage * 0.7;
              }
            }
          } else {
            activeEnemies[targetIndex].hp -= baseDamage;
          }

          if (tower.kind === "frost") {
            activeEnemies[targetIndex].slowUntil = now + 1600;
          }

          shotCooldownRef.current.set(key, now + config.cooldownMs);
        }
      }

      let rewardCredits = 0;
      let leakedThisTick = 0;
      let leakedUnitsThisTick = 0;
      let defeatedThisTick = 0;

      const survivors: Enemy[] = [];

      for (const enemy of activeEnemies) {
        if (enemy.hp <= 0) {
          rewardCredits += enemy.bounty;
          defeatedThisTick += 1;
          continue;
        }

        const slowFactor = enemy.slowUntil > now ? 0.53 : 1;
        const nextProgress =
          enemy.progress - enemy.speed * slowFactor * (TICK_MS / 1000);
        if (nextProgress <= -0.25) {
          leakedThisTick += 8 + Math.floor(waveNumber * 1.4);
          leakedUnitsThisTick += 1;
          continue;
        }

        survivors.push({
          ...enemy,
          progress: nextProgress,
        });
      }

      if (rewardCredits > 0) {
        creditsRef.current += rewardCredits;
        setCredits(creditsRef.current);
      }

      if (leakedThisTick > 0) {
        leakedDamageTotal += leakedThisTick;
        leakedUnitsTotal += leakedUnitsThisTick;
        hpRef.current = Math.max(0, hpRef.current - leakedThisTick);
        setBaseHp(hpRef.current);

        void sendSingleEvent({
          gameId: GAME_ID,
          eventType: "enemy_leak",
          runId,
          valueNum: leakedThisTick,
          metadata: {
            wave: waveNumber,
            leaked_units: leakedUnitsThisTick,
          },
        });
      }

      defeatedUnitsTotal += defeatedThisTick;
      enemiesRef.current = survivors;
      setEnemies(survivors);
      setPendingSpawns(queue.length);

      if (hpRef.current <= 0) {
        finishWave(
          waveNumber,
          leakedDamageTotal,
          leakedUnitsTotal,
          defeatedUnitsTotal,
        );
        return;
      }

      if (queue.length === 0 && survivors.length === 0) {
        finishWave(
          waveNumber,
          leakedDamageTotal,
          leakedUnitsTotal,
          defeatedUnitsTotal,
        );
      }
    }, TICK_MS);
  };

  const resetRun = () => {
    if (loopRef.current !== null) {
      window.clearInterval(loopRef.current);
      loopRef.current = null;
    }

    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "run_end",
      runId,
      valueNum: waveRef.current,
      valueStr: hpRef.current <= 0 ? "defeat" : "manual_reset",
    });

    const freshGrid = createGrid();
    setGrid(freshGrid);
    gridRef.current = freshGrid;
    setEnemies([]);
    enemiesRef.current = [];
    spawnQueueRef.current = [];
    setPendingSpawns(0);
    setWaveActive(false);
    setWave(0);
    waveRef.current = 0;
    setBaseHp(100);
    hpRef.current = 100;
    setCredits(260);
    creditsRef.current = 260;
    setUpgradeTier(1);
    upgradeRef.current = 1;
    setSelectedTower("cannon");
    setRunId(createRunId());
    setLastWaveResult("Run reset. Place towers and start again.");
  };

  return (
    <main className="avd-main">
      <div className="game-shell space-y-5">
        <header className="game-card p-5 md:p-6">
          <p className="muted text-xs font-black uppercase tracking-[0.24em]">
            Lane Defense Simulator
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="flex items-center gap-2 text-3xl font-black uppercase tracking-[0.08em] md:text-4xl">
              <Snowflake className="size-8" /> Avalanche Defense
            </h1>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={startWave}
                className="game-button"
                type="button"
                disabled={waveActive || baseHp <= 0}
              >
                <Swords className="mr-1 inline size-4" />{" "}
                {waveActive ? "Wave Running" : "Start Wave"}
              </button>
              <button onClick={resetRun} className="game-button" type="button">
                Reset Run
              </button>
              <button
                onClick={() => setMenuOpen(true)}
                className="game-button"
                type="button"
              >
                <Menu className="mr-1 inline size-4" /> Menu
              </button>
            </div>
          </div>
          <p className="muted mt-2 text-sm font-semibold">
            Choose a tower, place it in a lane, then start the wave.
          </p>
        </header>

        <section className="avd-play-layout">
          <div className="game-card p-5 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-black uppercase tracking-[0.08em]">
              <Shield className="size-5" /> Avalanche Grid
            </h2>

            <div className="stat-grid mt-4">
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Wave</p>
                <p className="text-3xl font-black">{wave}</p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Base HP</p>
                <p className="text-3xl font-black">{baseHp}</p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Credits</p>
                <p className="text-3xl font-black">{credits}</p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Defense</p>
                <p className="text-3xl font-black">{defensePower}</p>
              </div>
            </div>

            <div className="mt-4 avd-toolbar">
              {(Object.keys(TOWER_CONFIG) as TowerKind[]).map((kind) => {
                const config = TOWER_CONFIG[kind];
                const selected = kind === selectedTower;
                const disabled =
                  waveActive || baseHp <= 0 || credits < config.cost;

                return (
                  <button
                    key={kind}
                    type="button"
                    className={`avd-chooser ${selected ? "avd-chooser-selected" : ""}`}
                    onClick={() => setSelectedTower(kind)}
                    disabled={disabled}
                  >
                    <span className="avd-chooser-top">
                      <TowerModel kind={kind} size="small" />
                      <span className="avd-chooser-label">{config.label}</span>
                    </span>
                    <span className="avd-chooser-cost">{config.cost}</span>
                  </button>
                );
              })}

              <button
                type="button"
                className="game-button"
                disabled={
                  waveActive || baseHp <= 0 || credits < 140 + upgradeTier * 55
                }
                onClick={upgradeGrid}
              >
                Upgrade Grid (Tier {upgradeTier})
              </button>
            </div>

            <section
              className="avd-board-wrapper mt-4"
              aria-label="Tower lanes"
            >
              <div className="avd-board">
                <div className="avd-base-zone">
                  <div className="avd-base-core-wrap">
                    <div className="avd-core-ring" />
                    <div className="avd-core-orb" />
                  </div>
                  <p className="avd-base-label">Cryo Core</p>
                  <div className="avd-base-hp">
                    <span style={{ width: `${clamp(baseHp, 0, 100)}%` }} />
                  </div>
                </div>

                <div className="avd-grid">
                  {Array.from({ length: ROWS }).map((_, row) =>
                    Array.from({ length: COLS }).map((__, col) => {
                      const tower = grid[row][col];
                      const selectedConfig = TOWER_CONFIG[selectedTower];
                      const placeDisabled =
                        waveActive ||
                        baseHp <= 0 ||
                        !!tower ||
                        credits < selectedConfig.cost;
                      return (
                        <button
                          // biome-ignore lint/suspicious/noArrayIndexKey: A tower slot has stable board coordinates.
                          key={`${row}-${col}`}
                          type="button"
                          className={`avd-cell ${tower ? "avd-cell-occupied" : "avd-cell-empty"}`}
                          onClick={() => placeTower(row, col)}
                          disabled={placeDisabled}
                          aria-label={`lane ${row + 1}, slot ${col + 1}`}
                        >
                          {tower ? (
                            <span className="avd-cell-model">
                              <TowerModel kind={tower.kind} size="board" />
                            </span>
                          ) : (
                            <span className="avd-cell-dot" />
                          )}
                        </button>
                      );
                    }),
                  )}
                </div>

                <div className="avd-enemy-layer">
                  {enemies.map((enemy) => {
                    const lanePercent =
                      (enemy.progress / COLS) * (100 - BASE_ZONE_PCT);
                    const x = clamp(BASE_ZONE_PCT + lanePercent, -2, 101);
                    const y = ((enemy.row + 0.5) / ROWS) * 100;
                    const hpPct = clamp((enemy.hp / enemy.maxHp) * 100, 0, 100);

                    return (
                      <div
                        key={enemy.id}
                        className="avd-enemy"
                        style={{
                          left: `${x}%`,
                          top: `${y}%`,
                        }}
                      >
                        <div className="avd-enemy-core" />
                        <div className="avd-enemy-hp">
                          <span style={{ width: `${hpPct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <p className="muted mt-3 text-xs uppercase tracking-[0.08em]">
              towers: cannon {towerCounts.cannon} | frost {towerCounts.frost} |
              rail {towerCounts.rail} | pending spawn {pendingSpawns}
            </p>
          </div>

          <aside className="game-card p-5 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-black uppercase tracking-[0.08em]">
              <Target className="size-5" /> Command Notes
            </h2>

            <div className="mt-4 space-y-3">
              <div className="stat-tile">
                <p className="text-sm font-black uppercase tracking-[0.08em]">
                  Selected Tower
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <TowerModel kind={selectedTower} size="hero" />
                  <p className="muted text-sm">
                    {TOWER_CONFIG[selectedTower].label} (
                    {TOWER_CONFIG[selectedTower].cost} credits)
                  </p>
                </div>
              </div>

              <div className="stat-tile">
                <p className="text-sm font-black uppercase tracking-[0.08em]">
                  Protect Objective
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <div className="avd-core-card">
                    <div className="avd-core-ring" />
                    <div className="avd-core-orb" />
                  </div>
                  <p className="muted text-sm">
                    Defend the{" "}
                    <span className="font-black text-[var(--foreground)]">
                      Cryo Core
                    </span>
                    . If enemies leak through the left edge, core HP drops.
                  </p>
                </div>
              </div>

              <div className="stat-tile">
                <p className="text-sm font-black uppercase tracking-[0.08em]">
                  Flow
                </p>
                <p className="muted mt-1 text-sm">
                  1. Pick tower
                  <br />
                  2. Click lane cell
                  <br />
                  3. Start wave
                </p>
              </div>

              <div className="stat-tile">
                <p className="text-sm font-black uppercase tracking-[0.08em]">
                  Last Wave Report
                </p>
                <p className="mt-1 text-sm font-semibold">{lastWaveResult}</p>
              </div>

              {baseHp <= 0 ? (
                <p className="rounded-xl border-2 border-[var(--destructive)] bg-[color:color-mix(in_oklab,var(--destructive)_16%,transparent)] p-3 text-sm font-black uppercase tracking-[0.08em]">
                  <TriangleAlert className="mr-1 inline size-4" /> Base lost at
                  wave {wave}
                </p>
              ) : null}
            </div>
          </aside>
        </section>
      </div>

      {menuOpen ? (
        <div className="avd-overlay">
          <button
            type="button"
            className="absolute inset-0"
            aria-label="Dismiss run statistics"
            onClick={() => setMenuOpen(false)}
            tabIndex={-1}
          />
          <aside className="avd-menu relative" aria-label="Run statistics">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black uppercase tracking-[0.08em]">
                Telemetry Menu
              </h3>
              <button
                className="game-button"
                type="button"
                onClick={() => setMenuOpen(false)}
              >
                <X className="mr-1 inline size-4" /> Close
              </button>
            </div>

            <p className="muted mt-2 text-xs uppercase tracking-[0.08em]">
              Activity for this run is counted in this browser tab.
            </p>

            <div className="stat-grid mt-4">
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Runs</p>
                <p className="text-2xl font-black">{eventCount("run_start")}</p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">
                  Wave Starts
                </p>
                <p className="text-2xl font-black">
                  {eventCount("wave_start")}
                </p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">
                  Tower Places
                </p>
                <p className="text-2xl font-black">
                  {eventCount("tower_place")}
                </p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Leaks</p>
                <p className="text-2xl font-black">
                  {eventCount("enemy_leak")}
                </p>
              </div>
            </div>

            <div className="stat-tile mt-4">
              <p className="text-sm font-black uppercase tracking-[0.08em]">
                Latest Event
              </p>
              <p className="muted mt-1 text-sm">
                {summary?.latestEventTs ?? "No events yet"}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                className="game-button"
                type="button"
                onClick={refreshSummary}
              >
                <RefreshCw className="mr-1 inline size-4" /> Refresh Telemetry
              </button>
            </div>
          </aside>
        </div>
      ) : null}
    </main>
  );
}
