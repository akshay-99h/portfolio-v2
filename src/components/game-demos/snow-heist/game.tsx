"use client";

import {
  Activity,
  ArrowRight,
  CircleDot,
  Clock3,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { sendSingleEvent } from "../local-events";

const GAME_ID = "snow-heist";
const GAME_TITLE = "Snow Heist";

type SceneId =
  | "briefing"
  | "tunnel_access"
  | "public_lobby"
  | "roofline"
  | "laser_corridor"
  | "security_checkpoint"
  | "cooling_ring"
  | "vault_antechamber"
  | "crypto_lock"
  | "artifact_vault"
  | "extraction"
  | "dead_end"
  | "escape_success";

type ChoiceTone = "quiet" | "social" | "tech" | "aggressive";

type MissionChoice = {
  id: string;
  label: string;
  narrative: string;
  tone: ChoiceTone;
  next: SceneId;
  risk: number;
  stealth: number;
  speed: number;
};

type MissionScene = {
  id: SceneId;
  title: string;
  prompt: string;
  stage: number;
  backdrop: "entry" | "corridor" | "security" | "vault" | "escape";
  threat: number;
  options: MissionChoice[];
};

type MissionState = "idle" | "running" | "success" | "failed";

type RuntimeStats = {
  score: number;
  risk: number;
  stealth: number;
  tempo: number;
  choices: number;
};

type LifetimeStats = {
  runs: number;
  successes: number;
  failures: number;
  deadEnds: number;
  totalChoices: number;
  cumulativeRisk: number;
};

type ChoiceRecord = {
  scene: string;
  label: string;
  tone: ChoiceTone;
  risk: number;
  stealth: number;
  speed: number;
  ts: number;
};

const SCENES: Record<SceneId, MissionScene> = {
  briefing: {
    id: "briefing",
    title: "Mission Briefing",
    prompt:
      "The data crystal sits inside Vault Sigma. Pick your insertion route.",
    stage: 0,
    backdrop: "entry",
    threat: 1,
    options: [
      {
        id: "srv_tunnel",
        label: "Slip through the service tunnel",
        narrative: "Low profile entry with unstable lighting.",
        tone: "quiet",
        next: "tunnel_access",
        risk: 6,
        stealth: 15,
        speed: -4,
      },
      {
        id: "public_mix",
        label: "Blend into lobby traffic",
        narrative: "Social spoof through visitor terminals.",
        tone: "social",
        next: "public_lobby",
        risk: 10,
        stealth: 7,
        speed: 5,
      },
      {
        id: "roof_drop",
        label: "Rooftop drop with grapple",
        narrative: "Fast route, high exposure.",
        tone: "aggressive",
        next: "roofline",
        risk: 14,
        stealth: -4,
        speed: 14,
      },
    ],
  },
  tunnel_access: {
    id: "tunnel_access",
    title: "Tunnel Access",
    prompt:
      "You reach maintenance pipes. Pressure alarms pulse through the corridor.",
    stage: 1,
    backdrop: "corridor",
    threat: 2,
    options: [
      {
        id: "jam_sensor",
        label: "Jam the pressure sensor",
        narrative: "Buy safe seconds before patrol sync.",
        tone: "tech",
        next: "laser_corridor",
        risk: 7,
        stealth: 11,
        speed: 2,
      },
      {
        id: "crawl_pipe",
        label: "Crawl deeper through coolant pipes",
        narrative: "Stealthy but slow path to the cooling ring.",
        tone: "quiet",
        next: "cooling_ring",
        risk: 5,
        stealth: 16,
        speed: -6,
      },
      {
        id: "force_grate",
        label: "Force open side grate",
        narrative: "Noisy breach near checkpoint.",
        tone: "aggressive",
        next: "security_checkpoint",
        risk: 16,
        stealth: -6,
        speed: 8,
      },
    ],
  },
  public_lobby: {
    id: "public_lobby",
    title: "Public Lobby",
    prompt:
      "Facial scanners rotate every 7 seconds. Crowd density is dropping.",
    stage: 1,
    backdrop: "entry",
    threat: 3,
    options: [
      {
        id: "spoof_badge",
        label: "Spoof a contractor badge",
        narrative: "Social engineering through kiosk staff.",
        tone: "social",
        next: "security_checkpoint",
        risk: 9,
        stealth: 8,
        speed: 4,
      },
      {
        id: "fire_alarm",
        label: "Trigger localized alarm diversion",
        narrative: "Creates chaos and route openings.",
        tone: "aggressive",
        next: "laser_corridor",
        risk: 18,
        stealth: -8,
        speed: 11,
      },
      {
        id: "service_lift",
        label: "Hijack service lift controls",
        narrative: "Direct drop near the vault ring.",
        tone: "tech",
        next: "vault_antechamber",
        risk: 12,
        stealth: 4,
        speed: 8,
      },
    ],
  },
  roofline: {
    id: "roofline",
    title: "Roofline Traverse",
    prompt: "Drone spotlights sweep the roof. Crosswind keeps shifting.",
    stage: 1,
    backdrop: "security",
    threat: 4,
    options: [
      {
        id: "disable_drone",
        label: "EMP the nearest drone",
        narrative: "One blind spot opens instantly.",
        tone: "tech",
        next: "laser_corridor",
        risk: 11,
        stealth: 6,
        speed: 7,
      },
      {
        id: "shimmy_ledge",
        label: "Shimmy along the maintenance ledge",
        narrative: "Safe if balanced, costly if seen.",
        tone: "quiet",
        next: "vault_antechamber",
        risk: 8,
        stealth: 13,
        speed: -3,
      },
      {
        id: "kick_hatch",
        label: "Kick through hatch and drop",
        narrative: "Fast crash entry into checkpoint lane.",
        tone: "aggressive",
        next: "security_checkpoint",
        risk: 19,
        stealth: -10,
        speed: 12,
      },
    ],
  },
  laser_corridor: {
    id: "laser_corridor",
    title: "Laser Corridor",
    prompt: "Security beams form a moving grid. Timing windows are razor-thin.",
    stage: 2,
    backdrop: "corridor",
    threat: 5,
    options: [
      {
        id: "mirror_bounce",
        label: "Reflect beams with mirrored panel",
        narrative: "Technical redirect buys a clean lane.",
        tone: "tech",
        next: "vault_antechamber",
        risk: 9,
        stealth: 12,
        speed: 3,
      },
      {
        id: "timed_dash",
        label: "Dash on guard heartbeat cadence",
        narrative: "Speed-first crossing with high variance.",
        tone: "aggressive",
        next: "security_checkpoint",
        risk: 17,
        stealth: -2,
        speed: 14,
      },
      {
        id: "crawl_under",
        label: "Drop low and crawl under sweep",
        narrative: "Slow but steady pass.",
        tone: "quiet",
        next: "cooling_ring",
        risk: 6,
        stealth: 14,
        speed: -5,
      },
    ],
  },
  security_checkpoint: {
    id: "security_checkpoint",
    title: "Security Checkpoint",
    prompt: "Two guards and one analyst monitor thermal signatures.",
    stage: 2,
    backdrop: "security",
    threat: 6,
    options: [
      {
        id: "voice_clone",
        label: "Use voice clone over guard comms",
        narrative: "Re-route patrol for a short window.",
        tone: "social",
        next: "vault_antechamber",
        risk: 10,
        stealth: 10,
        speed: 4,
      },
      {
        id: "jam_cameras",
        label: "Jam cameras and sprint blind",
        narrative: "Fast route, alarms likely.",
        tone: "aggressive",
        next: "crypto_lock",
        risk: 20,
        stealth: -6,
        speed: 15,
      },
      {
        id: "server_spoof",
        label: "Spoof thermal records in server pod",
        narrative: "Long setup, huge stealth gain.",
        tone: "tech",
        next: "cooling_ring",
        risk: 7,
        stealth: 15,
        speed: -4,
      },
    ],
  },
  cooling_ring: {
    id: "cooling_ring",
    title: "Cooling Ring",
    prompt:
      "Cryo vents burst in intervals. Wrong timing leads to a hard lockout.",
    stage: 3,
    backdrop: "corridor",
    threat: 6,
    options: [
      {
        id: "sync_vents",
        label: "Sync movement to vent bursts",
        narrative: "Use noise cover and advance cleanly.",
        tone: "quiet",
        next: "crypto_lock",
        risk: 8,
        stealth: 13,
        speed: 2,
      },
      {
        id: "manual_override",
        label: "Manual override cooling valves",
        narrative: "Opens a direct path to the vault.",
        tone: "tech",
        next: "artifact_vault",
        risk: 14,
        stealth: 4,
        speed: 10,
      },
      {
        id: "blast_through",
        label: "Blast frozen panel and rush",
        narrative: "High speed, high detection chance.",
        tone: "aggressive",
        next: "dead_end",
        risk: 24,
        stealth: -12,
        speed: 16,
      },
    ],
  },
  vault_antechamber: {
    id: "vault_antechamber",
    title: "Vault Antechamber",
    prompt:
      "Three locks guard the vault. The room listens for heartbeat spikes.",
    stage: 3,
    backdrop: "vault",
    threat: 7,
    options: [
      {
        id: "biometric_loop",
        label: "Loop biometric stream",
        narrative: "Stays quiet if checksum passes.",
        tone: "tech",
        next: "crypto_lock",
        risk: 10,
        stealth: 12,
        speed: 3,
      },
      {
        id: "sleeper_agent",
        label: "Call in sleeper staff diversion",
        narrative: "Social diversion opens side lane.",
        tone: "social",
        next: "artifact_vault",
        risk: 13,
        stealth: 8,
        speed: 7,
      },
      {
        id: "shock_entry",
        label: "Shock baton breach",
        narrative: "Forces entry but spikes heat map.",
        tone: "aggressive",
        next: "dead_end",
        risk: 25,
        stealth: -14,
        speed: 11,
      },
    ],
  },
  crypto_lock: {
    id: "crypto_lock",
    title: "Crypto Lock",
    prompt:
      "The lock rotates keys every five seconds. You need one clean decryption cycle.",
    stage: 4,
    backdrop: "vault",
    threat: 8,
    options: [
      {
        id: "quantum_bruteforce",
        label: "Run quantum brute force burst",
        narrative: "Fast clear, detectable heat signature.",
        tone: "tech",
        next: "artifact_vault",
        risk: 15,
        stealth: -1,
        speed: 14,
      },
      {
        id: "human_override",
        label: "Impersonate security supervisor",
        narrative: "Risky social play with good payoff.",
        tone: "social",
        next: "artifact_vault",
        risk: 12,
        stealth: 9,
        speed: 6,
      },
      {
        id: "tamper_bypass",
        label: "Tamper with lock physically",
        narrative: "Can brick the route instantly.",
        tone: "aggressive",
        next: "dead_end",
        risk: 27,
        stealth: -12,
        speed: 5,
      },
    ],
  },
  artifact_vault: {
    id: "artifact_vault",
    title: "Artifact Vault",
    prompt: "The crystal is in view. Grab, decoy, or clone before extraction.",
    stage: 5,
    backdrop: "vault",
    threat: 8,
    options: [
      {
        id: "clean_grab",
        label: "Take crystal and deploy decoy",
        narrative: "Best stealth for a clean exit.",
        tone: "quiet",
        next: "extraction",
        risk: 9,
        stealth: 14,
        speed: 4,
      },
      {
        id: "clone_then_take",
        label: "Clone data imprint before lifting",
        narrative: "Slower, richer intel outcome.",
        tone: "tech",
        next: "extraction",
        risk: 12,
        stealth: 9,
        speed: -1,
      },
      {
        id: "smash_and_run",
        label: "Smash casing and run hot",
        narrative: "Maximum speed with max heat.",
        tone: "aggressive",
        next: "dead_end",
        risk: 30,
        stealth: -15,
        speed: 16,
      },
    ],
  },
  extraction: {
    id: "extraction",
    title: "Extraction Route",
    prompt: "Final corridor to rendezvous. Patrol net is tightening.",
    stage: 6,
    backdrop: "escape",
    threat: 9,
    options: [
      {
        id: "silent_exit",
        label: "Use silent rail cart exit",
        narrative: "Low profile finish with stable timing.",
        tone: "quiet",
        next: "escape_success",
        risk: 7,
        stealth: 13,
        speed: 6,
      },
      {
        id: "crowd_handoff",
        label: "Pass crystal through courier crowd",
        narrative: "Social uncertainty, medium risk.",
        tone: "social",
        next: "escape_success",
        risk: 11,
        stealth: 8,
        speed: 8,
      },
      {
        id: "bike_sprint",
        label: "Bike sprint through blast gate",
        narrative: "High velocity all-or-nothing escape.",
        tone: "aggressive",
        next: "dead_end",
        risk: 26,
        stealth: -10,
        speed: 18,
      },
    ],
  },
  dead_end: {
    id: "dead_end",
    title: "Containment Lock",
    prompt:
      "Security shutters slam shut. This path is burned. Debrief and reroute.",
    stage: 6,
    backdrop: "security",
    threat: 10,
    options: [],
  },
  escape_success: {
    id: "escape_success",
    title: "Extraction Complete",
    prompt:
      "Crystal secured and exfil confirmed. Telemetry packet streamed to Snowflake.",
    stage: 6,
    backdrop: "escape",
    threat: 2,
    options: [],
  },
};

function createRunId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `run-${crypto.randomUUID()}`;
  }

  return `run-${Date.now()}`;
}

