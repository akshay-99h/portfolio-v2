"use client";

import { PerspectiveCamera, Stars, Trail } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Play, RefreshCw, Route } from "lucide-react";
import {
  type MutableRefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { HoldButton } from "../hold-button";
import { sendSingleEvent } from "../local-events";

const GAME_ID = "puzzle-drift";
const RUN_SECONDS = 60;
const TRACK_WIDTH = 11;
const SEGMENT_LENGTH = 5.5;
const SEGMENT_COUNT = 90;
const LANES = [-1.2, -0.4, 0.4, 1.2] as const;

type Phase = "menu" | "running" | "ended";

type RuntimeSnapshot = {
  phase: Phase;
  timeLeft: number;
  distance: number;
  speed: number;
  nitro: number;
  lane: number;
  driftHeld: boolean;
  nitroHeld: boolean;
};

type NumberSequenceChallenge = {
  id: string;
  prompt: string;
  answer: number;
  options: number[];
  createdAt: number;
  expiresAt: number;
};

type TrafficActor = {
  id: number;
  lane: number;
  z: number;
  color: string;
  cruise: number;
  hitCooldown: number;
};

type ObstacleActor = {
  id: number;
  lane: number;
  z: number;
  type: "barrier" | "barrel";
  hitCooldown: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function createRunId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `run-${crypto.randomUUID()}`;
  }
  return `run-${Date.now()}`;
}

function laneToX(lane: number) {
  return lane * 2.2;
}

function randomLane() {
  return LANES[Math.floor(Math.random() * LANES.length)] ?? 0;
}

