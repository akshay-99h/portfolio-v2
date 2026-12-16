"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import {
  AdditiveBlending,
  DoubleSide,
  type Group,
  IcosahedronGeometry,
  RingGeometry,
  Vector3,
} from "three";
import { type VehicleMesh, VehicleParts } from "./vehicle-mesh";

const IVORY = "#f3ede4",
  VERMILION = "#df452a",
  RAIL = "#183542";

function lighthouse(m: VehicleMesh) {
  const drum = (
    base: number,
    top: number,
    width: number,
    end: number,
    color: string,
  ) => {
    m.rod([0, base, 0], [0, top, 0], width, color, end, "body", 32);
  };
  drum(0, 0.29, 1.25, 1.23, "#76838a");
  drum(0.29, 0.38, 1.24, 1.16, RAIL);
  const radius = (y: number) => 1.14 - 0.048 * y;
  for (let j = 0; j < 5; j++) {
    const y = 0.38 + j * 1.41;
    drum(y, y + 1.41, radius(y), radius(y + 1.41), j % 2 ? VERMILION : IVORY);
    for (let k = 0; k < 4; k++) {
      const a = (Math.PI / 2) * k + ((j % 2) * Math.PI) / 4;
      const r = radius(y + 0.68);
      const u = Math.cos(a),
        v = Math.sin(a);
      if (j === 0 && !k) continue;
      m.rod(
        [r * u, y + 0.68, r * v],
        [(r + 0.055) * u, y + 0.68, (r + 0.055) * v],
        0.19,
        RAIL,
        0.19,
        "body",
        16,
      );
      m.rod(
        [(r + 0.055) * u, y + 0.68, (r + 0.055) * v],
        [(r + 0.065) * u, y + 0.68, (r + 0.065) * v],
        0.14,
        "#ffdd95",
        0.14,
        "lamp",
        16,
      );
    }
  }
  m.box([0.135, 1.34, 0.721], [1.076, 0.68, 0], RAIL);
  m.box([0.136, 1.19, 0.572], [1.092, 0.6, 0], "#99512d");
  m.box([0.164, 0.117, 0.91], [1.16, 1.35, 0], RAIL);
  m.sphere([0.046, 0.046, 0.046], [1.187, 0.624, 0.179], "#f6c477");
  drum(7.43, 7.82, 0.772, 1.24, IVORY);
  drum(7.82, 7.93, 1.32, 1.32, RAIL);
  drum(7.93, 8.25, 0.724, 0.724, VERMILION);
  drum(8.25, 8.32, 0.749, 0.749, RAIL);
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8,
      b = a + Math.PI / 8;
    const u = Math.cos(a),
      v = Math.sin(a);
    m.rod([1.28 * u, 7.93, 1.28 * v], [1.28 * u, 8.55, 1.28 * v], 0.024, RAIL);
    for (const y of [8.24, 8.55])
      m.rod(
        [1.28 * u, y, 1.28 * v],
        [1.28 * Math.cos(b), y, 1.28 * Math.sin(b)],
        0.025,
        RAIL,
      );
    if (k % 2 === 0)
      m.rod(
        [0.672 * u, 8.31, 0.672 * v],
        [0.672 * u, 9.32, 0.672 * v],
        0.034,
        RAIL,
      );
  }
  for (let k = 0; k < 8; k++) {
    const y = 8.36 + k * 0.121;
    const r = 0.42 + Math.sin((k * Math.PI) / 7) * 0.086;
    m.rod(
      [0, y, 0],
      [0, y + 0.109, 0],
      r,
      k % 2 ? "#ffefb7" : "#fffcea",
      r - 0.03,
      "lamp",
      24,
    );
  }
  drum(9.31, 9.4, 0.854, 0.854, RAIL);
  drum(9.4, 9.78, 0.854, 0.218, VERMILION);
  drum(9.78, 9.92, 0.214, 0.214, RAIL);
  drum(9.92, 10.56, 0.05, 0.018, RAIL);
  m.sphere([0.08, 0.08, 0.08], [0, 10.54, 0], "#ff402c", "lamp");
}