const BASE_RUNTIME: RuntimeStats = {
  score: 0,
  risk: 10,
  stealth: 60,
  tempo: 50,
  choices: 0,
};

function clamp(num: number, min: number, max: number) {
  return Math.min(max, Math.max(min, num));
}

function toneColor(tone: ChoiceTone) {
  if (tone === "quiet") return "#4ade80";
  if (tone === "social") return "#f59e0b";
  if (tone === "tech") return "#60a5fa";
  return "#f97316";
}

function MissionCanvas({
  scene,
  state,
  timeLeft,
  runtime,
  pulse,
  trail,
}: {
  scene: MissionScene;
  state: MissionState;
  timeLeft: number;
  runtime: RuntimeStats;
  pulse: number;
  trail: ChoiceRecord[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroXRef = useRef(0.14);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const stageTargetX = 0.12 + (scene.stage / 6) * 0.74;
    let raf = 0;

    const drawPerson = (
      x: number,
      y: number,
      scale: number,
      color: string,
      motion: number,
      carrying: boolean,
    ) => {
      const swing = Math.sin(motion) * 3 * scale;
      const leg = Math.cos(motion * 1.4) * 4 * scale;

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5 * scale;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(x, y - 22 * scale, 7 * scale, 0, Math.PI * 2);
      ctx.moveTo(x, y - 15 * scale);
      ctx.lineTo(x, y + 10 * scale);
      ctx.moveTo(x, y - 4 * scale);
      ctx.lineTo(x - 10 * scale, y + swing);
      ctx.moveTo(x, y - 4 * scale);
      ctx.lineTo(x + 10 * scale, y - swing);
      ctx.moveTo(x, y + 10 * scale);
      ctx.lineTo(x - 8 * scale, y + 22 * scale + leg);
      ctx.moveTo(x, y + 10 * scale);
      ctx.lineTo(x + 8 * scale, y + 22 * scale - leg);
      ctx.stroke();

      if (carrying) {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(x + 9 * scale, y - 8 * scale, 7 * scale, 7 * scale);
      }
    };

    const render = (timestamp: number) => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const t = timestamp * 0.001;

      heroXRef.current += (stageTargetX - heroXRef.current) * 0.08;

      const gradient = ctx.createLinearGradient(0, 0, width, height);
      if (scene.backdrop === "entry") {
        gradient.addColorStop(0, "#121827");
        gradient.addColorStop(1, "#1b1a33");
      } else if (scene.backdrop === "corridor") {
        gradient.addColorStop(0, "#11141f");
        gradient.addColorStop(1, "#231f2b");
      } else if (scene.backdrop === "security") {
        gradient.addColorStop(0, "#1a1a28");
        gradient.addColorStop(1, "#2b1f24");
      } else if (scene.backdrop === "vault") {
        gradient.addColorStop(0, "#171727");
        gradient.addColorStop(1, "#1c2535");
      } else {
        gradient.addColorStop(0, "#0f1820");
        gradient.addColorStop(1, "#1e2b36");
      }

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      ctx.globalAlpha = 0.2;
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 1;
      for (let x = -20; x < width + 40; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x + ((t * 30) % 36), 0);
        ctx.lineTo(x + 10 + ((t * 30) % 36), height);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (let i = 0; i < 6; i += 1) {
        const panelX = 60 + i * ((width - 120) / 6);
        const panelH = 60 + Math.sin(t * 1.3 + i) * 14;
        ctx.fillStyle = "rgba(255,255,255,0.05)";
        ctx.fillRect(panelX, height * 0.42 - panelH, 32, panelH);
      }

      const floorY = height * 0.78;
      ctx.fillStyle = "rgba(9,13,25,0.92)";
      ctx.fillRect(0, floorY, width, height - floorY);

      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      for (let x = 0; x < width; x += 34) {
        ctx.beginPath();
        ctx.moveTo(x, floorY);
        ctx.lineTo(x + 16, height);
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 22, width - 36, height - 44);

      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(width * 0.82, floorY - 96, width * 0.12, 92);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(width * 0.84, floorY - 84, width * 0.08, 12);
      ctx.fillRect(width * 0.84, floorY - 62, width * 0.08, 12);
      ctx.fillRect(width * 0.84, floorY - 40, width * 0.08, 12);

      const heroX = heroXRef.current * width;
      const heroY = floorY - 20;
      const carryingCrystal =
        state === "success" ||
        scene.id === "artifact_vault" ||
        scene.id === "extraction";
      const motionSpeed = state === "running" ? 8 : 2;
      drawPerson(
        heroX,
        heroY,
        1.1,
        "#f8fafc",
        t * motionSpeed,
        carryingCrystal,
      );

      const guardCount = clamp(scene.threat - 2, 1, 4);
      for (let i = 0; i < guardCount; i += 1) {
        const gx = width * (0.35 + (i / guardCount) * 0.5);
        const gy = floorY - 16 + Math.sin(t * 0.9 + i) * 2;
        drawPerson(gx, gy, 0.8, "rgba(251,113,133,0.75)", t * 2 + i, false);
      }

      const pulseSize = 16 + Math.sin(t * 10 + pulse) * 6;
      ctx.strokeStyle = "rgba(34,211,238,0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(heroX, heroY - 30, pulseSize, 0, Math.PI * 2);
      ctx.stroke();

      const recentTrail = trail.slice(0, 4);
      recentTrail.forEach((item, idx) => {
        const y = height - 22 - idx * 22;
        ctx.fillStyle = toneColor(item.tone);
        ctx.fillRect(24, y - 11, 6, 12);
        ctx.fillStyle = "rgba(248,250,252,0.9)";
        ctx.font = "600 12px 'Space Mono', monospace";
        ctx.fillText(item.label.slice(0, 36), 36, y);
      });

      const threatWidth = ((10 - clamp(scene.threat, 1, 10)) / 10) * 180;
      ctx.fillStyle = "rgba(15,23,42,0.75)";
      ctx.fillRect(26, 26, 190, 20);
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(30, 30, threatWidth, 12);
      ctx.fillStyle = "rgba(248,250,252,0.9)";
      ctx.font = "600 11px 'Space Mono', monospace";
      ctx.fillText(`time ${timeLeft}s`, 228, 41);
      ctx.fillText(`stealth ${runtime.stealth}`, 300, 41);

      if (state === "idle") {
        ctx.fillStyle = "rgba(0,0,0,0.52)";
        ctx.fillRect(width * 0.23, height * 0.3, width * 0.54, height * 0.24);
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.strokeRect(width * 0.23, height * 0.3, width * 0.54, height * 0.24);
        ctx.fillStyle = "rgba(248,250,252,0.98)";
        ctx.font = "700 24px 'DM Sans', sans-serif";
        ctx.fillText("Snow Heist Simulation", width * 0.29, height * 0.4);
        ctx.font = "600 14px 'Space Mono', monospace";
        ctx.fillText(
          "Press Start Mission to begin",
          width * 0.32,
          height * 0.46,
        );
      }

      if (state === "failed" || state === "success") {
        const success = state === "success";
        ctx.fillStyle = success
          ? "rgba(15,118,110,0.5)"
          : "rgba(127,29,29,0.5)";
        ctx.fillRect(width * 0.28, height * 0.32, width * 0.44, height * 0.2);
        ctx.strokeStyle = success ? "#14b8a6" : "#f87171";
        ctx.lineWidth = 2;
        ctx.strokeRect(width * 0.28, height * 0.32, width * 0.44, height * 0.2);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "700 22px 'DM Sans', sans-serif";
        ctx.fillText(
          success ? "Extraction Complete" : "Mission Compromised",
          width * 0.32,
          height * 0.41,
        );
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [scene, state, timeLeft, runtime, pulse, trail]);

  return (
    <canvas
      ref={canvasRef}
      className="h-[440px] w-full rounded-xl border"
      style={{ borderColor: "var(--border)" }}
      aria-label="Mission simulation canvas"
    />
  );
}

export default function Page() {
  const [runId, setRunId] = useState(createRunId);
  const [missionState, setMissionState] = useState<MissionState>("idle");
  const [sceneId, setSceneId] = useState<SceneId>("briefing");
  const [timeLeft, setTimeLeft] = useState(180);
  const [runtime, setRuntime] = useState<RuntimeStats>(BASE_RUNTIME);
  const [lifetime, setLifetime] = useState<LifetimeStats>({
    runs: 0,
    successes: 0,
    failures: 0,
    deadEnds: 0,
    totalChoices: 0,
    cumulativeRisk: 0,
  });
  const [trail, setTrail] = useState<ChoiceRecord[]>([]);
  const [pulse, setPulse] = useState(0);

  const activeScene = SCENES[sceneId];
  const activeRunRef = useRef(runId);
  const missionStateRef = useRef<MissionState>(missionState);

  useEffect(() => {
    activeRunRef.current = runId;
  }, [runId]);

  useEffect(() => {
    missionStateRef.current = missionState;
  }, [missionState]);

  const finishMission = useCallback(
    (
      outcome: "success" | "failed",
      reason: string,
      finalRuntime: RuntimeStats,
    ) => {
      if (missionStateRef.current !== "running") {
        return;
      }

      setMissionState(outcome);
      setLifetime((prev) => ({
        ...prev,
        successes: prev.successes + (outcome === "success" ? 1 : 0),
        failures: prev.failures + (outcome === "failed" ? 1 : 0),
        deadEnds: prev.deadEnds + (reason === "dead_end" ? 1 : 0),
        cumulativeRisk: prev.cumulativeRisk + finalRuntime.risk,
      }));

      void sendSingleEvent({
        gameId: GAME_ID,
        eventType: outcome === "success" ? "vault_open" : "dead_end",
        runId: activeRunRef.current,
        valueNum: finalRuntime.score,
        valueStr: reason,
        metadata: {
          sceneId,
          risk: finalRuntime.risk,
          stealth: finalRuntime.stealth,
          choices: finalRuntime.choices,
        },
      });

      void sendSingleEvent({
        gameId: GAME_ID,
        eventType: "run_end",
        runId: activeRunRef.current,
        valueNum: finalRuntime.score,
        valueStr: outcome,
        metadata: {
          reason,
          choices: finalRuntime.choices,
          timeLeft,
          risk: finalRuntime.risk,
          stealth: finalRuntime.stealth,
        },
      });
    },
    [sceneId, timeLeft],
  );

  const startMission = useCallback(() => {
    const nextRun = createRunId();
    setRunId(nextRun);
    setMissionState("running");
    setSceneId("briefing");
    setTimeLeft(180);
    setRuntime(BASE_RUNTIME);
    setTrail([]);
    setPulse((prev) => prev + 1);
    setLifetime((prev) => ({ ...prev, runs: prev.runs + 1 }));
    activeRunRef.current = nextRun;

    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "run_start",
      runId: nextRun,
      metadata: {
        openingScene: "briefing",
        theme: "operator-canvas",
      },
    });
  }, []);

  useEffect(() => {
    if (missionState !== "running") return;

    const intervalId = window.setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [missionState]);

  useEffect(() => {
    if (missionState === "running" && timeLeft <= 0) {
      finishMission("failed", "timeout", runtime);
    }
  }, [missionState, timeLeft, runtime, finishMission]);

  const choose = useCallback(
    (choice: MissionChoice) => {
      if (missionState !== "running") return;

      const nextScene = SCENES[choice.next];
      const nextRuntime: RuntimeStats = {
        score:
          runtime.score +
          clamp(
            30 + choice.stealth * 0.7 + choice.speed * 0.4 - choice.risk * 0.45,
            8,
            60,
          ),
        risk: clamp(runtime.risk + choice.risk * 0.9, 0, 100),
        stealth: clamp(runtime.stealth + choice.stealth, 0, 100),
        tempo: clamp(runtime.tempo + choice.speed, 0, 100),
        choices: runtime.choices + 1,
      };

      setRuntime(nextRuntime);
      setSceneId(choice.next);
      setPulse((prev) => prev + 1);
      setTrail((prev) =>
        [
          {
            scene: activeScene.title,
            label: choice.label,
            tone: choice.tone,
            risk: choice.risk,
            stealth: choice.stealth,
            speed: choice.speed,
            ts: Date.now(),
          },
          ...prev,
        ].slice(0, 6),
      );

      setLifetime((prev) => ({
        ...prev,
        totalChoices: prev.totalChoices + 1,
      }));

      void sendSingleEvent({
        gameId: GAME_ID,
        eventType: "choice_select",
        runId: activeRunRef.current,
        valueNum: nextRuntime.score,
        valueStr: choice.id,
        metadata: {
          sceneId,
          sceneTitle: activeScene.title,
          choiceLabel: choice.label,
          tone: choice.tone,
          riskDelta: choice.risk,
          stealthDelta: choice.stealth,
          speedDelta: choice.speed,
        },
      });

      void sendSingleEvent({
        gameId: GAME_ID,
        eventType: "branch_enter",
        runId: activeRunRef.current,
        valueStr: choice.next,
        metadata: {
          fromScene: sceneId,
          toScene: choice.next,
          threat: nextScene.threat,
        },
      });

      if (choice.next === "dead_end") {
        finishMission("failed", "dead_end", nextRuntime);
        return;
      }

      if (choice.next === "escape_success") {
        finishMission("success", "extracted", nextRuntime);
        return;
      }

      if (nextRuntime.risk >= 92 || nextRuntime.stealth <= 4) {
        finishMission("failed", "detected", nextRuntime);
      }
    },
    [activeScene.title, finishMission, missionState, runtime, sceneId],
  );

  const averageRisk = useMemo(() => {
    if (lifetime.runs === 0) return 0;
    return Math.round(lifetime.cumulativeRisk / lifetime.runs);
  }, [lifetime.cumulativeRisk, lifetime.runs]);

  const canChoose =
    missionState === "running" && activeScene.options.length > 0;

  return (
    <main>
      <div className="game-shell space-y-5">
        <header className="game-card p-5 md:p-6">
          <p className="muted text-xs font-black uppercase tracking-[0.24em]">
            Snowflake / Branch Telemetry
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-black uppercase tracking-[0.08em] md:text-4xl">
              {GAME_TITLE}
            </h1>
            <div className="flex flex-wrap gap-2">
              <button
                className="game-button"
                onClick={startMission}
                type="button"
              >
                {missionState === "running" ? (
                  <>
                    <RefreshCw className="mr-1 inline size-4" /> Restart Mission
                  </>
                ) : (
                  <>
                    <Play className="mr-1 inline size-4" /> Start Mission
                  </>
                )}
              </button>
            </div>
          </div>
          <p className="muted mt-2 text-sm font-semibold">
            Person-based mission simulation on the left, branching decisions on
            the right.
          </p>
        </header>

        <section className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
          <div className="game-card p-4 md:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-black uppercase tracking-[0.08em]">
                Infiltration View
              </h2>
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em]">
                <span
                  className="rounded-full border px-2 py-1"
                  style={{ borderColor: "var(--border)" }}
                >
                  <Clock3 className="mr-1 inline size-3.5" /> {timeLeft}s
                </span>
                <span
                  className="rounded-full border px-2 py-1"
                  style={{ borderColor: "var(--border)" }}
                >
                  <ShieldAlert className="mr-1 inline size-3.5" /> Risk{" "}
                  {Math.round(runtime.risk)}
                </span>
                <span
                  className="rounded-full border px-2 py-1"
                  style={{ borderColor: "var(--border)" }}
                >
                  <Sparkles className="mr-1 inline size-3.5" /> Stealth{" "}
                  {Math.round(runtime.stealth)}
                </span>
              </div>
            </div>

            <MissionCanvas
              scene={activeScene}
              state={missionState}
              timeLeft={timeLeft}
              runtime={runtime}
              pulse={pulse}
              trail={trail}
            />

            <p className="muted mt-3 text-sm font-semibold">
              {activeScene.prompt}
            </p>
          </div>

          <aside className="game-card p-5">
            <h2 className="text-xl font-black uppercase tracking-[0.08em]">
              Decision Console
            </h2>
            <p className="muted mt-1 text-sm font-semibold">
              {activeScene.title}
            </p>

            <div className="mt-4 space-y-3">
              {canChoose ? (
                activeScene.options.map((choice) => (
                  <button
                    key={choice.id}
                    onClick={() => choose(choice)}
                    className="w-full rounded-xl border p-3 text-left transition hover:translate-x-1"
                    style={{
                      borderColor: "var(--border)",
                      background: "var(--muted)",
                    }}
                    type="button"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold">{choice.label}</p>
                      <ArrowRight className="mt-0.5 size-4" />
                    </div>
                    <p className="muted mt-1 text-xs font-semibold">
                      {choice.narrative}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-black uppercase tracking-[0.08em]">
                      <span
                        className="rounded-full border px-2 py-1"
                        style={{
                          borderColor: toneColor(choice.tone),
                          color: toneColor(choice.tone),
                        }}
                      >
                        {choice.tone}
                      </span>
                      <span
                        className="rounded-full border px-2 py-1"
                        style={{ borderColor: "var(--border)" }}
                      >
                        Risk +{choice.risk}
                      </span>
                      <span
                        className="rounded-full border px-2 py-1"
                        style={{ borderColor: "var(--border)" }}
                      >
                        Stealth {choice.stealth >= 0 ? "+" : ""}
                        {choice.stealth}
                      </span>
                    </div>
                  </button>
                ))
              ) : (
                <div
                  className="rounded-xl border p-4 text-sm font-semibold"
                  style={{
                    borderColor: "var(--border)",
                    background: "var(--muted)",
                  }}
                >
                  {missionState === "idle" &&
                    "Start a mission to unlock branching choices."}
                  {missionState === "success" &&
                    "Extraction complete. Start another run to explore different routes."}
                  {missionState === "failed" &&
                    "Mission failed. Start a new run and try a different sequence."}
                </div>
              )}
            </div>

            <div className="mt-4 stat-grid">
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Score</p>
                <p className="text-2xl font-black">
                  {Math.round(runtime.score)}
                </p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Choices</p>
                <p className="text-2xl font-black">{runtime.choices}</p>
              </div>
              <div className="stat-tile">
                <p className="muted text-xs font-black uppercase">Tempo</p>
                <p className="text-2xl font-black">
                  {Math.round(runtime.tempo)}
                </p>
              </div>
            </div>
          </aside>
        </section>

        <section className="game-card p-5 md:p-6">
          <h2 className="flex items-center gap-2 text-xl font-black uppercase tracking-[0.08em]">
            <Activity className="size-5" /> Mission Analytics
          </h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">Runs</p>
              <p className="text-2xl font-black">{lifetime.runs}</p>
            </div>
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">Successes</p>
              <p className="text-2xl font-black">{lifetime.successes}</p>
            </div>
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">Failures</p>
              <p className="text-2xl font-black">{lifetime.failures}</p>
            </div>
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">Dead Ends</p>
              <p className="text-2xl font-black">{lifetime.deadEnds}</p>
            </div>
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">
                Total Choices
              </p>
              <p className="text-2xl font-black">{lifetime.totalChoices}</p>
            </div>
            <div className="stat-tile">
              <p className="muted text-xs font-black uppercase">Avg Risk</p>
              <p className="text-2xl font-black">{averageRisk}</p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-[1.2fr_1fr]">
            <div
              className="rounded-xl border p-3"
              style={{ borderColor: "var(--border)" }}
            >
              <p className="text-xs font-black uppercase tracking-[0.12em]">
                Recent Decisions
              </p>
              <div className="mt-2 space-y-2">
                {trail.length > 0 ? (
                  trail.slice(0, 5).map((item) => (
                    <div
                      key={`${item.ts}-${item.label}`}
                      className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm font-semibold"
                      style={{
                        borderColor: "var(--border)",
                        background: "var(--muted)",
                      }}
                    >
                      <span className="truncate">{item.label}</span>
                      <span className="ml-3 inline-flex items-center gap-1 text-xs font-black uppercase tracking-[0.08em]">
                        <CircleDot
                          className="size-3.5"
                          style={{ color: toneColor(item.tone) }}
                        />
                        {item.tone}
                      </span>
                    </div>
                  ))
                ) : (
                  <div
                    className="rounded-lg border px-3 py-2 text-sm font-semibold"
                    style={{
                      borderColor: "var(--border)",
                      background: "var(--muted)",
                    }}
                  >
                    No decision data yet.
                  </div>
                )}
              </div>
            </div>

            <div
              className="rounded-xl border p-3"
              style={{ borderColor: "var(--border)" }}
            >
              <p className="text-xs font-black uppercase tracking-[0.12em]">
                Telemetry Contract
              </p>
              <ul className="muted mt-2 space-y-1 text-sm font-semibold">
                <li>`run_start` when mission begins</li>
                <li>`choice_select` for each answer</li>
                <li>`branch_enter` on scene transitions</li>
                <li>`dead_end` or `vault_open` outcome signal</li>
                <li>`run_end` for funnel completion</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
