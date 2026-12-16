"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  type ArrowDirection,
  type BoardBlock,
  createPuzzle,
  isBlocked,
} from "./puzzle";

export type { ArrowDirection } from "./puzzle";

export type PuzzleAttempt = {
  blockId: string;
  direction: ArrowDirection;
  success: boolean;
  reason: "blocked" | "already_removed" | null;
  remainingBlocks: number;
  solvedBlocks: number;
};

export type PuzzleSnapshot = {
  totalBlocks: number;
  remainingBlocks: number;
  solvedBlocks: number;
  completed: boolean;
};

type RotationSignal = {
  yaw: number;
  pitch: number;
};

type IceCoreSceneProps = {
  puzzleSeed: number;
  interactionLocked?: boolean;
  className?: string;
  onAttempt?: (attempt: PuzzleAttempt) => void;
  onSnapshot?: (snapshot: PuzzleSnapshot) => void;
  onRotate?: (rotation: RotationSignal) => void;
  onPuzzleComplete?: (snapshot: PuzzleSnapshot) => void;
};

type BlockRuntime = {
  id: string;
  x: number;
  y: number;
  z: number;
  direction: ArrowDirection;
  mesh: THREE.Group;
  cubeMaterial: THREE.MeshStandardMaterial;
  arrowMaterial: THREE.MeshStandardMaterial;
  state: "active" | "removing" | "removed";
  removeStartedAt: number;
  basePosition: THREE.Vector3;
};

const GRID_STEP = 0.64;
const BLOCK_SIZE = 0.4;
const REMOVE_DURATION_MS = 480;
const DRAG_THRESHOLD_PX = 6;

const DIRECTION_VECTORS: Record<ArrowDirection, THREE.Vector3> = {
  xp: new THREE.Vector3(1, 0, 0),
  xn: new THREE.Vector3(-1, 0, 0),
  yp: new THREE.Vector3(0, 1, 0),
  yn: new THREE.Vector3(0, -1, 0),
  zp: new THREE.Vector3(0, 0, 1),
  zn: new THREE.Vector3(0, 0, -1),
};

const DIRECTION_COLORS: Record<ArrowDirection, number> = {
  xp: 0xf5f5f5,
  xn: 0xe5e7eb,
  yp: 0xd4d4d8,
  yn: 0xa1a1aa,
  zp: 0x71717a,
  zn: 0x52525b,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function createArrowMesh(
  direction: ArrowDirection,
  material: THREE.MeshStandardMaterial,
  stemGeometry: THREE.CylinderGeometry,
  headGeometry: THREE.ConeGeometry,
): THREE.Group {
  const group = new THREE.Group();

  const stem = new THREE.Mesh(stemGeometry, material);
  stem.position.y = 0.11;
  group.add(stem);

  const head = new THREE.Mesh(headGeometry, material);
  head.position.y = 0.29;
  group.add(head);

  const target = DIRECTION_VECTORS[direction].clone().normalize();
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), target);
  group.position.y = 0.03;

  return group;
}

function disposeMaterial(material: THREE.Material): void {
  material.dispose();
}

const directionLabels: Record<ArrowDirection, string> = {
  xp: "→",
  xn: "←",
  yp: "↑",
  yn: "↓",
  zp: "Toward you",
  zn: "Away from you",
};

const spokenDirections: Record<ArrowDirection, string> = {
  xp: "right",
  xn: "left",
  yp: "up",
  yn: "down",
  zp: "toward you",
  zn: "away from you",
};

