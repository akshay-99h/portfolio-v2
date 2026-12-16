import { RoundedBox } from "@react-three/drei";
import { type RefObject, useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  type Group,
  MixOperation,
} from "three";
import { useWorldSky } from "./developer-landscape";

export const WHEELS = [-0.538, 0.538].flatMap((x) =>
  [-0.775, 0.775].map((z) => ({ x, z })),
);

// Build a continuous skin from transverse sections, running tail to nose.
type Section = [z: number, width: number, base: number, top: number];
function skin(sections: Section[], glass = false) {
  const vertices: number[] = [];
  const indices: number[] = [];
  const stride = 12;
  for (const [i, [z, width, base, top]] of sections.entries()) {
    const w = width / 2;
    const h = top - base;
    const shoulder = glass ? 0.74 : 0.93;
    const side = [
      [w * 0.84, base],
      [w * 0.98, base + h * 0.1],
      [w, base + h * 0.53],
      [w * shoulder, top - h * 0.14],
      [w * (shoulder - 0.11), top],
      [w * 0.4, top + 0.008],
    ];
    for (const [x, y] of side) vertices.push(x, y, z);
    for (const [x, y] of side.reverse()) vertices.push(-x, y, z);
    if (i === 0) continue;
    for (let j = 0; j < stride; j++) {
      const a = (i - 1) * stride + j;
      const b = (i - 1) * stride + ((j + 1) % stride);
      indices.push(a, b, a + stride, b, b + stride, a + stride);
    }
  }
  const end = (sections.length - 1) * stride;
  for (let i = 1; i < stride - 1; i++) {
    indices.push(0, i + 1, i, end, end + i, end + i + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function coupePanels() {
  return {
    shell: skin([
      [-1.245, 0.96, -0.245, 0.05],
      [-1.195, 1.15, -0.307, 0.09],
      [-1.03, 1.21, -0.32, 0.107],
      [-0.79, 1.23, -0.32, 0.12],
      [-0.59, 1.18, -0.32, 0.093],
      [-0.32, 1.12, -0.31, 0.06],
      [0.26, 1.1, -0.31, 0.055],
      [0.62, 1.17, -0.32, 0.048],
      [0.79, 1.185, -0.315, 0.041],
      [0.98, 1.155, -0.32, 0.001],
      [1.19, 1.04, -0.3, -0.062],
      [1.26, 0.82, -0.245, -0.109],
    ]),
    windows: skin(
      [
        [-0.96, 0.86, 0.081, 0.108],
        [-0.74, 0.95, 0.073, 0.176],
        [-0.46, 0.976, 0.062, 0.259],
        [-0.31, 0.992, 0.057, 0.286],
        [0.08, 0.98, 0.049, 0.291],
        [0.22, 0.978, 0.042, 0.269],
        [0.61, 0.93, 0.019, 0.11],
        [0.71, 0.875, 0.015, 0.05],
      ],
      true,
    ),
    roof: skin(
      [
        [-0.465, 0.59, 0.245, 0.273],
        [-0.32, 0.706, 0.27, 0.302],
        [0.074, 0.71, 0.27, 0.306],
        [0.215, 0.62, 0.251, 0.28],
      ],
      true,
    ),
  };
}

function lightMask() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(0.36, "#ffffff75");
  gradient.addColorStop(1, "#ffffff00");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

function plateTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#161922";
  ctx.fillRect(0, 0, 256, 72);
  ctx.fillStyle = "#fafafa";
  ctx.font = "bold 49px monospace";
  ctx.textAlign = "center";
  ctx.fillText("AKXOST", 128, 54);
  return new CanvasTexture(canvas);
}

function Wheel({ x, z }: { x: number; z: number }) {
  const offset = Math.sign(x);
  return (
    <group position={[x, -0.195, z]} rotation-order="YXZ">
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.215, 0.215, 0.185, 36]} />
        <meshStandardMaterial color="#111317" roughness={0.86} />
      </mesh>
      <group
        position={[offset * 0.095, 0, 0]}
        rotation={[0, (offset * Math.PI) / 2, 0]}
      >
        <mesh>
          <torusGeometry args={[0.159, 0.012, 8, 40]} />
          <meshStandardMaterial
            color="#b3bac3"
            metalness={0.85}
            roughness={0.21}
          />
        </mesh>
        <mesh>
          <circleGeometry args={[0.14, 32]} />
          <meshStandardMaterial color="#41454b" metalness={0.72} />
        </mesh>
        {[0, 1, 2, 3, 4].map((spoke) => (
          <mesh
            key={spoke}
            rotation={[0, 0, (spoke * Math.PI) / 5]}
            position={[0, 0, 0.009]}
          >
            <boxGeometry args={[0.021, 0.31, 0.015]} />
            <meshStandardMaterial
              color="#cad5e1"
              metalness={0.88}
              roughness={0.25}
            />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.021]}>
          <circleGeometry args={[0.04, 16]} />
          <meshStandardMaterial color="#2a303b" metalness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

export function SportCoupe({
  wheels,
  night,
  paintColor = "#bbcbd9",
}: {
  wheels: RefObject<Group | null>;
  paintColor?: string;
  night: boolean;
}) {
  const sky = useWorldSky(night);
  const halo = useMemo(lightMask, []);
  const plate = useMemo(plateTexture, []);
  useEffect(
    () => () => {
      halo?.dispose();
      plate?.dispose();
    },
    [halo, plate],
  );
  const paint = (
    <meshPhongMaterial
      color={paintColor}
      specular="#fff"
      shininess={92}
      envMap={sky}
      combine={MixOperation}
      reflectivity={night ? 0.43 : 0.29}
    />
  );
  const panels = useMemo(coupePanels, []);
  useEffect(
    () => () => {
      for (const panel of Object.values(panels)) panel.dispose();
    },
    [panels],
  );
  return (
    <>
      <mesh geometry={panels.shell} castShadow receiveShadow>
        {paint}
      </mesh>
      <mesh geometry={panels.windows} castShadow>
        <meshPhongMaterial
          color="#06121b"
          specular="#c4eeff"
          shininess={120}
          envMap={sky}
          combine={MixOperation}
          reflectivity={night ? 0.55 : 0.22}
        />
      </mesh>
      <mesh geometry={panels.roof} castShadow>
        {paint}
      </mesh>
      <RoundedBox
        args={[1.08, 0.088, 0.07]}
        radius={0.03}
        smoothness={2}
        position={[0, -0.028, -1.23]}
      >
        <meshStandardMaterial color="#080b11" roughness={0.28} />
      </RoundedBox>
      <mesh position={[0, -0.016, -1.267]}>
        <boxGeometry args={[0.987, 0.013, 0.008]} />
        <meshBasicMaterial color="#ff1834" toneMapped={false} />
      </mesh>
      <RoundedBox
        args={[0.98, 0.145, 0.14]}
        radius={0.038}
        smoothness={2}
        position={[0, -0.259, -1.19]}
      >
        <meshStandardMaterial color="#10151a" roughness={0.38} />
      </RoundedBox>
      <mesh position={[0, -0.141, -1.252]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.22, 0.065]} />
        <meshBasicMaterial map={plate} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.092, -1.183]} rotation={[-0.14, 0, 0]}>
        <boxGeometry args={[1.092, 0.021, 0.084]} />
        <meshStandardMaterial color="#171921" roughness={0.36} />
      </mesh>
      <mesh position={[0, -0.227, 1.242]}>
        <boxGeometry args={[0.87, 0.105, 0.055]} />
        <meshStandardMaterial color="#13181c" roughness={0.35} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            position={[side * 0.365, -0.031, -1.29]}
            rotation={[0, Math.PI, 0]}
          >
            <planeGeometry args={[0.74, 0.25]} />
            <meshBasicMaterial
              map={halo}
              color="#ff0d1b"
              transparent
              opacity={night ? 0.93 : 0.64}
              blending={AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh
            position={[side * 0.365, -0.397, -1.43]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[0.93, 1.47]} />
            <meshBasicMaterial
              map={halo}
              color="#ff1b13"
              transparent
              opacity={night ? 0.6 : 0.25}
              blending={AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[side * 0.367, -0.036, -1.266]}>
            <boxGeometry args={[0.254, 0.029, 0.011]} />
            <meshBasicMaterial color="#ff283b" toneMapped={false} />
          </mesh>
          <mesh position={[side * 0.367, -0.035, -1.273]}>
            <boxGeometry args={[0.24, 0.009, 0.004]} />
            <meshBasicMaterial color="#ffad95" toneMapped={false} />
          </mesh>
          <mesh
            position={[side * 0.413, -0.092, 1.204]}
            rotation={[0, side * 0.36, 0]}
          >
            <boxGeometry args={[0.23, 0.032, 0.033]} />
            <meshBasicMaterial color="#dfffff" toneMapped={false} />
          </mesh>
          <mesh position={[side * 0.359, -0.255, -1.261]}>
            <torusGeometry args={[0.044, 0.009, 8, 20]} />
            <meshStandardMaterial
              color="#c7cbd4"
              metalness={0.95}
              roughness={0.26}
            />
          </mesh>
          <mesh position={[side * 0.562, -0.289, 0]} castShadow>
            <boxGeometry args={[0.07, 0.054, 1.12]} />
            <meshStandardMaterial color="#11161c" />
          </mesh>
          <RoundedBox
            args={[0.158, 0.061, 0.095]}
            radius={0.028}
            smoothness={2}
            position={[side * 0.55, 0.117, 0.344]}
          >
            {paint}
          </RoundedBox>
          <mesh
            position={[side * 0.452, 0.153, -0.317]}
            rotation={[0, 0, side * 0.355]}
          >
            <boxGeometry args={[0.033, 0.236, 0.065]} />
            <meshStandardMaterial color="#11161c" metalness={0.76} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.399, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.05, 3.48]} />
        <meshBasicMaterial
          map={halo}
          color="#000"
          transparent
          opacity={0.97}
          depthWrite={false}
        />
      </mesh>
      <group ref={wheels}>
        {WHEELS.map(({ x, z }) => (
          <Wheel key={`${x}:${z}`} x={x} z={z} />
        ))}
      </group>
    </>
  );
}