function coast(m: VehicleMesh) {
  const boulder = (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    paint: string,
    detail = 0,
  ) => {
    m.add(
      new IcosahedronGeometry(1, detail)
        .rotateY(x * 2)
        .rotateZ(z * 0.81)
        .scale(r, h, 0.84 * r)
        .translate(x, y, z),
      paint,
    );
  };
  const rocks = ["#695d55", "#766f68", "#676c6e", "#9b826a", "#756759"];
  for (let k = 0; k < 80; k++) {
    const a = (k * Math.PI) / 40;
    const curve = (n: number) => Math.sign(n) * Math.abs(n) ** 0.54;
    const x = curve(Math.cos(a)) * 14.89,
      z = curve(Math.sin(a)) * 11.91;
    if (x > 0 && Math.abs(z) < 3.5) continue;
    const r = 0.76 + 0.37 * Math.sin(k * 3.8);
    boulder(x, -0.018, z, r, 0.76 * r + 0.17, rocks[k % rocks.length], 1);
    boulder(
      x * 0.963,
      0.04,
      z * 0.939,
      r * 0.73,
      r * 0.59,
      rocks[(k + 1) % rocks.length],
    );
  }
  // Coastal pines fork and lean inland, with broken layers of foliage.
  const pines = [
    [-11, 6, 1.26],
    [-8, 8, 0.95],
    [-12, -5, 1],
    [-6, -9, 1.19],
    [1, 9, 0.84],
    [4, 8, 1.1],
    [6, -8, 1.25],
    [9, -7, 0.8],
    [11, 6, 0.79],
  ];
  for (const [x, z, s] of pines) {
    const trunk = "#734d38";
    m.rod(
      [x, 0.16, z],
      [x + 0.18 * s, 1.47 * s, z],
      0.213 * s,
      trunk,
      0.124 * s,
    );
    m.rod(
      [x + 0.18 * s, 1.47 * s, z],
      [x + 0.42 * s, 3.19 * s, z],
      0.132 * s,
      trunk,
      0.058 * s,
    );
    for (let j = 0; j < 6; j++) {
      const a = x + j * 2.4;
      const y = s * (1.72 + j * 0.31);
      const u = x + s * (0.38 + Math.cos(a) * (1.06 - j * 0.16)),
        v = z + s * Math.sin(a) * (1.04 - j * 0.16);
      m.rod(
        [x + s * 0.31, y - s * 0.25, z],
        [u, y, v],
        0.074 * s,
        trunk,
        0.039 * s,
      );
      boulder(
        u,
        y + 0.19 * s,
        v,
        s * (1.01 - j * 0.04),
        s * 0.53,
        ["#1a5946", "#216447", "#35784b", "#52894a", "#68974b", "#749e52"][j],
        1,
      );
    }
    boulder(x, 0.124, z, 1.36, 0.5, "#506635", 1);
    boulder(x + 0.74, 0.25, z - 0.13, 0.836, 0.568, "#688044", 1);
    for (let k = 0; k < 15; k++) {
      const a = k * 2.4;
      const u = x + 1.42 * Math.cos(a),
        v = z + 0.98 * Math.sin(a);
      m.rod(
        [u, 0.153, v],
        [u + 0.12, 0.489 + 0.11 * Math.sin(a), v - 0.095],
        0.1,
        k % 3 ? "#9ca653" : "#f3a847",
        0.006,
        "body",
        4,
      );
    }
  }
}

function footpath(m: VehicleMesh) {
  m.add(
    new RingGeometry(1.19, 3.11, 54)
      .rotateX(-Math.PI / 2)
      .translate(-6, 0.185, 0),
    "#cca67b",
  );
  for (let j = 0; j < 30; j++) {
    const a = (j * Math.PI) / 15;
    m.box(
      [0.61, 0.034, 0.194],
      [-6 + 3.055 * Math.sin(a), 0.179, 3.055 * Math.cos(a)],
      j % 2 ? "#dbc7b5" : "#c8b19f",
      [0, a, 0],
    );
  }
  for (let j = 0; j < 14; j++) {
    m.box(
      [0.52, 0.025, 1.64],
      [-3 + j * 0.57, 0.18, 0],
      j % 2 ? "#c2a688" : "#b39876",
    );
  }
}

// Soft rotating sector with a tapered fade, without a shadow-map spotlight.
function Beacon() {
  const shaft = useRef<Group>(null);
  const point = useRef(new Vector3());
  useFrame(({ clock, camera, invalidate }) => {
    if (!shaft.current) return;
    shaft.current.rotation.y = clock.elapsedTime * 0.58;
    shaft.current.getWorldPosition(point.current);
    if (camera.position.distanceToSquared(point.current) < 48 * 48)
      invalidate();
  });
  return (
    <group ref={shaft} position={[0, 8.81, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[10, 0, 0]}>
        <cylinderGeometry args={[0.278, 2.69, 20, 32, 1, true]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          side={DoubleSide}
          vertexShader={`varying float axial;
        void main(){
          axial=uv.y;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`}
          fragmentShader={`varying float axial;
        void main(){
          gl_FragColor=vec4(1.,.87,.56,.19*axial*axial);
          #include <colorspace_fragment>
        }`}
        />
      </mesh>
    </group>
  );
}

export function WorldCape({ night }: { night: boolean }) {
  return (
    <group>
      <VehicleParts build={coast} />
      <VehicleParts build={footpath} ground />
      <group position={[-6, 0.16, 0]}>
        <VehicleParts build={lighthouse} />
        {night && <Beacon />}
      </group>
    </group>
  );
}