function FlatBoard({
  puzzleSeed,
  interactionLocked,
  onAttempt,
  onSnapshot,
  onPuzzleComplete,
}: IceCoreSceneProps) {
  const [blocks, setBlocks] = useState<BoardBlock[]>(() =>
    createPuzzle(puzzleSeed).map((block) => ({ ...block, state: "active" })),
  );
  const active = blocks.filter((block) => block.state === "active");
  const [message, setMessage] = useState("");

  useEffect(() => {
    onSnapshot?.({
      totalBlocks: blocks.length,
      remainingBlocks: active.length,
      solvedBlocks: blocks.length - active.length,
      completed: active.length === 0,
    });
  }, [active.length, blocks.length, onSnapshot]);

  function attempt(block: BoardBlock) {
    const blocked = isBlocked(block, blocks);
    const remaining = active.length - Number(!blocked);
    const snapshot = {
      totalBlocks: blocks.length,
      remainingBlocks: remaining,
      solvedBlocks: blocks.length - remaining,
      completed: remaining === 0,
    };
    setMessage(
      blocked
        ? "Another block is in that arrow’s path."
        : `${block.id} cleared.`,
    );
    if (!blocked)
      setBlocks((previous) =>
        previous.map((item) =>
          item.id === block.id ? { ...item, state: "removed" } : item,
        ),
      );
    onAttempt?.({
      blockId: block.id,
      direction: block.direction,
      success: !blocked,
      reason: blocked ? "blocked" : null,
      remainingBlocks: remaining,
      solvedBlocks: snapshot.solvedBlocks,
    });
    if (snapshot.completed) onPuzzleComplete?.(snapshot);
  }

  return (
    <section className="grid-board" aria-label="Arrow block grid">
      <p>Choose a block with a clear path in the direction of its arrow.</p>
      {[1, 0, -1].map((depth) => (
        <div className="grid-board-layer" key={depth}>
          <h2>
            {depth === 1
              ? "Front layer"
              : depth === 0
                ? "Middle layer"
                : "Back layer"}
          </h2>
          <div className="grid-board-cells">
            {[1, 0, -1].flatMap((y) =>
              [-1, 0, 1].map((x) => {
                const block = active.find(
                  (item) => item.x === x && item.y === y && item.z === depth,
                );
                const cell = `${x}:${y}`;
                return block ? (
                  <button
                    key={cell}
                    className="game-button"
                    type="button"
                    disabled={interactionLocked}
                    aria-label={`Eject ${block.id} ${spokenDirections[block.direction]}`}
                    onClick={() => attempt(block)}
                  >
                    {directionLabels[block.direction]}
                  </button>
                ) : (
                  <span key={cell} aria-hidden="true" />
                );
              }),
            )}
          </div>
        </div>
      ))}
      <output>{message}</output>
    </section>
  );
}

