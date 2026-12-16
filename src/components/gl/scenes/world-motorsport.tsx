import { useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import { CanvasTexture, type Group, SRGBColorSpace } from "three";
import {
  LENGTH,
  LIP,
  RAMPS,
  type Sprint,
  STRIP,
} from "@/lib/data/world-motorsport";
import { SportCoupe } from "./sport-coupe";

function launchSurface() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#222d35";
  ctx.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 10) {
    ctx.fillStyle = "#56616b";
    ctx.fillRect(0, y, 256, 2);
  }
  for (const x of [0, 236]) {
    ctx.fillStyle = "#f6a743";
    ctx.fillRect(x, 0, 20, 512);
    ctx.fillStyle = "#221c18";
    for (let y = 0; y < 512; y += 52) ctx.fillRect(x, y, 20, 24);
  }
  ctx.lineWidth = 35;
  for (let y = 64; y < 500; y += 136) {
    ctx.strokeStyle = "#9dfff3";
    ctx.beginPath();
    ctx.moveTo(54, y + 62);
    ctx.lineTo(128, y);
    ctx.lineTo(202, y + 62);
    ctx.stroke();
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function JumpRamps() {
  const map = useMemo(launchSurface, []);
  useEffect(() => () => map?.dispose(), [map]);
  return RAMPS.map(({ x, z, yaw }) => (
    <group key={z} position={[x, 0.19, z]} rotation={[0, yaw, 0]}>
      <group
        position={[0, LIP / 2, -LENGTH / 2]}
        rotation={[-Math.atan2(LIP, LENGTH), 0, 0]}
      >
        <mesh position={[0, -0.048, 0]} castShadow>
          <boxGeometry args={[1.24, 0.09, Math.hypot(LIP, LENGTH)]} />
          <meshStandardMaterial color="#273441" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, Math.PI]}>
          <planeGeometry args={[1.24, Math.hypot(LIP, LENGTH)]} />
          <meshBasicMaterial map={map} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, LIP * 0.39, -0.15]}>
        <boxGeometry args={[1.22, LIP * 0.8, 0.3]} />
        <meshStandardMaterial color="#28323a" />
      </mesh>
    </group>
  ));
}

export function DragStrip({
  pose,
  night,
}: {
  pose: RefObject<{ sprint: Sprint | null }>;
  night: boolean;
}) {
  const rival = useRef<Group>(null);
  const wheels = useRef<Group>(null);
  const lights = useRef<Group>(null);
  useFrame(() => {
    const race = pose.current.sprint;
    if (!race) return;
    if (rival.current) rival.current.position.z = STRIP.start - race.rival;
    for (const wheel of wheels.current?.children ?? [])
      wheel.rotation.x = race.rival / (0.215 * 0.76);
    for (const [i, lamp] of lights.current?.children.entries() ?? [])
      lamp.visible = i === Math.min(3, Math.floor(3 + race.clock));
  });
  return (
    <>
      <group
        ref={rival}
        scale={0.76}
        position={[-STRIP.lane, 0.505, STRIP.start]}
        rotation={[0, Math.PI, 0]}
      >
        <SportCoupe wheels={wheels} night={night} paintColor="#ee5428" />
      </group>
      <group position={[0, 0.203, STRIP.finish]}>
        {Array.from({ length: 16 }, (_, i) => (
          <mesh
            key={(i - 7.5) * 0.18}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[(i - 7.5) * 0.18, 0, 0]}
          >
            <planeGeometry args={[0.18, 0.45]} />
            <meshBasicMaterial color={i % 2 ? "#fff" : "#171a1b"} />
          </mesh>
        ))}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 1.58, 0.96, 0]}>
            <boxGeometry args={[0.08, 1.92, 0.12]} />
            <meshBasicMaterial color="#87efd4" toneMapped={false} />
          </mesh>
        ))}
        <mesh position={[0, 1.94, 0]}>
          <boxGeometry args={[3.24, 0.085, 0.12]} />
          <meshBasicMaterial color="#87efd4" toneMapped={false} />
        </mesh>
      </group>
      <group position={[1.62, 0.19, STRIP.start - 2.9]}>
        <mesh position={[0, 0.76, 0]}>
          <boxGeometry args={[0.07, 1.52, 0.07]} />
          <meshStandardMaterial color="#354151" />
        </mesh>
        <mesh position={[0, 1.29, 0]}>
          <boxGeometry args={[0.32, 1.08, 0.16]} />
          <meshStandardMaterial color="#161b22" />
        </mesh>
        <group ref={lights}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0, 1.68 - i * 0.26, 0.09]}>
              <sphereGeometry args={[0.099, 14, 10]} />
              <meshBasicMaterial
                color={i === 3 ? "#53ffc3" : "#ff5a36"}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      </group>
    </>
  );
}
