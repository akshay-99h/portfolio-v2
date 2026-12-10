"use client";

import { useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import { CanvasTexture, type MeshBasicMaterial, SRGBColorSpace } from "three";
import {
  BLOCKS,
  CHANNELS,
  CIRCUIT_TILES,
  canConnectCircuit,
  EXIT,
  type GroundArcadeState,
  type GroundTile,
  PATTERNS,
  PULSE_BEAT,
  PULSE_START,
  PULSE_TILES,
  RELAYS,
} from "@/lib/data/world-arcade";
import type { WorldPose } from "./developer-world";
import { NeonSign } from "./east-bank";

function GroundText({
  text,
  x,
  z,
  width,
  height = 0.44,
}: {
  text: string;
  x: number;
  z: number;
  width: number;
  height?: number;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.height = 108;
    canvas.width = Math.max(108, Math.ceil((108 * width) / height));
    const context = canvas.getContext("2d");
    if (!context) return undefined;
    context.fillStyle = "#fff7e5";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "700 74px Arial, sans-serif";
    context.fillText(text, canvas.width / 2, 60, canvas.width - 8);
    const image = new CanvasTexture(canvas);
    image.colorSpace = SRGBColorSpace;
    image.anisotropy = 4;
    return image;
  }, [width, height, text]);
  useEffect(() => () => texture?.dispose(), [texture]);
  if (!texture) return null;
  return (
    <mesh position={[x, 0.254, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

function GroundPlate({
  tile,
  width,
  color,
  light,
  onChoose,
}: {
  tile: GroundTile;
  width: number;
  color: string;
  light?: string;
  onChoose: (tile: GroundTile) => void;
}) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: The same ground plate activates when a keyboard- or joystick-driven rover crosses it.
    <group
      position={[tile.x, 0.16, tile.z]}
      onClick={(event) => {
        if (event.delta > 5) return;
        event.stopPropagation();
        onChoose(tile);
      }}
    >
      <mesh receiveShadow position={[0, 0.024, 0]}>
        <boxGeometry args={[width, 0.048, width]} />
        <meshStandardMaterial color={color} metalness={0.12} roughness={0.64} />
      </mesh>
      {light && (
        <mesh position={[0, 0.054, width * 0.435]}>
          <boxGeometry args={[width * 0.8, 0.014, 0.042]} />
          <meshBasicMaterial color={light} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

function PulsePads({
  state,
  choose,
}: {
  state: GroundArcadeState;
  choose: (tile: GroundTile) => void;
}) {
  const signals = useRef<Array<MeshBasicMaterial | null>>([]);
  useFrame(() => {
    const pulse = state.pulse;
    const time = performance.now() - pulse.since;
    const channel =
      pulse.phase === "show" &&
      time >= 0 &&
      time % PULSE_BEAT < PULSE_BEAT * 0.73
        ? PATTERNS[pulse.round][Math.floor(time / PULSE_BEAT)]
        : undefined;
    for (const [index, material] of signals.current.entries()) {
      if (material) material.opacity = index === channel ? 0.82 : 0.155;
    }
  });
  return (
    <>
      {PULSE_TILES.map((tile) => {
        const channel = CHANNELS[tile.index];
        return (
          <group key={tile.index}>
            <GroundPlate
              tile={tile}
              width={1.61}
              color="#35485b"
              light={channel.color}
              onChoose={choose}
            />
            <mesh
              position={[tile.x, 0.231, tile.z]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[1.48, 1.48]} />
              <meshBasicMaterial
                ref={(material) => {
                  signals.current[tile.index] = material;
                }}
                color={channel.color}
                opacity={0.155}
                transparent
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            <GroundText
              text={channel.mark}
              x={tile.x}
              z={tile.z}
              width={0.84}
              height={0.85}
            />
          </group>
        );
      })}
      <GroundPlate
        tile={PULSE_START}
        width={1.5}
        color="#3e6f74"
        light="#8ef0da"
        onChoose={choose}
      />
      <GroundText
        text="Show lights"
        x={PULSE_START.x}
        z={PULSE_START.z}
        width={1.34}
        height={0.33}
      />
    </>
  );
}

export function GroundArcade({
  state,
  pose,
  onChoose,
}: {
  state: GroundArcadeState;
  pose: RefObject<WorldPose>;
  onChoose: (tile: GroundTile) => void;
}) {
  function choose(tile: GroundTile) {
    if (pose.current.mode === "roam" && pose.current.vehicle === "rover")
      onChoose(tile);
  }
  return (
    <group name="Arcade court">
      <mesh position={[13.43, 0.171, -14.23]} receiveShadow>
        <boxGeometry args={[6.07, 0.028, 6.05]} />
        <meshStandardMaterial color="#233a42" />
      </mesh>
      <mesh position={[18.96, 0.171, -12.61]} receiveShadow>
        <boxGeometry args={[3.65, 0.028, 5.96]} />
        <meshStandardMaterial color="#263b46" />
      </mesh>
      <NeonSign
        at={[13.42, 0.68, -17.54]}
        title="CIRCUIT RUN"
        width={3.24}
        color="#8ff1df"
      />
      <NeonSign
        at={[18.97, 0.67, -15.74]}
        title="PULSE SEQUENCE"
        width={3.26}
        color="#ffd390"
      />
      <GroundText text="Connect 3 relays" x={13.3} z={-10.68} width={2.75} />
      {CIRCUIT_TILES.map((tile) => {
        const index = tile.index;
        const connected = state.trail.includes(index);
        const available = canConnectCircuit(state.trail, index);
        const blocked = BLOCKS.has(index);
        const relay = RELAYS.includes(index);
        const color = connected ? "#497d67" : blocked ? "#252e3b" : "#465d6a";
        const light = connected
          ? "#a7efce"
          : available
            ? "#7bded1"
            : relay
              ? "#ecbf80"
              : undefined;
        const mark =
          index === 0
            ? "Start"
            : index === EXIT
              ? "Exit"
              : relay
                ? "◆"
                : blocked
                  ? "×"
                  : undefined;
        return (
          <group key={index}>
            <GroundPlate
              tile={tile}
              width={1.08}
              color={color}
              light={light}
              onChoose={choose}
            />
            {mark && (
              <GroundText text={mark} x={tile.x} z={tile.z} width={0.74} />
            )}
          </group>
        );
      })}
      <PulsePads state={state} choose={choose} />
    </group>
  );
}