export function IceCoreScene({
  puzzleSeed,
  interactionLocked = false,
  className,
  onAttempt,
  onSnapshot,
  onRotate,
  onPuzzleComplete,
}: IceCoreSceneProps) {
  const [useGrid, setUseGrid] = useState(false);
  const [started, setStarted] = useState(false);
  const hostRef = useRef<HTMLFieldSetElement | null>(null);
  const interactionLockedRef = useRef(interactionLocked);
  const callbackRef = useRef({
    onAttempt,
    onSnapshot,
    onRotate,
    onPuzzleComplete,
  });

  useEffect(() => {
    interactionLockedRef.current = interactionLocked;
  }, [interactionLocked]);

  useEffect(() => {
    callbackRef.current = {
      onAttempt,
      onSnapshot,
      onRotate,
      onPuzzleComplete,
    };
  }, [onAttempt, onPuzzleComplete, onRotate, onSnapshot]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || useGrid) {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120);
    camera.position.set(0, 0, 4.9);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setUseGrid(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambient);

    const keyLight = new THREE.PointLight(0xffffff, 2.2, 14);
    keyLight.position.set(2.8, 1.8, 3.2);
    scene.add(keyLight);

    const accent = new THREE.PointLight(0xd4d4d8, 1.7, 13);
    accent.position.set(-2.7, -1.7, 3.1);
    scene.add(accent);

    const fill = new THREE.DirectionalLight(0xe4e4e7, 0.58);
    fill.position.set(0.4, 2.5, 2);
    scene.add(fill);

    const world = new THREE.Group();
    scene.add(world);

    const puzzle = createPuzzle(puzzleSeed);
    const blocks: BlockRuntime[] = [];
    const pickables: THREE.Object3D[] = [];

    const cubeGeometry = new THREE.BoxGeometry(
      BLOCK_SIZE,
      BLOCK_SIZE,
      BLOCK_SIZE,
    );
    const frameGeometry = new THREE.EdgesGeometry(cubeGeometry);
    const frameMaterial = new THREE.LineBasicMaterial({
      color: 0x0f0f12,
      transparent: true,
      opacity: 0.65,
    });
    const arrowStemGeometry = new THREE.CylinderGeometry(0.034, 0.034, 0.2, 8);
    const arrowHeadGeometry = new THREE.ConeGeometry(0.095, 0.19, 8);

    for (const blockSeed of puzzle) {
      const baseColor = DIRECTION_COLORS[blockSeed.direction];
      const cubeMaterial = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.32,
        metalness: 0.26,
        emissive: new THREE.Color(baseColor).multiplyScalar(0.08),
        emissiveIntensity: 0.9,
      });

      const arrowMaterial = new THREE.MeshStandardMaterial({
        color: 0xf7f9ff,
        roughness: 0.12,
        metalness: 0.7,
        emissive: new THREE.Color(baseColor).multiplyScalar(0.15),
        emissiveIntensity: 0.8,
      });

      const cubeMesh = new THREE.Mesh(cubeGeometry, cubeMaterial);
      const frame = new THREE.LineSegments(frameGeometry, frameMaterial);
      cubeMesh.add(frame);

      const arrowMesh = createArrowMesh(
        blockSeed.direction,
        arrowMaterial,
        arrowStemGeometry,
        arrowHeadGeometry,
      );
      cubeMesh.add(arrowMesh);

      const group = new THREE.Group();
      const position = new THREE.Vector3(
        blockSeed.x * GRID_STEP,
        blockSeed.y * GRID_STEP,
        blockSeed.z * GRID_STEP,
      );

      group.position.copy(position);
      group.add(cubeMesh);
      group.userData.blockId = blockSeed.id;
      cubeMesh.userData.blockId = blockSeed.id;
      world.add(group);

      pickables.push(cubeMesh);
      blocks.push({
        id: blockSeed.id,
        x: blockSeed.x,
        y: blockSeed.y,
        z: blockSeed.z,
        direction: blockSeed.direction,
        mesh: group,
        cubeMaterial,
        arrowMaterial,
        state: "active",
        removeStartedAt: 0,
        basePosition: position,
      });
    }

    const starGeometry = new THREE.BufferGeometry();
    const starCount = 180;
    const starPositions = new Float32Array(starCount * 3);
    for (let index = 0; index < starCount; index += 1) {
      const radius = 2.8 + Math.random() * 1.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[index * 3 + 1] = radius * Math.cos(phi);
      starPositions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    starGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(starPositions, 3),
    );
    const starMaterial = new THREE.PointsMaterial({
      color: 0xd4d4d8,
      size: 0.02,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragRef = {
      active: false,
      moved: 0,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      startedAt: 0,
    };

    let yaw = 0.68;
    let pitch = -0.34;
    let completed = false;
    let lastSnapshotKey = "";
    let lastRotateEmitAt = 0;

    const clock = new THREE.Clock();

    const emitSnapshot = () => {
      const remaining = blocks.filter(
        (block) => block.state === "active",
      ).length;
      const total = blocks.length;
      const solved = total - remaining;
      const snapshot: PuzzleSnapshot = {
        totalBlocks: total,
        remainingBlocks: remaining,
        solvedBlocks: solved,
        completed: remaining === 0,
      };

      const snapshotKey = `${total}:${remaining}:${solved}`;
      if (snapshotKey !== lastSnapshotKey) {
        lastSnapshotKey = snapshotKey;
        callbackRef.current.onSnapshot?.(snapshot);
      }

      if (snapshot.completed && !completed) {
        completed = true;
        callbackRef.current.onPuzzleComplete?.(snapshot);
      }

      return snapshot;
    };

    const attemptBlock = (blockId: string) => {
      const block = blocks.find((candidate) => candidate.id === blockId);
      if (!block || block.state !== "active") {
        const snapshot = emitSnapshot();
        callbackRef.current.onAttempt?.({
          blockId,
          direction: block?.direction ?? "xp",
          success: false,
          reason: "already_removed",
          remainingBlocks: snapshot.remainingBlocks,
          solvedBlocks: snapshot.solvedBlocks,
        });
        return;
      }

      if (isBlocked(block, blocks)) {
        const snapshot = emitSnapshot();
        callbackRef.current.onAttempt?.({
          blockId,
          direction: block.direction,
          success: false,
          reason: "blocked",
          remainingBlocks: snapshot.remainingBlocks,
          solvedBlocks: snapshot.solvedBlocks,
        });
        return;
      }

      setStarted(true);
      block.state = "removing";
      block.removeStartedAt = performance.now();
      const snapshot = emitSnapshot();
      callbackRef.current.onAttempt?.({
        blockId,
        direction: block.direction,
        success: true,
        reason: null,
        remainingBlocks: snapshot.remainingBlocks,
        solvedBlocks: snapshot.solvedBlocks,
      });
    };

    const updateSize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    const setPointerFromClient = (clientX: number, clientY: number): void => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickBlockAt = (clientX: number, clientY: number) => {
      setPointerFromClient(clientX, clientY);
      raycaster.setFromCamera(pointer, camera);
      const intersections = raycaster.intersectObjects(pickables, false);
      const hit = intersections.find(
        (intersection) =>
          typeof intersection.object.userData.blockId === "string",
      );

      if (!hit) {
        return;
      }

      const blockId = hit.object.userData.blockId as string;
      attemptBlock(blockId);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (
        !event.isPrimary ||
        event.button !== 0 ||
        interactionLockedRef.current
      ) {
        return;
      }

      dragRef.active = true;
      dragRef.moved = 0;
      dragRef.startX = event.clientX;
      dragRef.startY = event.clientY;
      dragRef.lastX = event.clientX;
      dragRef.lastY = event.clientY;
      dragRef.startedAt = performance.now();
      renderer.domElement.setPointerCapture(event.pointerId);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!event.isPrimary || !dragRef.active || interactionLockedRef.current) {
        return;
      }

      const deltaX = event.clientX - dragRef.lastX;
      const deltaY = event.clientY - dragRef.lastY;
      dragRef.lastX = event.clientX;
      dragRef.lastY = event.clientY;
      dragRef.moved += Math.abs(deltaX) + Math.abs(deltaY);

      yaw += deltaX * 0.0082;
      pitch = clamp(pitch + deltaY * 0.0082, -1.2, 1.2);

      const now = performance.now();
      if (now - lastRotateEmitAt > 320) {
        lastRotateEmitAt = now;
        callbackRef.current.onRotate?.({
          yaw: Number(yaw.toFixed(2)),
          pitch: Number(pitch.toFixed(2)),
        });
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!event.isPrimary || !dragRef.active) {
        return;
      }

      dragRef.active = false;
      renderer.domElement.releasePointerCapture(event.pointerId);

      if (interactionLockedRef.current) {
        return;
      }

      const elapsed = performance.now() - dragRef.startedAt;
      const moved = dragRef.moved;
      if (moved < DRAG_THRESHOLD_PX && elapsed < 420) {
        pickBlockAt(event.clientX, event.clientY);
      }
    };

    const onPointerCancel = (event: PointerEvent) => {
      if (event.isPrimary) dragRef.active = false;
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerCancel);

    let resizeObserver: ResizeObserver | null = null;
    const resizeHandler = () => {
      updateSize();
    };

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updateSize);
      resizeObserver.observe(host);
    } else {
      window.addEventListener("resize", resizeHandler);
    }

    emitSnapshot();
    updateSize();

    renderer.setAnimationLoop(() => {
      const elapsed = clock.getElapsedTime();
      const now = performance.now();

      world.rotation.y = yaw;
      world.rotation.x = pitch;
      stars.rotation.y = -elapsed * 0.03;

      for (let index = 0; index < blocks.length; index += 1) {
        const block = blocks[index] as BlockRuntime;
        if (block.state === "removed") {
          continue;
        }

        if (block.state === "removing") {
          const progress = clamp(
            (now - block.removeStartedAt) / REMOVE_DURATION_MS,
            0,
            1,
          );
          const eased = 1 - (1 - progress) ** 3;
          const direction = DIRECTION_VECTORS[block.direction];
          block.mesh.position
            .copy(block.basePosition)
            .addScaledVector(direction, eased * 2.3);
          block.mesh.scale.setScalar(1 - eased * 0.72);
          block.mesh.rotation.x += 0.055;
          block.mesh.rotation.y += 0.034;
          block.cubeMaterial.opacity = 1 - progress;
          block.cubeMaterial.transparent = true;
          block.arrowMaterial.opacity = 1 - progress;
          block.arrowMaterial.transparent = true;

          if (progress >= 1) {
            block.state = "removed";
            block.mesh.visible = false;
            emitSnapshot();
          }
          continue;
        }

        const bob = Math.sin(elapsed * 2.2 + index * 0.7) * 0.03;
        block.mesh.position.set(
          block.basePosition.x,
          block.basePosition.y + bob,
          block.basePosition.z,
        );
        block.mesh.rotation.x = Math.sin(elapsed * 1.2 + index) * 0.02;
        block.mesh.rotation.y = Math.cos(elapsed * 1.1 + index) * 0.03;
      }

      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);

      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerCancel);

      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener("resize", resizeHandler);
      }

      if (host.contains(renderer.domElement)) {
        host.removeChild(renderer.domElement);
      }

      for (const block of blocks) {
        disposeMaterial(block.cubeMaterial);
        disposeMaterial(block.arrowMaterial);
      }

      cubeGeometry.dispose();
      frameGeometry.dispose();
      frameMaterial.dispose();
      arrowStemGeometry.dispose();
      arrowHeadGeometry.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
      renderer.dispose();
      scene.clear();
    };
  }, [puzzleSeed, useGrid]);

  if (useGrid)
    return (
      <FlatBoard
        puzzleSeed={puzzleSeed}
        interactionLocked={interactionLocked}
        onAttempt={onAttempt}
        onSnapshot={onSnapshot}
        onPuzzleComplete={onPuzzleComplete}
      />
    );

  return (
    <fieldset
      className={["scene-shell", className].filter(Boolean).join(" ")}
      ref={hostRef}
      aria-label="3D arrow block puzzle"
    >
      {!started && (
        <button
          type="button"
          className="game-button grid-view-toggle"
          onClick={() => setUseGrid(true)}
        >
          Use grid view
        </button>
      )}
      <div className="scene-overlay scene-overlay__top">
        <span>ROTATE TO READ PATHS</span>
        <span>DRAG TO ORBIT</span>
      </div>
      <div className="scene-overlay scene-overlay__bottom">
        <span>TAP BLOCKS TO EJECT</span>
        <span>ARROW DIRECTION MUST BE CLEAR</span>
      </div>
    </fieldset>
  );
}
