"use client";

import {
  Pause,
  Play,
  RefreshCw,
  Settings2,
  Snowflake,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type AnalyticsSummary,
  getLocalSummary,
  sendSingleEvent,
} from "../local-events";
import { ConfettiBurst } from "./confetti-burst";
import {
  type ArrowDirection,
  IceCoreScene,
  type PuzzleAttempt,
  type PuzzleSnapshot,
} from "./ice-core-scene";

const GAME_ID = "tap-to-thaw";
const ROTATE_EVENT_INTERVAL_MS = 780;

function createRunId(): string {
  return `run-${crypto.randomUUID()}`;
}

function eventCount(summary: AnalyticsSummary | null, type: string): number {
  if (!summary) {
    return 0;
  }

  return summary.totalsByType[type] ?? 0;
}

function directionLabel(direction: ArrowDirection): string {
  if (direction === "xp") {
    return "+X";
  }
  if (direction === "xn") {
    return "-X";
  }
  if (direction === "yp") {
    return "+Y";
  }
  if (direction === "yn") {
    return "-Y";
  }
  if (direction === "zp") {
    return "+Z";
  }
  return "-Z";
}

export default function Page() {
  const [runId, setRunId] = useState<string>(() => createRunId());
  const [puzzleSeed, setPuzzleSeed] = useState(() => Date.now());
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [successfulRemovals, setSuccessfulRemovals] = useState(0);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [rotationEvents, setRotationEvents] = useState(0);
  const [totalBlocks, setTotalBlocks] = useState(0);
  const [remainingBlocks, setRemainingBlocks] = useState(0);
  const [runComplete, setRunComplete] = useState(false);
  const [lastAction, setLastAction] = useState(
    "Rotate and tap any arrow block.",
  );
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [showControlPanel, setShowControlPanel] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [confettiTrigger, setConfettiTrigger] = useState(0);

  const runIdRef = useRef(runId);
  const startedAtRef = useRef<number>(Date.now());
  const lastRotateSentAtRef = useRef(0);
  const runCompleteRef = useRef(false);
  const interactionLockedRef = useRef(false);
  const comboRef = useRef(0);
  const metricsRef = useRef({
    score: 0,
    attempts: 0,
    successfulRemovals: 0,
    failedAttempts: 0,
    maxCombo: 0,
    rotationEvents: 0,
    totalBlocks: 0,
    remainingBlocks: 0,
  });

  useEffect(() => {
    runIdRef.current = runId;
  }, [runId]);

  useEffect(() => {
    runCompleteRef.current = runComplete;
  }, [runComplete]);

  const interactionLocked = isPaused || showControlPanel || runComplete;

  useEffect(() => {
    interactionLockedRef.current = interactionLocked;
  }, [interactionLocked]);

  useEffect(() => {
    comboRef.current = combo;
  }, [combo]);

  useEffect(() => {
    metricsRef.current = {
      score,
      attempts,
      successfulRemovals,
      failedAttempts,
      maxCombo,
      rotationEvents,
      totalBlocks,
      remainingBlocks,
    };
  }, [
    attempts,
    failedAttempts,
    maxCombo,
    remainingBlocks,
    rotationEvents,
    score,
    successfulRemovals,
    totalBlocks,
  ]);

  const refreshSummary = useCallback(() => {
    setSummary(getLocalSummary(GAME_ID));
  }, []);

  useEffect(() => {
    startedAtRef.current = Date.now();
    const activeRunId = runIdRef.current;

    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "session_start",
      runId: activeRunId,
      metadata: {
        mode: "tap_to_thaw_v4_arrow_block",
      },
    });

    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "run_start",
      runId: activeRunId,
      metadata: {
        mode: "tap_to_thaw_v4_arrow_block",
      },
    });

    void refreshSummary();

    const interval = window.setInterval(() => {
      void refreshSummary();
    }, 2600);

    return () => {
      window.clearInterval(interval);
      const sessionSeconds = Math.round(
        (Date.now() - startedAtRef.current) / 1000,
      );
      const snapshot = metricsRef.current;

      void sendSingleEvent({
        gameId: GAME_ID,
        eventType: "session_end",
        runId: runIdRef.current,
        valueNum: snapshot.score,
        metadata: {
          attempts: snapshot.attempts,
          successful_removals: snapshot.successfulRemovals,
          failed_attempts: snapshot.failedAttempts,
          max_combo: snapshot.maxCombo,
          rotation_events: snapshot.rotationEvents,
          total_blocks: snapshot.totalBlocks,
          remaining_blocks: snapshot.remainingBlocks,
          session_seconds: sessionSeconds,
        },
      });
    };
  }, [refreshSummary]);

  const emitEvent = useCallback(
    (input: Parameters<typeof sendSingleEvent>[0]) => sendSingleEvent(input),
    [],
  );

  const onAttempt = useCallback(
    (attempt: PuzzleAttempt) => {
      if (runCompleteRef.current || interactionLockedRef.current) {
        return;
      }

      setAttempts((current) => current + 1);

      if (attempt.success) {
        const nextCombo = comboRef.current + 1;
        const gained = 18 + Math.min(nextCombo, 9) * 4;

        comboRef.current = nextCombo;
        setCombo(nextCombo);
        setMaxCombo((current) => Math.max(current, nextCombo));
        setSuccessfulRemovals((current) => current + 1);
        setScore((current) => current + gained);
        setLastAction(
          `Ejected ${attempt.blockId} toward ${directionLabel(attempt.direction)} (+${gained}).`,
        );

        void emitEvent({
          gameId: GAME_ID,
          eventType: "block_remove",
          runId,
          valueNum: gained,
          valueStr: attempt.direction,
          metadata: {
            block_id: attempt.blockId,
            combo: nextCombo,
            solved_blocks: attempt.solvedBlocks,
            remaining_blocks: attempt.remainingBlocks,
          },
        });
        return;
      }

      const penalty = 6;
      comboRef.current = 0;
      setCombo(0);
      setFailedAttempts((current) => current + 1);
      setScore((current) => Math.max(0, current - penalty));
      setLastAction(
        `Blocked path on ${attempt.blockId} (${directionLabel(attempt.direction)}).`,
      );

      void emitEvent({
        gameId: GAME_ID,
        eventType: "block_blocked",
        runId,
        valueNum: penalty,
        valueStr: attempt.reason ?? "blocked",
        metadata: {
          block_id: attempt.blockId,
          direction: attempt.direction,
          solved_blocks: attempt.solvedBlocks,
          remaining_blocks: attempt.remainingBlocks,
        },
      });
    },
    [emitEvent, runId],
  );

  const onSnapshot = useCallback((snapshot: PuzzleSnapshot) => {
    setTotalBlocks(snapshot.totalBlocks);
    setRemainingBlocks(snapshot.remainingBlocks);
  }, []);

  const onRotate = useCallback(
    (rotation: { yaw: number; pitch: number }) => {
      const now = Date.now();
      if (now - lastRotateSentAtRef.current < ROTATE_EVENT_INTERVAL_MS) {
        return;
      }

      lastRotateSentAtRef.current = now;
      setRotationEvents((current) => current + 1);

      void emitEvent({
        gameId: GAME_ID,
        eventType: "structure_rotate",
        runId,
        metadata: {
          yaw: rotation.yaw,
          pitch: rotation.pitch,
        },
      });
    },
    [emitEvent, runId],
  );

  const onPuzzleComplete = useCallback(
    (snapshot: PuzzleSnapshot) => {
      if (runCompleteRef.current) {
        return;
      }

      runCompleteRef.current = true;
      setRunComplete(true);

      const snapshotMetrics = metricsRef.current;
      const bonus = Math.max(
        60,
        240 -
          snapshotMetrics.failedAttempts * 10 +
          snapshotMetrics.maxCombo * 6,
      );

      setScore((current) => current + bonus);
      setConfettiTrigger((current) => current + 1);
      setLastAction(`Structure cleared. Completion bonus +${bonus}.`);

      void emitEvent({
        gameId: GAME_ID,
        eventType: "puzzle_complete",
        runId,
        valueNum: bonus,
        metadata: {
          attempts: snapshotMetrics.attempts,
          successful_removals: snapshotMetrics.successfulRemovals,
          failed_attempts: snapshotMetrics.failedAttempts,
          max_combo: snapshotMetrics.maxCombo,
          rotation_events: snapshotMetrics.rotationEvents,
          total_blocks: snapshot.totalBlocks,
        },
      });

      void refreshSummary();
    },
    [emitEvent, refreshSummary, runId],
  );

  const onResetRun = useCallback(async () => {
    const nextRunId = createRunId();
    const snapshot = metricsRef.current;

    await emitEvent({
      gameId: GAME_ID,
      eventType: "run_end",
      runId,
      valueNum: snapshot.score,
      metadata: {
        attempts: snapshot.attempts,
        successful_removals: snapshot.successfulRemovals,
        failed_attempts: snapshot.failedAttempts,
        max_combo: snapshot.maxCombo,
        rotation_events: snapshot.rotationEvents,
        total_blocks: snapshot.totalBlocks,
      },
    });

    runCompleteRef.current = false;
    comboRef.current = 0;
    startedAtRef.current = Date.now();
    lastRotateSentAtRef.current = 0;
    setRunId(nextRunId);
    setPuzzleSeed(Date.now());
    setScore(0);
    setAttempts(0);
    setSuccessfulRemovals(0);
    setFailedAttempts(0);
    setCombo(0);
    setMaxCombo(0);
    setRotationEvents(0);
    setRunComplete(false);
    setIsPaused(false);
    setShowControlPanel(false);
    setLastAction("New puzzle generated. Rotate to inspect hidden exits.");

    await emitEvent({
      gameId: GAME_ID,
      eventType: "run_start",
      runId: nextRunId,
      metadata: {
        mode: "tap_to_thaw_v4_arrow_block",
      },
    });

    await refreshSummary();
  }, [emitEvent, refreshSummary, runId]);

  const openControlPanel = useCallback(
    (source: "pause" | "options") => {
      setIsPaused(true);
      setShowControlPanel(true);
      setLastAction(source === "pause" ? "Run paused." : "Options opened.");

      void emitEvent({
        gameId: GAME_ID,
        eventType: "menu_open",
        runId,
        valueStr: source,
        metadata: {
          score,
          attempts,
          remaining_blocks: remainingBlocks,
        },
      });
    },
    [attempts, emitEvent, remainingBlocks, runId, score],
  );

  const closeControlPanel = useCallback(
    (resume: boolean) => {
      setShowControlPanel(false);
      setIsPaused(!resume);
      setLastAction(resume ? "Run resumed." : "Run remains paused.");

      void emitEvent({
        gameId: GAME_ID,
        eventType: "menu_close",
        runId,
        valueStr: resume ? "resume" : "paused",
        metadata: {
          score,
          attempts,
          remaining_blocks: remainingBlocks,
        },
      });
    },
    [attempts, emitEvent, remainingBlocks, runId, score],
  );

  const onToggleSound = useCallback(() => {
    setSoundEnabled((current) => {
      const next = !current;
      void emitEvent({
        gameId: GAME_ID,
        eventType: "setting_change",
        runId,
        valueStr: "sound",
        metadata: {
          enabled: next,
        },
      });
      return next;
    });
  }, [emitEvent, runId]);

  const onToggleMusic = useCallback(() => {
    setMusicEnabled((current) => {
      const next = !current;
      void emitEvent({
        gameId: GAME_ID,
        eventType: "setting_change",
        runId,
        valueStr: "music",
        metadata: {
          enabled: next,
        },
      });
      return next;
    });
  }, [emitEvent, runId]);

  const solvedBlocks = Math.max(0, totalBlocks - remainingBlocks);
  const progressPercent = useMemo(() => {
    if (totalBlocks <= 0) {
      return 0;
    }
    return Math.round((solvedBlocks / totalBlocks) * 100);
  }, [solvedBlocks, totalBlocks]);

  const efficiency = useMemo(() => {
    if (attempts <= 0) {
      return 0;
    }
    return Math.round((successfulRemovals / attempts) * 100);
  }, [attempts, successfulRemovals]);

  return (
    <main className="industrial-shell">
      <div className="grid-noise h-dvh p-2 md:p-3">
        <div className="tap-console game-card chrome-card flex h-full min-h-0 flex-col overflow-hidden rounded-2xl">
          <header className="border-b border-white/10 px-3 py-3 md:px-4 md:py-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="label-row hidden sm:inline-flex">
                  <span className="dot-led" />
                  CRYO INTERFACE | ARROW-BLOCK PROTOCOL
                </p>
                <h1 className="mono-title mt-2 flex items-center gap-2 text-2xl md:text-4xl">
                  <Snowflake className="size-6 md:size-8" />
                  TAP-TO-THAW
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={refreshSummary}
                  className="game-button button-ghost tap-secondary"
                  type="button"
                >
                  <RefreshCw className="mr-1 inline size-4" /> Refresh
                </button>
                <button
                  onClick={() => openControlPanel("pause")}
                  className="game-button button-ghost tap-secondary"
                  type="button"
                >
                  <Pause className="mr-1 inline size-4" />
                  Pause
                </button>
                <button
                  onClick={() => openControlPanel("options")}
                  className="game-button button-accent"
                  type="button"
                >
                  <Settings2 className="mr-1 inline size-4" /> Options
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 md:grid-cols-6">
              <div className="stat-tile stat-tile-strong">
                <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                  Score
                </p>
                <p className="text-xl font-semibold tabular-nums">{score}</p>
              </div>
              <div className="stat-tile">
                <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                  Remaining
                </p>
                <p className="text-xl font-semibold tabular-nums">
                  {remainingBlocks}
                </p>
              </div>
              <div className="stat-tile">
                <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                  Solved
                </p>
                <p className="text-xl font-semibold tabular-nums">
                  {solvedBlocks}
                </p>
              </div>
              <div className="stat-tile tap-secondary">
                <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                  Attempts
                </p>
                <p className="text-xl font-semibold tabular-nums">{attempts}</p>
              </div>
              <div className="stat-tile tap-secondary">
                <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                  Combo
                </p>
                <p className="text-xl font-semibold tabular-nums">x{combo}</p>
              </div>
              <div className="stat-tile tap-secondary">
                <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                  Efficiency
                </p>
                <p className="text-xl font-semibold tabular-nums">
                  {efficiency}%
                </p>
              </div>
            </div>
          </header>

          <div className="tap-stage relative min-h-0 flex-1">
            <IceCoreScene
              key={puzzleSeed}
              className="scene-shell--fullscreen"
              interactionLocked={interactionLocked}
              puzzleSeed={puzzleSeed}
              onAttempt={onAttempt}
              onSnapshot={onSnapshot}
              onRotate={onRotate}
              onPuzzleComplete={onPuzzleComplete}
            />
            <ConfettiBurst
              trigger={confettiTrigger}
              className="pointer-events-none absolute inset-0 z-30"
            />

            {(isPaused || runComplete) && !showControlPanel ? (
              <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-black/35">
                {runComplete ? (
                  <div className="game-card chrome-card mx-3 w-full max-w-md rounded-2xl px-5 py-5 text-center">
                    <p className="label-row justify-center">
                      <span className="dot-led" />
                      MISSION RESULT
                    </p>
                    <h3 className="mono-title mt-2 text-3xl md:text-4xl">
                      YOU WIN
                    </h3>
                    <p className="mt-3 text-sm text-zinc-100 md:text-base">
                      Congratulations. You cleared the core and scored{" "}
                      <span className="tabular-nums font-semibold">
                        {score}
                      </span>{" "}
                      points.
                    </p>
                    <p className="muted mt-2 text-[11px] uppercase tracking-[0.15em]">
                      max combo x{maxCombo} | attempts {attempts}
                    </p>
                  </div>
                ) : (
                  <div className="status-chip px-5 py-2 text-sm">PAUSED</div>
                )}
              </div>
            ) : null}

            {showControlPanel ? (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/65 p-3 md:p-6">
                <div className="game-card w-full max-w-3xl p-4 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="mono-subtitle">PAUSE / OPTIONS</h2>
                    <span className="status-chip">run paused</span>
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-3">
                    <button
                      onClick={onToggleSound}
                      className="game-button button-ghost"
                      type="button"
                    >
                      {soundEnabled ? (
                        <Volume2 className="mr-1 inline size-4" />
                      ) : (
                        <VolumeX className="mr-1 inline size-4" />
                      )}
                      Sound {soundEnabled ? "On" : "Off"}
                    </button>
                    <button
                      onClick={onToggleMusic}
                      className="game-button button-ghost"
                      type="button"
                    >
                      {musicEnabled ? (
                        <Volume2 className="mr-1 inline size-4" />
                      ) : (
                        <VolumeX className="mr-1 inline size-4" />
                      )}
                      Music {musicEnabled ? "On" : "Off"}
                    </button>
                  </div>

                  <div className="stat-grid mt-4">
                    <div className="stat-tile">
                      <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                        Score
                      </p>
                      <p className="text-2xl font-semibold tabular-nums">
                        {score}
                      </p>
                    </div>
                    <div className="stat-tile">
                      <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                        Attempts
                      </p>
                      <p className="text-2xl font-semibold tabular-nums">
                        {attempts}
                      </p>
                    </div>
                    <div className="stat-tile">
                      <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                        Removed
                      </p>
                      <p className="text-2xl font-semibold tabular-nums">
                        {successfulRemovals}
                      </p>
                    </div>
                    <div className="stat-tile">
                      <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                        Blocked
                      </p>
                      <p className="text-2xl font-semibold tabular-nums">
                        {failedAttempts}
                      </p>
                    </div>
                    <div className="stat-tile">
                      <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                        Combo
                      </p>
                      <p className="text-2xl font-semibold tabular-nums">
                        x{maxCombo}
                      </p>
                    </div>
                    <div className="stat-tile">
                      <p className="muted text-[11px] font-semibold uppercase tracking-[0.15em]">
                        Rotations
                      </p>
                      <p className="text-2xl font-semibold tabular-nums">
                        {rotationEvents}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => closeControlPanel(true)}
                      className="game-button button-accent"
                      type="button"
                    >
                      <Play className="mr-1 inline size-4" /> Resume Game
                    </button>
                    <button
                      onClick={() => closeControlPanel(false)}
                      className="game-button button-ghost"
                      type="button"
                    >
                      Keep Paused
                    </button>
                    <button
                      onClick={onResetRun}
                      className="game-button button-ghost"
                      type="button"
                    >
                      New Puzzle
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <footer className="border-t border-white/10 px-3 py-3 md:px-4 md:py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="muted text-xs uppercase tracking-[0.16em]">
                {lastAction}
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="status-chip">Local session</span>
                <span className="status-chip">progress {progressPercent}%</span>
              </div>
            </div>

            <div className="tap-secondary mt-3 grid gap-3 sm:grid-cols-2">
              <div className="meter-panel">
                <p className="meter-label">Run Progress</p>
                <div className="meter-track">
                  <div
                    className="meter-fill"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
              <div className="meter-panel">
                <p className="meter-label">Session event counts</p>
                <p className="meter-value text-sm md:text-base">
                  remove {eventCount(summary, "block_remove")} | blocked{" "}
                  {eventCount(summary, "block_blocked")} | rotate{" "}
                  {eventCount(summary, "structure_rotate")}
                </p>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </main>
  );
}