function shuffle<T>(input: T[]) {
  const next = [...input];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function trackCurve(distance: number) {
  const c1 = Math.sin(distance * 0.0018) * 0.62;
  const c2 = Math.sin(distance * 0.0042 + 0.9) * 0.38;
  const c3 = Math.sin(distance * 0.00073 + 2.4) * 0.26;
  return clamp(c1 + c2 + c3, -1, 1);
}

function trackOffset(distance: number) {
  const o1 = Math.sin(distance * 0.0014) * 4.8;
  const o2 = Math.sin(distance * 0.00065 + 0.7) * 2.6;
  const o3 = Math.sin(distance * 0.0039 + 2.2) * 1.1;
  return o1 + o2 + o3;
}

function makeChallenge(seed: number): NumberSequenceChallenge {
  const mode = Math.floor(Math.random() * 4);
  const id = `seq-${seed}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  let sequence: number[] = [];
  let answer = 0;

  if (mode === 0) {
    const start = Math.floor(Math.random() * 8) + 4;
    const step = Math.floor(Math.random() * 6) + 3;
    sequence = [start, start + step, start + step * 2, start + step * 3];
    answer = start + step * 4;
  } else if (mode === 1) {
    const start = Math.floor(Math.random() * 4) + 2;
    const ratio = Math.random() > 0.4 ? 2 : 3;
    sequence = [start, start * ratio, start * ratio ** 2, start * ratio ** 3];
    answer = start * ratio ** 4;
  } else if (mode === 2) {
    const a = Math.floor(Math.random() * 5) + 3;
    const b = Math.floor(Math.random() * 5) + 5;
    sequence = [a, b, a + b, a + b * 2];
    answer = sequence[2] + sequence[3];
  } else {
    const start = Math.floor(Math.random() * 12) + 10;
    const d1 = Math.floor(Math.random() * 4) + 2;
    const d2 = Math.floor(Math.random() * 5) + 3;
    sequence = [start, start + d1, start + d1 + d2, start + d1 * 2 + d2];
    answer = sequence[3] + d2;
  }

  const options = new Set<number>([answer]);
  while (options.size < 3) {
    const offset = Math.floor(Math.random() * 10) + 2;
    const candidate = answer + (Math.random() > 0.5 ? offset : -offset);
    if (candidate > 0) {
      options.add(candidate);
    }
  }

  return {
    id,
    prompt: `${sequence[0]}, ${sequence[1]}, ${sequence[2]}, ${sequence[3]}, ?`,
    answer,
    options: shuffle([...options]),
    createdAt: Date.now(),
    expiresAt: Date.now() + 7200,
  };
}

function createTrafficActors(count: number): TrafficActor[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    lane: randomLane(),
    z: 36 + index * 22 + Math.random() * 20,
    color: ["#fb7185", "#fbbf24", "#60a5fa", "#34d399", "#a78bfa"][
      index % 5
    ] as string,
    cruise: 82 + Math.random() * 58,
    hitCooldown: 0,
  }));
}

function createObstacleActors(count: number): ObstacleActor[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    lane: randomLane(),
    z: 44 + index * 18 + Math.random() * 16,
    type: index % 2 === 0 ? "barrier" : "barrel",
    hitCooldown: 0,
  }));
}

function resetTrafficActors(actors: TrafficActor[]) {
  let cursor = 42;
  for (const actor of actors) {
    actor.lane = randomLane();
    actor.z = cursor + Math.random() * 24;
    actor.cruise = 80 + Math.random() * 60;
    actor.hitCooldown = 0;
    cursor += 24 + Math.random() * 12;
  }
}

function resetObstacleActors(actors: ObstacleActor[]) {
  let cursor = 50;
  for (const actor of actors) {
    actor.lane = randomLane();
    actor.z = cursor + Math.random() * 20;
    actor.hitCooldown = 0;
    cursor += 16 + Math.random() * 11;
  }
}

function respawnTraffic(actors: TrafficActor[], actor: TrafficActor) {
  const farthest = actors.reduce((max, item) => Math.max(max, item.z), 42);
  actor.z = farthest + 26 + Math.random() * 30;
  actor.lane = randomLane();
  actor.cruise = 84 + Math.random() * 54;
  actor.hitCooldown = 0;
}

function respawnObstacle(actors: ObstacleActor[], actor: ObstacleActor) {
  const farthest = actors.reduce((max, item) => Math.max(max, item.z), 50);
  actor.z = farthest + 18 + Math.random() * 26;
  actor.lane = randomLane();
  actor.hitCooldown = 0;
}

function RaceScene({
  runtimeRef,
  trafficRef,
  obstaclesRef,
  driftHeld,
  nitroHeld,
  nitro,
}: {
  runtimeRef: MutableRefObject<RuntimeSnapshot>;
  trafficRef: MutableRefObject<TrafficActor[]>;
  obstaclesRef: MutableRefObject<ObstacleActor[]>;
  driftHeld: boolean;
  nitroHeld: boolean;
  nitro: number;
}) {
  const segmentRefs = useRef<(THREE.Group | null)[]>([]);
  const trafficMeshRefs = useRef<(THREE.Group | null)[]>([]);
  const obstacleMeshRefs = useRef<(THREE.Group | null)[]>([]);
  const playerRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const targetCamPos = useRef(new THREE.Vector3(0, 4.2, -2.6));
  const targetLookAt = useRef(new THREE.Vector3(0, 1.0, 24));
  const runningClock = useRef(0);
  const segmentIndices = useMemo(
    () => Array.from({ length: SEGMENT_COUNT }, (_, i) => i),
    [],
  );
  const roadLoopLength = SEGMENT_COUNT * SEGMENT_LENGTH;

  useFrame((_, delta) => {
    runningClock.current += delta;
    const runtime = runtimeRef.current;
    const baseOffset = trackOffset(runtime.distance);
    const roadScroll = (runtime.distance * 0.23) % roadLoopLength;

    for (const index of segmentIndices) {
      const segment = segmentRefs.current[index];
      if (!segment) continue;

      let localZ = index * SEGMENT_LENGTH - roadScroll - 22;
      if (localZ < -32) {
        localZ += roadLoopLength;
      }

      const sampleDistance = runtime.distance + (localZ + 22) * 14.2;
      const centerShift = (trackOffset(sampleDistance) - baseOffset) * 0.24;
      const bend = trackCurve(sampleDistance);
      segment.position.set(centerShift, 0, localZ);
      segment.rotation.set(0, bend * 0.16, 0);
    }

    const player = playerRef.current;
    if (player) {
      const playerX = laneToX(runtime.lane);
      player.position.x = playerX;
      player.position.z = 5.8;
      player.rotation.z = -runtime.lane * 0.2 + (runtime.driftHeld ? -0.08 : 0);
      player.rotation.y = runtime.lane * 0.06;
    }

    for (let i = 0; i < trafficRef.current.length; i += 1) {
      const actor = trafficRef.current[i];
      const mesh = trafficMeshRefs.current[i];
      if (!mesh) continue;
      const sampleDistance = runtime.distance + actor.z * 14.2;
      const localShift = (trackOffset(sampleDistance) - baseOffset) * 0.24;
      mesh.position.set(laneToX(actor.lane) + localShift, 0.58, actor.z);
      mesh.rotation.y = trackCurve(sampleDistance) * 0.06;
      mesh.visible = actor.z > -24 && actor.z < 300;
    }

    for (let i = 0; i < obstaclesRef.current.length; i += 1) {
      const actor = obstaclesRef.current[i];
      const mesh = obstacleMeshRefs.current[i];
      if (!mesh) continue;
      const sampleDistance = runtime.distance + actor.z * 14.2;
      const localShift = (trackOffset(sampleDistance) - baseOffset) * 0.24;
      mesh.position.set(laneToX(actor.lane) + localShift, 0.45, actor.z);
      mesh.rotation.y += delta * 0.4;
      mesh.visible = actor.z > -24 && actor.z < 260;
    }

    const camera = cameraRef.current;
    if (camera) {
      const futureCurve = trackCurve(runtime.distance + 140);
      const futureShift =
        (trackOffset(runtime.distance + 260) - baseOffset) * 0.24;
      const playerX = laneToX(runtime.lane);
      targetCamPos.current.set(
        futureShift + playerX * 0.55 + futureCurve * 1.2,
        4.15,
        -2.6 - Math.min(runtime.speed, 280) * 0.002,
      );
      targetLookAt.current.set(
        futureShift + playerX * 0.8 + futureCurve * 2.2,
        0.9,
        22 + Math.min(runtime.speed, 260) * 0.02,
      );
      camera.position.lerp(targetCamPos.current, 0.08);
      if (runtime.nitroHeld && runtime.nitro > 0.5) {
        camera.position.y += Math.sin(runningClock.current * 52) * 0.018;
      }
      camera.lookAt(targetLookAt.current);
      const targetFov = runtime.nitroHeld && runtime.nitro > 0.5 ? 76 : 56;
      camera.fov += (targetFov - camera.fov) * 0.12;
      camera.updateProjectionMatrix();
    }
  });

  return (
    <>
      <color attach="background" args={["#05070f"]} />
      <fog attach="fog" args={["#05070f", 18, 160]} />
      <ambientLight intensity={0.36} />
      <directionalLight
        position={[4, 12, 10]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <pointLight position={[0, 2.6, -2]} color="#67e8f9" intensity={0.9} />
      <pointLight position={[0, 3.2, 12]} color="#60a5fa" intensity={0.6} />
      <Stars
        radius={180}
        depth={60}
        count={1800}
        factor={3}
        saturation={0}
        fade
      />
      <PerspectiveCamera
        makeDefault
        ref={cameraRef}
        position={[0, 4.2, -2.6]}
        fov={56}
      />

      {segmentIndices.map((index) => (
        <group
          key={`road-${index}`}
          ref={(node) => {
            segmentRefs.current[index] = node;
          }}
        >
          <mesh receiveShadow position={[0, 0.02, 0]}>
            <boxGeometry args={[TRACK_WIDTH, 0.05, SEGMENT_LENGTH]} />
            <meshPhysicalMaterial
              color={index % 2 === 0 ? "#1f2937" : "#111827"}
              metalness={0.26}
              roughness={0.68}
              clearcoat={0.2}
              clearcoatRoughness={0.5}
            />
          </mesh>
          <mesh position={[-2.25, 0.06, 0]} receiveShadow>
            <boxGeometry args={[0.2, 0.02, 1.6]} />
            <meshPhysicalMaterial
              color="#e2e8f0"
              emissive="#475569"
              emissiveIntensity={0.16}
              metalness={0.32}
              roughness={0.35}
            />
          </mesh>
          <mesh position={[2.25, 0.06, 0]} receiveShadow>
            <boxGeometry args={[0.2, 0.02, 1.6]} />
            <meshPhysicalMaterial
              color="#e2e8f0"
              emissive="#475569"
              emissiveIntensity={0.16}
              metalness={0.32}
              roughness={0.35}
            />
          </mesh>
          <mesh position={[-5.95, 0.18, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 0.35, SEGMENT_LENGTH]} />
            <meshStandardMaterial
              color={index % 4 < 2 ? "#ef4444" : "#f8fafc"}
            />
          </mesh>
          <mesh position={[5.95, 0.18, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 0.35, SEGMENT_LENGTH]} />
            <meshStandardMaterial
              color={index % 4 < 2 ? "#ef4444" : "#f8fafc"}
            />
          </mesh>
          <mesh position={[-6.45, 0.56, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.6, SEGMENT_LENGTH]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[6.45, 0.56, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.6, SEGMENT_LENGTH]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          {index % 3 === 0 ? (
            <>
              <mesh position={[-7.1, 1.25, 0]} castShadow>
                <boxGeometry args={[0.12, 2.2, 0.12]} />
                <meshStandardMaterial color="#475569" />
              </mesh>
              <mesh position={[7.1, 1.25, 0]} castShadow>
                <boxGeometry args={[0.12, 2.2, 0.12]} />
                <meshStandardMaterial color="#475569" />
              </mesh>
              <mesh position={[-7.1, 2.35, 0]}>
                <sphereGeometry args={[0.18, 10, 10]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive="#38bdf8"
                  emissiveIntensity={1.8}
                />
              </mesh>
              <mesh position={[7.1, 2.35, 0]}>
                <sphereGeometry args={[0.18, 10, 10]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive="#38bdf8"
                  emissiveIntensity={1.8}
                />
              </mesh>
            </>
          ) : null}
        </group>
      ))}

      <group ref={playerRef} position={[0, 0.58, 5.8]}>
        <mesh castShadow receiveShadow position={[0, 0.44, 0]}>
          <boxGeometry args={[1.75, 0.42, 3.4]} />
          <meshStandardMaterial
            color="#f8fafc"
            metalness={0.4}
            roughness={0.34}
          />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.78, 0.1]}>
          <boxGeometry args={[1.3, 0.4, 1.55]} />
          <meshStandardMaterial
            color="#0ea5e9"
            metalness={0.25}
            roughness={0.3}
          />
        </mesh>
        <mesh castShadow position={[0, 0.54, 1.72]}>
          <boxGeometry args={[1.2, 0.12, 0.16]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0ea5e9"
            emissiveIntensity={0.6}
          />
        </mesh>
        <mesh castShadow position={[-0.74, 0.18, -1.2]}>
          <cylinderGeometry args={[0.27, 0.27, 0.26, 18]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh castShadow position={[0.74, 0.18, -1.2]}>
          <cylinderGeometry args={[0.27, 0.27, 0.26, 18]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh castShadow position={[-0.74, 0.18, 1.2]}>
          <cylinderGeometry args={[0.27, 0.27, 0.26, 18]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh castShadow position={[0.74, 0.18, 1.2]}>
          <cylinderGeometry args={[0.27, 0.27, 0.26, 18]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>

        <Trail
          width={driftHeld ? 0.58 : 0}
          color="#f97316"
          length={4.2}
          attenuation={(t) => t * t}
        >
          <mesh position={[-0.77, 0.04, -1.24]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshBasicMaterial color="#f97316" transparent opacity={0} />
          </mesh>
        </Trail>
        <Trail
          width={driftHeld ? 0.58 : 0}
          color="#f97316"
          length={4.2}
          attenuation={(t) => t * t}
        >
          <mesh position={[0.77, 0.04, -1.24]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshBasicMaterial color="#f97316" transparent opacity={0} />
          </mesh>
        </Trail>

        {nitroHeld && nitro > 0.5 ? (
          <>
            <mesh position={[-0.28, 0.42, -1.92]}>
              <coneGeometry args={[0.16, 0.9, 18]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#38bdf8"
                emissiveIntensity={2.8}
              />
            </mesh>
            <mesh position={[0.28, 0.42, -1.92]}>
              <coneGeometry args={[0.16, 0.9, 18]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#38bdf8"
                emissiveIntensity={2.8}
              />
            </mesh>
            <pointLight
              position={[0, 0.46, -2.15]}
              color="#38bdf8"
              intensity={2.2}
              distance={7}
            />
          </>
        ) : null}
      </group>

      {trafficRef.current.map((actor, index) => (
        <group
          key={`traffic-${actor.id}`}
          ref={(node) => {
            trafficMeshRefs.current[index] = node;
          }}
          position={[0, 0.58, actor.z]}
        >
          <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
            <boxGeometry args={[1.55, 0.4, 3]} />
            <meshStandardMaterial
              color={actor.color}
              metalness={0.25}
              roughness={0.4}
            />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.75, 0.05]}>
            <boxGeometry args={[1.15, 0.32, 1.25]} />
            <meshStandardMaterial
              color="#e2e8f0"
              metalness={0.2}
              roughness={0.35}
            />
          </mesh>
          <mesh castShadow position={[-0.66, 0.17, -1.05]}>
            <cylinderGeometry args={[0.23, 0.23, 0.22, 14]} />
            <meshStandardMaterial color="#020617" />
          </mesh>
          <mesh castShadow position={[0.66, 0.17, -1.05]}>
            <cylinderGeometry args={[0.23, 0.23, 0.22, 14]} />
            <meshStandardMaterial color="#020617" />
          </mesh>
          <mesh castShadow position={[-0.66, 0.17, 1.05]}>
            <cylinderGeometry args={[0.23, 0.23, 0.22, 14]} />
            <meshStandardMaterial color="#020617" />
          </mesh>
          <mesh castShadow position={[0.66, 0.17, 1.05]}>
            <cylinderGeometry args={[0.23, 0.23, 0.22, 14]} />
            <meshStandardMaterial color="#020617" />
          </mesh>
        </group>
      ))}

      {obstaclesRef.current.map((actor, index) => (
        <group
          key={`obstacle-${actor.id}`}
          ref={(node) => {
            obstacleMeshRefs.current[index] = node;
          }}
          position={[0, 0.44, actor.z]}
        >
          {actor.type === "barrier" ? (
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.35, 0.74, 0.5]} />
              <meshStandardMaterial
                color="#f97316"
                metalness={0.25}
                roughness={0.5}
              />
            </mesh>
          ) : (
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.48, 0.55, 0.88, 16]} />
              <meshStandardMaterial
                color="#fb7185"
                metalness={0.2}
                roughness={0.5}
              />
            </mesh>
          )}
        </group>
      ))}
    </>
  );
}

export default function Page() {
  const [phase, setPhase] = useState<Phase>("menu");
  const [runId, setRunId] = useState(createRunId);
  const [timeLeft, setTimeLeft] = useState(RUN_SECONDS);
  const [distance, setDistance] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [nitro, setNitro] = useState(24);
  const [lane, setLane] = useState(0);
  const [score, setScore] = useState(0);
  const [driftHeld, setDriftHeld] = useState(false);
  const [nitroHeld, setNitroHeld] = useState(false);
  const [message, setMessage] = useState(
    "Predict number sequences to build nitro. Drift corners and boost for max distance.",
  );
  const [challenge, setChallenge] = useState<NumberSequenceChallenge | null>(
    null,
  );
  const [resultLabel, setResultLabel] = useState("");

  const runtimeRef = useRef<RuntimeSnapshot>({
    phase: "menu",
    timeLeft: RUN_SECONDS,
    distance: 0,
    speed: 0,
    nitro: 24,
    lane: 0,
    driftHeld: false,
    nitroHeld: false,
  });

  const runIdRef = useRef(runId);
  const scoreRef = useRef(score);
  const challengeRef = useRef<NumberSequenceChallenge | null>(challenge);
  const trafficRef = useRef<TrafficActor[]>(createTrafficActors(8));
  const obstaclesRef = useRef<ObstacleActor[]>(createObstacleActors(12));
  const touchRef = useRef({
    left: false,
    right: false,
    drift: false,
    nitro: false,
  });
  const keysRef = useRef({
    left: false,
    right: false,
    drift: false,
    nitro: false,
    restart: false,
  });
  const restartHoldTimeoutRef = useRef<number | null>(null);

  const cornerStateRef = useRef(false);
  const challengeCooldownRef = useRef(2.8);
  const hudAccumulatorRef = useRef(0);
  const peakSpeedRef = useRef(0);
  const sequenceAskedRef = useRef(0);
  const sequenceCorrectRef = useRef(0);
  const sequenceWrongRef = useRef(0);
  const sequenceTimeoutRef = useRef(0);
  const driftSuccessRef = useRef(0);
  const driftMissRef = useRef(0);

  useEffect(() => {
    runIdRef.current = runId;
  }, [runId]);

  useEffect(() => {
    challengeRef.current = challenge;
  }, [challenge]);

  const pushFeed = useCallback((_line: string) => {}, []);

  const setMessageSafe = useCallback((text: string) => {
    setMessage(text);
  }, []);

  const syncHud = useCallback(() => {
    setTimeLeft(runtimeRef.current.timeLeft);
    setDistance(runtimeRef.current.distance);
    setSpeed(runtimeRef.current.speed);
    setNitro(runtimeRef.current.nitro);
    setLane(runtimeRef.current.lane);
    setScore(scoreRef.current);
    setChallenge(challengeRef.current);
  }, []);

  const spawnChallenge = useCallback(() => {
    const generated = makeChallenge(
      Math.floor(runtimeRef.current.distance / 140),
    );
    challengeRef.current = generated;
    setChallenge(generated);
    sequenceAskedRef.current += 1;
    setMessageSafe("Sequence active. Solve quickly for stronger nitro charge.");

    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "sequence_generated",
      runId: runIdRef.current,
      valueNum: generated.answer,
      metadata: {
        prompt: generated.prompt,
        option_a: generated.options[0] ?? null,
        option_b: generated.options[1] ?? null,
        option_c: generated.options[2] ?? null,
      },
    });
  }, [setMessageSafe]);

  const resolveChallenge = useCallback(
    (selected: number | null) => {
      const active = challengeRef.current;
      if (!active || runtimeRef.current.phase !== "running") {
        return;
      }

      const timedOut = selected === null;
      const correct = !timedOut && selected === active.answer;
      const responseMs = Date.now() - active.createdAt;

      if (correct) {
        sequenceCorrectRef.current += 1;
        const quickBonus = clamp(
          (active.expiresAt - Date.now()) / 1000,
          0,
          7.2,
        );
        const nitroGain = clamp(16 + quickBonus * 3.1, 14, 38);
        runtimeRef.current.nitro = clamp(
          runtimeRef.current.nitro + nitroGain,
          0,
          100,
        );
        runtimeRef.current.speed = clamp(
          runtimeRef.current.speed + nitroGain * 1.12,
          72,
          320,
        );
        scoreRef.current += nitroGain * 22;
        setMessageSafe(`Sequence solved. +${Math.round(nitroGain)} nitro.`);
        pushFeed(`Sequence hit (+${Math.round(nitroGain)} nitro)`);
      } else if (timedOut) {
        sequenceTimeoutRef.current += 1;
        runtimeRef.current.nitro = clamp(runtimeRef.current.nitro - 12, 0, 100);
        runtimeRef.current.speed = clamp(
          runtimeRef.current.speed - 18,
          72,
          320,
        );
        scoreRef.current = Math.max(0, scoreRef.current - 26);
        setMessageSafe("Sequence timeout. Nitro pressure dropped.");
        pushFeed("Sequence timeout");
      } else {
        sequenceWrongRef.current += 1;
        runtimeRef.current.nitro = clamp(runtimeRef.current.nitro - 15, 0, 100);
        runtimeRef.current.speed = clamp(
          runtimeRef.current.speed - 20,
          72,
          320,
        );
        scoreRef.current = Math.max(0, scoreRef.current - 34);
        setMessageSafe("Wrong answer. Lost nitro and pace.");
        pushFeed("Sequence miss");
      }

      void sendSingleEvent({
        gameId: GAME_ID,
        eventType: "sequence_answer",
        runId: runIdRef.current,
        valueNum: correct ? 1 : 0,
        valueStr: timedOut ? "timeout" : (selected?.toString() ?? "none"),
        metadata: {
          answer: active.answer,
          correct,
          response_ms: responseMs,
        },
      });

      challengeRef.current = null;
      setChallenge(null);
      challengeCooldownRef.current = correct ? 5.2 : 6.8;
    },
    [pushFeed, setMessageSafe],
  );

  const endRun = useCallback(
    (reason: "finished" | "aborted") => {
      if (runtimeRef.current.phase !== "running") return;

      runtimeRef.current.phase = "ended";
      setPhase("ended");
      challengeRef.current = null;
      setChallenge(null);
      keysRef.current = {
        left: false,
        right: false,
        drift: false,
        nitro: false,
        restart: false,
      };
      setDriftHeld(false);
      setNitroHeld(false);

      const finalDistance = Math.round(runtimeRef.current.distance);
      const rank =
        finalDistance >= 4600
          ? "Neon Asphalt Master"
          : finalDistance >= 3400
            ? "Nitro Specialist"
            : finalDistance >= 2500
              ? "Drift Operator"
              : "Street Rookie";

      setResultLabel(reason === "finished" ? rank : "Run Interrupted");
      setMessageSafe(
        reason === "finished"
          ? `Run complete: ${finalDistance}m in 60s.`
          : `Run aborted at ${finalDistance}m.`,
      );

      void sendSingleEvent({
        gameId: GAME_ID,
        eventType: "run_end",
        runId: runIdRef.current,
        valueNum: finalDistance,
        valueStr: reason,
        metadata: {
          score: Math.round(scoreRef.current),
          peak_speed: Math.round(peakSpeedRef.current),
          drift_success: driftSuccessRef.current,
          drift_miss: driftMissRef.current,
          sequence_total: sequenceAskedRef.current,
          sequence_correct: sequenceCorrectRef.current,
          sequence_wrong: sequenceWrongRef.current,
          sequence_timeout: sequenceTimeoutRef.current,
        },
      });

      syncHud();
    },
    [setMessageSafe, syncHud],
  );

  const startRun = useCallback(() => {
    const nextRun = createRunId();
    setRunId(nextRun);
    runIdRef.current = nextRun;

    runtimeRef.current = {
      phase: "running",
      timeLeft: RUN_SECONDS,
      distance: 0,
      speed: 138,
      nitro: 24,
      lane: 0,
      driftHeld: false,
      nitroHeld: false,
    };
    scoreRef.current = 0;
    peakSpeedRef.current = 138;
    sequenceAskedRef.current = 0;
    sequenceCorrectRef.current = 0;
    sequenceWrongRef.current = 0;
    sequenceTimeoutRef.current = 0;
    driftSuccessRef.current = 0;
    driftMissRef.current = 0;
    cornerStateRef.current = false;
    challengeCooldownRef.current = 2.6;
    challengeRef.current = null;
    setChallenge(null);
    setResultLabel("");
    keysRef.current = {
      left: false,
      right: false,
      drift: false,
      nitro: false,
      restart: false,
    };
    setDriftHeld(false);
    setNitroHeld(false);
    setPhase("running");
    setMessageSafe(
      "Run live. Predict sequences, drift corners, and boost with nitro.",
    );

    resetTrafficActors(trafficRef.current);
    resetObstacleActors(obstaclesRef.current);

    syncHud();

    void sendSingleEvent({
      gameId: GAME_ID,
      eventType: "run_start",
      runId: nextRun,
      metadata: {
        mode: "threejs_asphalt_drift",
      },
    });
  }, [setMessageSafe, syncHud]);

  const restartRun = useCallback(() => {
    if (runtimeRef.current.phase === "running") {
      endRun("aborted");
    }
    window.setTimeout(() => {
      startRun();
    }, 70);
  }, [endRun, startRun]);

  const chooseChallengeOption = useCallback(
    (index: number) => {
      const active = challengeRef.current;
      if (!active || runtimeRef.current.phase !== "running") {
        return;
      }
      const selected = active.options[index];
      if (typeof selected !== "number") return;
      resolveChallenge(selected);
    },
    [resolveChallenge],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "a" || event.key === "ArrowLeft") {
        keysRef.current.left = true;
      }
      if (key === "d" || event.key === "ArrowRight") {
        keysRef.current.right = true;
      }
      if (event.code === "Space") {
        event.preventDefault();
        keysRef.current.drift = true;
        setDriftHeld(true);
      }
      if (
        event.code === "ShiftLeft" ||
        event.code === "ShiftRight" ||
        key === "n"
      ) {
        if (runtimeRef.current.phase === "running" && !keysRef.current.nitro) {
          void sendSingleEvent({
            gameId: GAME_ID,
            eventType: "nitro_toggle",
            runId: runIdRef.current,
            valueStr: "on",
            metadata: {
              distance: Math.round(runtimeRef.current.distance),
              nitro: Math.round(runtimeRef.current.nitro),
            },
          });
        }
        keysRef.current.nitro = true;
        setNitroHeld(true);
      }
      if (key === "r") {
        if (!keysRef.current.restart) {
          keysRef.current.restart = true;
          if (restartHoldTimeoutRef.current !== null) {
            window.clearTimeout(restartHoldTimeoutRef.current);
          }
          restartHoldTimeoutRef.current = window.setTimeout(() => {
            if (keysRef.current.restart) {
              restartRun();
            }
            restartHoldTimeoutRef.current = null;
          }, 420);
        }
      }
      if (event.key === "1") chooseChallengeOption(0);
      if (event.key === "2") chooseChallengeOption(1);
      if (event.key === "3") chooseChallengeOption(2);
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "a" || event.key === "ArrowLeft") {
        keysRef.current.left = false;
      }
      if (key === "d" || event.key === "ArrowRight") {
        keysRef.current.right = false;
      }
      if (event.code === "Space") {
        keysRef.current.drift = false;
        setDriftHeld(false);
      }
      if (
        event.code === "ShiftLeft" ||
        event.code === "ShiftRight" ||
        key === "n"
      ) {
        if (runtimeRef.current.phase === "running" && keysRef.current.nitro) {
          void sendSingleEvent({
            gameId: GAME_ID,
            eventType: "nitro_toggle",
            runId: runIdRef.current,
            valueStr: "off",
            metadata: {
              distance: Math.round(runtimeRef.current.distance),
              nitro: Math.round(runtimeRef.current.nitro),
            },
          });
        }
        keysRef.current.nitro = false;
        setNitroHeld(false);
      }
      if (key === "r") {
        keysRef.current.restart = false;
        if (restartHoldTimeoutRef.current !== null) {
          window.clearTimeout(restartHoldTimeoutRef.current);
          restartHoldTimeoutRef.current = null;
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      if (restartHoldTimeoutRef.current !== null) {
        window.clearTimeout(restartHoldTimeoutRef.current);
        restartHoldTimeoutRef.current = null;
      }
    };
  }, [chooseChallengeOption, restartRun]);

  useEffect(() => {
    if (phase !== "running") return;

    const interval = window.setInterval(() => {
      const dt = 1 / 60;
      const runtime = runtimeRef.current;
      const keys = {
        left: keysRef.current.left || touchRef.current.left,
        right: keysRef.current.right || touchRef.current.right,
        drift: keysRef.current.drift || touchRef.current.drift,
        nitro: keysRef.current.nitro || touchRef.current.nitro,
      };

      runtime.timeLeft = Math.max(0, runtime.timeLeft - dt);
      runtime.driftHeld = keys.drift;
      runtime.nitroHeld = keys.nitro;

      const steering = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      const curveAhead = trackCurve(runtime.distance + 86);
      const cornerIntensity = Math.abs(curveAhead);
      const inCorner = cornerIntensity > 0.52;

      runtime.lane += steering * dt * 1.88;

      if (keys.drift) {
        if (inCorner) {
          runtime.speed += dt * 24;
          runtime.nitro = clamp(runtime.nitro + dt * 5.5, 0, 100);
          scoreRef.current += dt * 16;
          runtime.lane *= 0.985;
        } else {
          runtime.speed -= dt * 10;
        }
      }

      if (inCorner && !cornerStateRef.current) {
        if (keys.drift && runtime.speed > 116) {
          const gain = 8 + cornerIntensity * 9;
          runtime.nitro = clamp(runtime.nitro + gain, 0, 100);
          scoreRef.current += 58 + cornerIntensity * 74;
          driftSuccessRef.current += 1;
          setMessageSafe("Clean drift. Nitro recovered.");
          pushFeed(`Drift success (+${Math.round(gain)} nitro)`);
          void sendSingleEvent({
            gameId: GAME_ID,
            eventType: "drift_event",
            runId: runIdRef.current,
            valueNum: 1,
            valueStr: "success",
            metadata: {
              curve: Number(curveAhead.toFixed(2)),
              speed: Math.round(runtime.speed),
            },
          });
        } else {
          runtime.speed -= 24 + cornerIntensity * 30;
          scoreRef.current = Math.max(0, scoreRef.current - 40);
          driftMissRef.current += 1;
          setMessageSafe("Missed drift window. Speed loss.");
          pushFeed("Drift miss");
          void sendSingleEvent({
            gameId: GAME_ID,
            eventType: "drift_event",
            runId: runIdRef.current,
            valueNum: 0,
            valueStr: "miss",
            metadata: {
              curve: Number(curveAhead.toFixed(2)),
              speed: Math.round(runtime.speed),
            },
          });
        }
      }
      cornerStateRef.current = inCorner;

      if (inCorner && keys.drift && runtime.nitro > 1.2) {
        runtime.nitro = clamp(runtime.nitro + dt * 4.4, 0, 100);
        scoreRef.current += dt * 11;
      }

      if (Math.abs(runtime.lane) > 1.28) {
        runtime.speed -= dt * 72;
        runtime.nitro -= dt * 9;
      }

      if (keys.nitro && runtime.nitro > 0.4) {
        const nitroPower = 320 + runtime.nitro * 1.6;
        runtime.speed += dt * nitroPower;
        runtime.nitro -= dt * 26;
        scoreRef.current += dt * 24;
      }

      runtime.speed += (150 - runtime.speed) * dt * 0.36;
      runtime.speed = clamp(runtime.speed, 72, 360);
      runtime.nitro = clamp(runtime.nitro, 0, 100);
      runtime.lane = clamp(runtime.lane, -1.3, 1.3);
      runtime.distance += runtime.speed * dt * 0.2;
      scoreRef.current += runtime.speed * dt * 0.16;

      if (runtime.speed > peakSpeedRef.current) {
        peakSpeedRef.current = runtime.speed;
      }

      for (const actor of trafficRef.current) {
        actor.hitCooldown = Math.max(0, actor.hitCooldown - dt);
        const playerAdvance = runtime.speed * dt * 0.21;
        const trafficAdvance = actor.cruise * dt * 0.16;
        actor.z -= playerAdvance - trafficAdvance;
        if (actor.z < -26) {
          respawnTraffic(trafficRef.current, actor);
        }
        if (
          actor.hitCooldown <= 0 &&
          Math.abs(actor.z) < 2.9 &&
          Math.abs(actor.lane - runtime.lane) < 0.32
        ) {
          actor.hitCooldown = 1.4;
          runtime.speed -= 42;
          runtime.nitro = clamp(runtime.nitro - 13, 0, 100);
          scoreRef.current = Math.max(0, scoreRef.current - 78);
          setMessageSafe("Traffic hit. Recovering traction.");
          pushFeed("Traffic collision");
          void sendSingleEvent({
            gameId: GAME_ID,
            eventType: "collision",
            runId: runIdRef.current,
            valueStr: "traffic",
            metadata: {
              speed: Math.round(runtime.speed),
              distance: Math.round(runtime.distance),
            },
          });
          respawnTraffic(trafficRef.current, actor);
        }
      }

      for (const actor of obstaclesRef.current) {
        actor.hitCooldown = Math.max(0, actor.hitCooldown - dt);
        actor.z -= runtime.speed * dt * 0.2;
        if (actor.z < -24) {
          respawnObstacle(obstaclesRef.current, actor);
        }
        if (
          actor.hitCooldown <= 0 &&
          Math.abs(actor.z) < 2.5 &&
          Math.abs(actor.lane - runtime.lane) < 0.3
        ) {
          actor.hitCooldown = 1.6;
          runtime.speed -= 28;
          runtime.nitro = clamp(runtime.nitro - 10, 0, 100);
          scoreRef.current = Math.max(0, scoreRef.current - 52);
          setMessageSafe("Obstacle impact.");
          pushFeed("Obstacle hit");
          void sendSingleEvent({
            gameId: GAME_ID,
            eventType: "collision",
            runId: runIdRef.current,
            valueStr: actor.type,
            metadata: {
              speed: Math.round(runtime.speed),
              distance: Math.round(runtime.distance),
            },
          });
          respawnObstacle(obstaclesRef.current, actor);
        }
      }

      challengeCooldownRef.current -= dt;
      const activeChallenge = challengeRef.current;
      if (activeChallenge) {
        if (Date.now() > activeChallenge.expiresAt) {
          resolveChallenge(null);
        }
      } else if (challengeCooldownRef.current <= 0) {
        spawnChallenge();
      }

      hudAccumulatorRef.current += dt;
      if (hudAccumulatorRef.current >= 0.09) {
        hudAccumulatorRef.current = 0;
        syncHud();
      }

      if (runtime.timeLeft <= 0) {
        endRun("finished");
      }
    }, 16);

    return () => {
      window.clearInterval(interval);
    };
  }, [
    endRun,
    phase,
    pushFeed,
    resolveChallenge,
    setMessageSafe,
    spawnChallenge,
    syncHud,
  ]);

  const progressText = useMemo(() => {
    if (phase === "menu") return "Ready";
    if (phase === "running") return "Live run";
    return resultLabel || "Run complete";
  }, [phase, resultLabel]);

  return (
    <main className="h-dvh w-full overflow-hidden">
      <div className="relative h-full w-full">
        <Canvas shadows dpr={[1, 1.5]}>
          <RaceScene
            runtimeRef={runtimeRef}
            trafficRef={trafficRef}
            obstaclesRef={obstaclesRef}
            driftHeld={driftHeld}
            nitroHeld={nitroHeld}
            nitro={nitro}
          />
        </Canvas>

        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 p-3 sm:p-4">
          <div className="pointer-events-auto flex items-center justify-between gap-3 overflow-x-auto rounded-2xl border border-cyan-300/45 bg-slate-950/78 px-4 py-3 backdrop-blur-md">
            <p className="whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.11em] text-cyan-100">
              Controls: A/D steer · Space drift · Shift/N nitro · 1/2/3 answer ·
              Hold R restart
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <span className="rounded-lg border border-cyan-200/50 bg-cyan-500/15 px-2 py-1 text-[11px] font-black uppercase text-cyan-100">
                Timer {Math.ceil(timeLeft)}s
              </span>
              <span className="rounded-lg border border-cyan-200/40 bg-slate-900/80 px-2 py-1 text-[11px] font-black uppercase text-slate-100">
                Dist {Math.round(distance)}m
              </span>
              <span className="rounded-lg border border-cyan-200/40 bg-slate-900/80 px-2 py-1 text-[11px] font-black uppercase text-slate-100">
                Speed {Math.round(speed)}
              </span>
              <span className="rounded-lg border border-cyan-200/40 bg-slate-900/80 px-2 py-1 text-[11px] font-black uppercase text-slate-100">
                Nitro {Math.round(nitro)}%
              </span>
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 p-3 sm:p-4">
          <div className="pointer-events-auto rounded-2xl border border-fuchsia-300/35 bg-gradient-to-r from-slate-950/86 via-slate-900/82 to-blue-950/84 px-4 py-3 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-100">
                Race Console · {progressText}
              </p>
              <p className="text-xs font-semibold text-slate-200">
                Score {Math.round(score)} · Lane {lane.toFixed(2)} · {message}
              </p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800/90">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-500 transition-all"
                style={{ width: `${clamp(nitro, 0, 100)}%` }}
              />
            </div>
            {phase === "running" && (
              <fieldset
                className="touch-controls"
                aria-label="Driving controls"
              >
                <HoldButton
                  label="Steer left"
                  onHold={(held) => {
                    touchRef.current.left = held;
                  }}
                >
                  ←
                </HoldButton>
                <HoldButton
                  label="Steer right"
                  onHold={(held) => {
                    touchRef.current.right = held;
                  }}
                >
                  →
                </HoldButton>
                <HoldButton
                  label="Drift"
                  onHold={(held) => {
                    touchRef.current.drift = held;
                    setDriftHeld(held || keysRef.current.drift);
                  }}
                >
                  Drift
                </HoldButton>
                <HoldButton
                  label="Nitro"
                  onHold={(held) => {
                    touchRef.current.nitro = held;
                    setNitroHeld(held || keysRef.current.nitro);
                  }}
                >
                  Nitro
                </HoldButton>
              </fieldset>
            )}
            <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-300">
              Drift: {driftHeld ? "ON" : "OFF"} · Nitro:{" "}
              {nitroHeld ? "BOOSTING" : "READY"}
            </p>
          </div>
        </div>

        {challenge && phase === "running" ? (
          <div className="pointer-events-auto absolute right-3 top-20 z-40 w-[min(88vw,340px)] rounded-2xl border border-amber-300/45 bg-slate-950/88 p-3 backdrop-blur-md sm:right-4 sm:top-24">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-amber-200">
              Sequence Boost
            </p>
            <p className="mt-1 text-base font-bold text-slate-100">
              {challenge.prompt}
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-300">
              Pick fast for bigger nitro gain.
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {challenge.options.map((option, index) => (
                <button
                  key={`${challenge.id}-${option}`}
                  type="button"
                  onClick={() => chooseChallengeOption(index)}
                  className="rounded-lg border border-slate-300/45 bg-slate-900/85 px-2 py-2 text-sm font-black text-slate-100 transition hover:border-cyan-300 hover:text-cyan-100"
                >
                  {index + 1}) {option}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {phase !== "running" ? (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="w-[min(92vw,620px)] rounded-3xl border border-cyan-300/45 bg-slate-950/90 p-6 text-center shadow-2xl">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-200">
                3D Asphalt Drift
              </p>
              <h1 className="mt-2 flex items-center justify-center gap-2 text-3xl font-black uppercase tracking-[0.08em] text-slate-100 sm:text-4xl">
                <Route className="size-8" /> Puzzle Drift Racer
              </h1>
              <p className="mt-3 text-sm font-semibold text-slate-300">
                Build nitro via sequence prediction, drift corners with trails,
                and cover the maximum distance in 60 seconds.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={startRun}
                  className="game-button"
                  type="button"
                >
                  <Play className="mr-1 inline size-4" /> Play
                </button>
                <button
                  onClick={restartRun}
                  className="game-button"
                  type="button"
                >
                  <RefreshCw className="mr-1 inline size-4" /> Restart
                </button>
              </div>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.11em] text-slate-300">
                Hold R to quick-restart
              </p>
              {phase === "ended" ? (
                <p className="mt-2 text-sm font-bold text-cyan-100">
                  {resultLabel} · {Math.round(distance)}m · Score{" "}
                  {Math.round(score)}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
