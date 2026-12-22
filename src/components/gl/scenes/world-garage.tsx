"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  Color,
  type InstancedMesh,
  Object3D,
  SRGBColorSpace,
} from "three";

type Part = [
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  color: string,
];

const frame = "#202c32",
  trim = "#61727a",
  orange = "#e45329",
  mint = "#92ffe8";
const casing: Part[] = [
  [0, 0.149, 0, 6.94, 0.065, 5.99, frame],
  [0, 1.54, -2.91, 6.99, 2.75, 0.18, frame],
  [0, 2.97, 0, 7, 0.2, 6, frame],
  [0, 2.84, 2.83, 6.96, 0.65, 0.28, frame],
  [0, 1.44, -2.794, 6.75, 0.073, 0.052, trim],
];
const lamps: Part[] = [
  [0, 2.515, 2.84, 6.8, 0.045, 0.22, mint],
  [0, 2.65, -2.775, 6.44, 0.044, 0.062, "#fdf0ca"],
  [0, 0.235, -2.78, 6.6, 0.044, 0.062, mint],
];
// Repeat hardware through instancing to keep render cost low away from the bay.
for (const side of [-1, 1]) {
  casing.push(
    [side * 3.4, 1.53, 0, 0.17, 2.77, 5.83, frame],
    [side * 3.23, 1.43, 2.78, 0.39, 2.57, 0.42, trim],
    [side * 3.23, 0.56, 2.78, 0.44, 0.8, 0.45, orange],
    [side * 2.85, 0.565, -1.61, 0.64, 0.75, 1.43, orange],
    [side * 2.85, 0.955, -1.61, 0.69, 0.066, 1.49, trim],
    [side * 2.03, 1.55, -2.73, 0.072, 2.57, 0.16, trim],
    [side * 2.2, 3.14, -1.95, 1.65, 0.24, 1.3, trim],
  );
  // The side facing the approach gets the same detail as the open bay.
  // Keep the rails and metal cladding within the existing wall footprint.
  for (let n = 0; n < 24; n++) {
    casing.push([
      side * 3.492,
      1.38,
      -2.76 + n * 0.236,
      0.046,
      2.42,
      0.041,
      "#49565b",
    ]);
  }
  casing.push(
    [side * 3.502, 0.38, 0, 0.051, 0.36, 5.75, "#172126"],
    [side * 3.475, 2.91, 0, 0.13, 0.12, 6.07, trim],
    [side * 2.994, 1.39, 2.69, 0.072, 2.18, 0.28, frame],
    [side * 2.994, 2.45, 0.4, 0.097, 0.1, 4.85, trim],
    [side * 2.97, 0.35, 2.93, 0.081, 0.31, 0.11, "#f8b449"],
    [side * 2.85, 1.46, -1.63, 0.056, 0.88, 1.48, "#101a20"],
    [side * 2.8, 1.96, -1.63, 0.28, 0.094, 1.53, trim],
  );
  for (let i = 0; i < 7; i++) {
    const z = -2.19 + i * 0.18,
      length = 0.52 - i * 0.041;
    casing.push(
      [side * 2.797, 1.79 - length * 0.5, z, 0.04, length, 0.039, "#c4cfce"],
      [
        side * 2.797,
        1.79 - length,
        z,
        0.059,
        0.13,
        0.067,
        i < 4 ? orange : "#258e84",
      ],
    );
  }
  lamps.push([side * 2.704, 1.902, -1.63, 0.061, 0.024, 1.42, "#fff4d2"]);
  for (const y of [0.36, 0.525, 0.69, 0.855]) {
    casing.push([side * 3.23, y, 3.01, 0.429, 0.042, 0.024, "#2b2d2f"]);
  }
  for (const z of [-2.52, -0.9, 0.75, 2.46]) {
    casing.push([side * 3.27, 1.55, z, 0.17, 2.62, 0.105, trim]);
    lamps.push([side * 3.167, 1.48, z, 0.042, 1.78, 0.056, "#bce8f7"]);
  }
  for (const y of [0.375, 0.49, 0.605, 0.72, 0.835]) {
    casing.push([side * 2.524, y, -1.61, 0.018, 0.019, 1.29, frame]);
  }
  for (const z of [-2.36, -2, -1.64]) {
    casing.push([side * 2.2, 3.27, z, 1.42, 0.019, 0.14, frame]);
  }
  lamps.push(
    [side * 3.095, 1.72, 2.998, 0.061, 1.46, 0.019, mint],
    [side * 1.22, 2.85, 0, 0.17, 0.05, 4.63, "#e9fcff"],
    [side * 3.29, 0.58, 3.012, 0.31, 0.065, 0.012, "#ffbe50"],
    [side * 3.49, 2.69, 0, 0.021, 0.068, 5.82, mint],
  );
}
for (const z of [-1.66, 0, 1.66]) {
  casing.push([0, 2.81, z, 6.56, 0.09, 0.072, trim]);
}

// Stacked shutter blades, threshold channels and the recessed floor drain.
for (let i = 0; i < 7; i++)
  casing.push([0, 2.44 + i * 0.05, 2.63, 5.94, 0.035, 0.13, trim]);
