"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  type Group,
  SRGBColorSpace,
  Vector3,
} from "three";

import { NIGHT_MARKET } from "@/lib/data/developer-world";

type Position = [number, number, number];

const TEAL = "#80ffeb";
const CORAL = "#ff86a0";
const GOLD = "#ffd18f";

function NeonPool({
  at,
  size,
  color,
  strength,
}: {
  at: Position;
  size: [number, number];
  color: string;
  strength: number;
}) {
  const uniforms = useMemo(
    () => ({
      tint: { value: new Color(color) },
      strength: { value: strength },
    }),
    [color, strength],
  );
  return (
    <mesh position={at} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={size} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
          varying vec2 positionOnPlane;
          void main() {
            positionOnPlane = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 tint;
          uniform float strength;
          varying vec2 positionOnPlane;
          void main() {
            float radius = length((positionOnPlane - .5) * 2.);
            float fade = 1. - smoothstep(.04, 1., radius);
            gl_FragColor = vec4(tint, strength * fade * fade);
            #include <colorspace_fragment>
          }
        `}
        blending={AdditiveBlending}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

export function NeonSign({
  at,
  title,
  color,
  width,
  yaw = 0,
}: {
  at: Position;
  title: string;
  color: string;
  width: number;
  yaw?: number;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const [texture, setTexture] = useState<CanvasTexture>();
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 224;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const wash = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    wash.addColorStop(0, "#202f46");
    wash.addColorStop(1, "#121d2e");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.strokeRect(16, 17, 736, 190);
    ctx.fillStyle = color;
    ctx.fillRect(32, 39, 8, 146);
    ctx.fillRect(728, 39, 8, 146);
    ctx.font = '800 82px "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 384, 115, 644);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff9eb";
    ctx.globalAlpha = 0.78;
    ctx.fillText(title, 384, 115, 644);

    const sign = new CanvasTexture(canvas);
    sign.colorSpace = SRGBColorSpace;
    sign.anisotropy = 2;
    setTexture(sign);
    invalidate();
    return () => sign.dispose();
  }, [color, invalidate, title]);

  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <mesh>
        <boxGeometry args={[width * 1.035, width * 0.31, 0.1]} />
        <meshStandardMaterial color="#25384d" roughness={0.52} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[0, 0, side * 0.052]}
          rotation={[0, side < 0 ? Math.PI : 0, 0]}
        >
          <planeGeometry args={[width, (width * 224) / 768]} />
          <meshBasicMaterial
            color={texture ? "#ffffff" : color}
            key={texture ? "lettering" : "panel"}
            map={texture}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

const TAXI_ROUTE = new CatmullRomCurve3(
  [
    [37.1, -1.36],
    [40, -1.36],
    [45, -1.36],
    [50, -1.36],
    [52.7, -1.32],
    [53.4, -0.25],
    [52.7, 0.88],
    [49.7, 0.88],
    [44.7, 0.88],
    [39.7, 0.88],
    [37.1, 0.88],
    [36.5, -0.25],
  ].map(([x, z]) => new Vector3(x, 1.06, z)),
  true,
  "centripetal",
);

function HoverTraffic() {
  const fleet = useRef<Array<Group | null>>([]);
  const point = useMemo(() => new Vector3(), []);
  const heading = useMemo(() => new Vector3(), []);
  useFrame(({ camera, clock, invalidate }) => {
    const elapsed = clock.elapsedTime;
    for (const [index, cab] of fleet.current.entries()) {
      if (!cab) continue;
      const progress = (elapsed * 0.063 + index * 0.25) % 1;
      TAXI_ROUTE.getPointAt(progress, point);
      TAXI_ROUTE.getTangentAt(progress, heading);
      cab.position.set(
        point.x,
        point.y + 0.055 * Math.sin(elapsed * 3 + index),
        point.z,
      );
      cab.rotation.y = Math.atan2(heading.x, heading.z);
    }
    if (Math.hypot(camera.position.x - 44, camera.position.z + 1) < 33)
      invalidate();
  });

  return (
    <group name="waterfront traffic">
      {[GOLD, TEAL, CORAL, "#c4daff"].map((color, index) => (
        <group
          key={color}
          ref={(cab) => {
            fleet.current[index] = cab;
          }}
        >
          <mesh>
            <boxGeometry args={[0.52, 0.15, 0.97]} />
            <meshStandardMaterial
              color={color}
              roughness={0.43}
              metalness={0.33}
            />
          </mesh>
          <mesh position={[0, 0.125, -0.04]}>
            <boxGeometry args={[0.42, 0.17, 0.47]} />
            <meshStandardMaterial
              color="#284152"
              roughness={0.23}
              metalness={0.42}
            />
          </mesh>
          <mesh position={[0, 0.025, 0.49]}>
            <boxGeometry args={[0.39, 0.035, 0.021]} />
            <meshBasicMaterial color="#fff5d9" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.023, -0.49]}>
            <boxGeometry args={[0.36, 0.043, 0.022]} />
            <meshBasicMaterial color="#ff6c7e" toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.087, 0]}>
            <boxGeometry args={[0.39, 0.025, 0.82]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          <NeonPool
            at={[0, -0.85, 0]}
            size={[1.15, 1.65]}
            color={color}
            strength={0.56}
          />
        </group>
      ))}
    </group>
  );
}

function Market() {
  return (
    <group position={[NIGHT_MARKET.x, 0.16, NIGHT_MARKET.z]}>
      <mesh position={[0, 0.055, 0]}>
        <boxGeometry args={[2.65, 0.11, 2.05]} />
        <meshStandardMaterial color="#546376" roughness={0.84} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.6, 0, -0.1]}>
          <mesh position={[0, 0.52, 0]}>
            <boxGeometry args={[0.96, 0.86, 0.9]} />
            <meshStandardMaterial color="#5d5266" />
          </mesh>
          <mesh position={[0, 1.29, 0.22]} rotation={[-0.14, 0, 0]}>
            <boxGeometry args={[1.12, 0.09, 1.46]} />
            <meshStandardMaterial color={side < 0 ? "#bb5b73" : "#487883"} />
          </mesh>
          <mesh position={[0, 0.77, 0.467]}>
            <planeGeometry args={[0.74, 0.22]} />
            <meshBasicMaterial
              color={side < 0 ? GOLD : TEAL}
              toneMapped={false}
              side={DoubleSide}
            />
          </mesh>
          <mesh position={[0, 0.965, 0.51]}>
            <boxGeometry args={[1.04, 0.078, 0.38]} />
            <meshStandardMaterial color="#aeb7c3" />
          </mesh>
        </group>
      ))}
      <NeonSign
        at={[0, 1.77, 0.6]}
        title="NIGHT MARKET"
        color={CORAL}
        width={2.7}
        yaw={0.16}
      />
      <NeonPool
        at={[0.5, 0.079, 1]}
        size={[3.7, 2.7]}
        color={CORAL}
        strength={0.66}
      />
    </group>
  );
}

export function EastBank() {
  return (
    <group name="East Bank after dark">
      <HoverTraffic />
      <Market />
      <NeonSign
        at={[45.48, 2.89, -8.69]}
        title="GLASSWORKS"
        color={TEAL}
        width={3.75}
        yaw={0.12}
      />
      <NeonSign
        at={[51.19, 2.27, -6.94]}
        title="WATERFRONT TAXI"
        color={GOLD}
        width={3.72}
      />
      <NeonSign
        at={[37.54, 2.9, -6.94]}
        title="EAST BANK"
        color={TEAL}
        width={2.7}
        yaw={0.16}
      />
      <NeonSign
        at={[46.03, 1.29, -7.49]}
        title="SIGNAL RELAY"
        color={CORAL}
        width={1.66}
        yaw={0.42}
      />
      <NeonPool
        at={[42.15, 0.215, -4.52]}
        size={[4, 4.3]}
        color={CORAL}
        strength={0.43}
      />
      <NeonPool
        at={[45.19, 0.214, -7.63]}
        size={[4.9, 3.1]}
        color={TEAL}
        strength={0.46}
      />
      <NeonPool
        at={[49.7, 0.211, -2.65]}
        size={[4.9, 4.1]}
        color={GOLD}
        strength={0.46}
      />
      <pointLight
        position={[41.85, 2.28, -4.02]}
        color={CORAL}
        intensity={13}
        distance={6}
      />
      <pointLight
        position={[46.1, 2.8, -7.2]}
        color={TEAL}
        intensity={18}
        distance={7.2}
      />
    </group>
  );
}