for (const z of [3.19, 7.13]) {
  casing.push([0, 0.19, z, 6.76, 0.009, 0.135, "#1f2b30"]);
  for (let x = -3.3; x < 3.3; x += 0.092)
    casing.push([x, 0.196, z, 0.027, 0.007, 0.122, trim]);
}
function Parts({ items, lit = false }: { items: Part[]; lit?: boolean }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const transform = new Object3D(),
      color = new Color();
    for (const [i, [x, y, z, w, h, d, paint]] of items.entries()) {
      transform.position.set(x, y, z);
      transform.scale.set(w, h, d);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, color.set(paint));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, items.length]}
      receiveShadow={!lit}
    >
      <boxGeometry />
      {lit ? (
        <meshBasicMaterial toneMapped={false} />
      ) : (
        <meshStandardMaterial metalness={0.32} roughness={0.54} />
      )}
    </instancedMesh>
  );
}

function forecourtTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const falloff = ctx.createLinearGradient(0, 0, 0, 640);
  falloff.addColorStop(0, "#313c42");
  falloff.addColorStop(0.18, "#697274");
  falloff.addColorStop(1, "#777b7b");
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, 1024, 640);
  for (const x of [44, 915]) {
    ctx.fillStyle = "#e8b047";
    for (let y = 68; y < 600; y += 58) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 62, y - 30);
      ctx.lineTo(x + 62, y + 2);
      ctx.lineTo(x, y + 32);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#394247";
  for (const x of [125, 375, 649, 899]) ctx.fillRect(x, 0, 2, 640);
  for (const y of [166, 352, 535]) ctx.fillRect(0, y, 1024, 2);
  for (const x of [438, 585]) {
    for (let i = -18; i < 19; i += 3) {
      ctx.strokeStyle = "rgba(16,20,23,.087)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + i, 0);
      ctx.bezierCurveTo(x + i, 380, x + i, 469, x + 143 + i, 640);
      ctx.stroke();
    }
  }
  // A single concrete grain pass also breaks up the freshly painted edges.
  const pixels = ctx.getImageData(0, 0, 1024, 640);
  let seed = 1973;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grit = (seed / 4294967296 - 0.5) * 31;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += grit;
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function bayTexture(road: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = road ? 1024 : 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = road ? "#49565d" : "#10191f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (road) {
    ctx.strokeStyle = "#344249";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 1024; i += 128) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
    }
    ctx.fillStyle = "#f9bc66";
    for (let x = 18; x < 1024; x += 51) {
      ctx.beginPath();
      ctx.moveTo(x, 984);
      ctx.lineTo(x + 25, 984);
      ctx.lineTo(x + 7, 1024);
      ctx.lineTo(x - 18, 1024);
      ctx.fill();
    }
    ctx.strokeStyle = "#a3fcdf";
    ctx.lineWidth = 6;
    ctx.strokeRect(320, 238, 384, 548);
    for (const y of [836, 905]) {
      ctx.beginPath();
      ctx.moveTo(456, y + 38);
      ctx.lineTo(512, y);
      ctx.lineTo(568, y + 38);
      ctx.lineWidth = 19;
      ctx.stroke();
    }
    ctx.fillStyle = "#273238";
    for (const x of [411, 588]) {
      ctx.fillRect(x, 304, 25, 405);
    }
    ctx.font = "bold 103px sans-serif";
    ctx.fillStyle = "#abbcc1";
    ctx.textAlign = "center";
    ctx.fillText("01", 512, 213);
  } else {
    ctx.fillStyle = mint;
    for (const offset of [43, 897]) {
      for (let i = 0; i < 3; i++) {
        const x = offset + i * 32;
        ctx.beginPath();
        ctx.moveTo(x, 28);
        ctx.lineTo(x + 21, 28);
        ctx.lineTo(x, 99);
        ctx.lineTo(x - 21, 99);
        ctx.fill();
      }
    }
    ctx.fillStyle = "#eaf4f7";
    ctx.font = "bold 82px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("AKXOST   /   GARAGE", 512, 93, 720);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function WorldGarage({ night }: { night: boolean }) {
  const apron = useMemo(forecourtTexture, []);
  const sign = useMemo(() => bayTexture(false), []);
  const pad = useMemo(() => bayTexture(true), []);
  useEffect(
    () => () => {
      apron?.dispose();
      sign?.dispose();
      pad?.dispose();
    },
    [apron, sign, pad],
  );
  return (
    <group>
      <mesh
        position={[0, 0.184, 5.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[6.94, 4.44]} />
        <meshStandardMaterial
          map={apron}
          bumpMap={apron}
          bumpScale={0.006}
          roughness={0.74}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            position={[side * 2.64, 0.186, 5.2]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[0.084, 4.37]} />
            <meshStandardMaterial color="#ffbb4d" />
          </mesh>
          {[3.95, 4.84, 5.73].map((z) => (
            <mesh
              key={z}
              position={[side * 0.4, 0.187, z]}
              rotation={[-Math.PI / 2, 0, -side * 0.44]}
            >
              <planeGeometry args={[0.935, 0.123]} />
              <meshBasicMaterial color="#b5ece8" />
            </mesh>
          ))}
        </group>
      ))}
      <Parts items={casing} />
      <Parts items={lamps} lit />
      <mesh position={[0, 2.837, 2.978]}>
        <planeGeometry args={[5.25, 0.592]} />
        <meshBasicMaterial map={sign} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.96, -2.808]}>
        <planeGeometry args={[3.86, 0.51]} />
        <meshBasicMaterial map={sign} toneMapped={false} />
      </mesh>
      <mesh
        position={[0, 0.19, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[6.64, 5.98]} />
        <meshStandardMaterial
          map={pad}
          roughness={0.4}
          emissiveMap={pad}
          emissive="#ffffff"
          emissiveIntensity={night ? 0.42 : 0.1}
        />
      </mesh>
    </group>
  );
}
