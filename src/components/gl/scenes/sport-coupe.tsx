import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  type Group,
  MixOperation,
} from "three";
import { DEFAULT_VEHICLE, type VehicleSpec } from "@/lib/data/garage";
import { useWorldSky } from "./developer-landscape";

export const WHEELS = [-0.538, 0.538].flatMap((x) =>
  [-0.775, 0.775].map((z) => ({ x, z })),
);

// Build a continuous skin from transverse sections, running tail to nose.
type Section = [z: number, width: number, base: number, top: number];
const DOOR_REAR = -0.315;
const DOOR_FRONT = 0.35;
const RING_SIZE = 12;

function skin(sections: Section[], glass = false) {
  // Insert matching cross sections at the door jambs. The paintwork and
  // window then meet the fixed shell precisely when the hinge is shut.
  for (const cut of [DOOR_REAR, DOOR_FRONT]) {
    const i = sections.findIndex(([z]) => z >= cut);
    if (i <= 0 || sections[i][0] === cut) continue;
    const a = sections[i - 1],
      b = sections[i];
    const t = (cut - a[0]) / (b[0] - a[0]);
    const at = (k: number) => a[k] + (b[k] - a[k]) * t;
    sections.splice(i, 0, [cut, at(1), at(2), at(3)]);
  }
  const vertices: number[] = [];
  const indices: number[] = [];
  const stride = RING_SIZE;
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

// Move only the negative-X side of the ring. Preserve its original normals so
// reflections run continuously over the shut door. The open car's windscreen
// stays on the chassis.
function detachDoor(panel: BufferGeometry, glass = false) {
  const indices = panel.getIndex();
  if (!indices) throw new Error("Vehicle panels require indexed geometry");
  const position = panel.getAttribute("position");
  const fixed: number[] = [],
    moving: number[] = [];
  const onDoor = (i: number) => {
    const k = i % RING_SIZE;
    const z = position.getZ(i);
    return (
      k >= (glass ? 7 : 6) &&
      k <= (glass ? 11 : 10) &&
      z >= DOOR_REAR - 1e-5 &&
      z <= DOOR_FRONT + 1e-5
    );
  };
  for (let i = 0; i < indices.count; i += 3) {
    const a = indices.getX(i),
      b = indices.getX(i + 1),
      c = indices.getX(i + 2);
    const into = onDoor(a) && onDoor(b) && onDoor(c) ? moving : fixed;
    into.push(a, b, c);
  }
  const door = panel.clone();
  door.setIndex(moving);
  panel.setIndex(fixed);
  return door;
}

// All three vehicles share the same axle spacing and wheel radius. Their
// collision footprints remain stable while the player edits the body.
export function coupePanels(body: VehicleSpec["body"] = "coupe") {
  if (body === "pickup")
    return {
      shell: skin([
        [-1.245, 1.08, -0.244, 0.13],
        [-1.18, 1.19, -0.29, 0.16],
        [-0.77, 1.21, -0.285, 0.17],
        [-0.46, 1.16, -0.28, 0.16],
        [0.32, 1.16, -0.28, 0.18],
        [0.8, 1.195, -0.28, 0.17],
        [1.15, 1.14, -0.28, 0.13],
        [1.25, 1.05, -0.26, 0.07],
      ]),
      windows: skin(
        [
          [-0.41, 1.04, 0.105, 0.49],
          [-0.38, 1.08, 0.11, 0.518],
          [0.25, 1.06, 0.14, 0.52],
          [0.51, 1.01, 0.15, 0.24],
          [0.55, 0.98, 0.14, 0.165],
        ],
        true,
      ),
      roof: skin([
        [-0.445, 0.86, 0.455, 0.525],
        [-0.38, 0.91, 0.5, 0.55],
        [0.24, 0.9, 0.5, 0.55],
        [0.286, 0.84, 0.477, 0.527],
      ]),
    };
  if (body === "speedster")
    return {
      shell: skin([
        [-1.245, 0.99, -0.255, 0.03],
        [-1.2, 1.17, -0.31, 0.075],
        [-0.82, 1.23, -0.312, 0.098],
        [-0.54, 1.21, -0.31, 0.075],
        [-0.38, 1.17, -0.31, 0.024],
        [0.32, 1.135, -0.31, 0.016],
        [0.75, 1.2, -0.306, 0.008],
        [0.98, 1.2, -0.31, -0.02],
        [1.17, 1.045, -0.307, -0.07],
        [1.275, 0.77, -0.273, -0.133],
      ]),
      windows: skin([
        [0.09, 0.89, 0.23, 0.25],
        [0.126, 0.94, 0.204, 0.245],
        [0.34, 1.01, 0.055, 0.098],
        [0.454, 1.04, -0.025, 0.028],
      ]),
      // The open car has a wing instead of a roof.
      roof: skin([
        [-1.245, 1.26, 0.245, 0.266],
        [-1.18, 1.27, 0.247, 0.282],
        [-1.065, 1.225, 0.239, 0.26],
      ]),
    };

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

function hingedPanels(body: VehicleSpec["body"]) {
  const panels = coupePanels(body);
  return {
    ...panels,
    doorShell: detachDoor(panels.shell),
    doorWindow: body === "speedster" ? null : detachDoor(panels.windows, true),
  };
}

function PickupDetails() {
  return (
    <>
      {/* Slatted tonneau, grab bar and a row of high-mounted running lamps. */}
      <mesh position={[0, 0.18, -0.83]}>
        <boxGeometry args={[0.97, 0.032, 0.765]} />
        <meshStandardMaterial color="#131c21" roughness={0.6} />
      </mesh>
      {[-1.12, -1.02, -0.92, -0.82, -0.72, -0.62].map((z) => (
        <mesh key={z} position={[0, 0.197, z]}>
          <boxGeometry args={[0.95, 0.006, 0.013]} />
          <meshStandardMaterial color="#475257" />
        </mesh>
      ))}
      <mesh position={[0, 0.56, 0.22]}>
        <boxGeometry args={[0.76, 0.079, 0.067]} />
        <meshStandardMaterial color="#14171e" />
      </mesh>
      <mesh position={[0, 0.575, 0.255]}>
        <boxGeometry args={[0.7, 0.03, 0.009]} />
        <meshBasicMaterial color="#fff2b2" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.495, -0.449]}>
        <boxGeometry args={[0.39, 0.025, 0.012]} />
        <meshBasicMaterial color="#ff3928" toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.023, 1.252]}>
        <boxGeometry args={[0.987, 0.18, 0.032]} />
        <meshStandardMaterial color="#111419" />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            position={[side * 0.437, 0.32, -0.355]}
            rotation={[0, 0, side * 0.285]}
          >
            <boxGeometry args={[0.058, 0.39, 0.095]} />
            <meshStandardMaterial color="#152029" />
          </mesh>
          {side > 0 && (
            <mesh
              position={[side * 0.44, 0.329, 0.012]}
              rotation={[0, 0, side * 0.29]}
            >
              <boxGeometry args={[0.03, 0.388, 0.051]} />
              <meshStandardMaterial color="#0f1315" />
            </mesh>
          )}
          <mesh position={[side * 0.493, 0.21, -0.832]}>
            <boxGeometry args={[0.055, 0.092, 0.792]} />
            <meshStandardMaterial color="#17232d" />
          </mesh>
          <mesh position={[side * 0.394, -0.018, 1.276]}>
            <boxGeometry args={[0.161, 0.099, 0.019]} />
            <meshBasicMaterial color="#f0fdfd" toneMapped={false} />
          </mesh>
          <mesh position={[side * 0.486, 0.022, -1.255]}>
            <boxGeometry args={[0.047, 0.174, 0.032]} />
            <meshBasicMaterial color="#ff261e" toneMapped={false} />
          </mesh>
          <mesh position={[side * 0.601, -0.256, 0]}>
            <boxGeometry args={[0.128, 0.055, 1.045]} />
            <meshStandardMaterial color="#343d44" metalness={0.44} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function SpeedsterDetails() {
  return (
    <>
      <RoundedBox
        args={[0.958, 0.094, 0.74]}
        radius={0.046}
        smoothness={2}
        position={[0, 0.037, -0.042]}
      >
        <meshStandardMaterial color="#10141a" />
      </RoundedBox>
      <mesh position={[0, 0.246, 0.111]}>
        <boxGeometry args={[0.865, 0.02, 0.039]} />
        <meshStandardMaterial color="#111419" />
      </mesh>
      <mesh position={[0, -0.294, 1.189]}>
        <boxGeometry args={[1.055, 0.054, 0.224]} />
        <meshStandardMaterial color="#141b21" />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.226, 0.12, -0.401]}>
            <torusGeometry args={[0.15, 0.029, 8, 24, Math.PI]} />
            <meshStandardMaterial color="#222930" metalness={0.5} />
          </mesh>
          <RoundedBox
            args={[0.299, 0.213, 0.116]}
            radius={0.052}
            smoothness={2}
            position={[side * 0.226, 0.13, -0.279]}
            rotation={[-0.16, 0, 0]}
          >
            <meshStandardMaterial color="#904327" roughness={0.7} />
          </RoundedBox>
          <mesh
            position={[side * 0.365, 0.16, -1.136]}
            rotation={[-0.31, 0, 0]}
          >
            <boxGeometry args={[0.052, 0.213, 0.054]} />
            <meshStandardMaterial color="#10141a" />
          </mesh>
          <mesh position={[side * 0.634, 0.239, -1.153]}>
            <boxGeometry args={[0.016, 0.107, 0.235]} />
            <meshStandardMaterial color="#10141a" />
          </mesh>
          <mesh
            position={[side * 0.594, -0.135, -0.438]}
            rotation={[0, side * 0.055, 0.08]}
          >
            <boxGeometry args={[0.03, 0.11, 0.193]} />
            <meshStandardMaterial color="#181c21" />
          </mesh>
          <mesh
            position={[side * 0.44, -0.039, 1.052]}
            rotation={[0.26, side * 0.35, 0]}
          >
            <boxGeometry args={[0.026, 0.028, 0.292]} />
            <meshBasicMaterial color="#ebfffc" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  );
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
  paintColor = DEFAULT_VEHICLE.paint,
  body = DEFAULT_VEHICLE.body,
  door,
}: {
  wheels: RefObject<Group | null>;
  paintColor?: string;
  body?: VehicleSpec["body"];
  door?: RefObject<number>;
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
  const sideGlass = (
    <meshPhongMaterial
      color="#06121b"
      specular="#c4eeff"
      shininess={120}
      envMap={sky}
      combine={MixOperation}
      reflectivity={night ? 0.55 : 0.22}
      side={DoubleSide}
    />
  );
  const mirrorY =
    body === "pickup" ? 0.247 : body === "speedster" ? 0.084 : 0.117;
  const panels = useMemo(() => hingedPanels(body), [body]);
  const hinge = useRef<Group>(null);
  useFrame(() => {
    if (!hinge.current) return;
    const open = Math.min(1, Math.max(0, door?.current ?? 0));
    hinge.current.rotation.set(0, 1.49 * open, -0.58 * open * open, "ZYX");
  });
  useEffect(
    () => () => {
      for (const panel of Object.values(panels)) panel?.dispose();
    },
    [panels],
  );
  return (
    <>
      <mesh geometry={panels.shell} castShadow receiveShadow>
        {paint}
      </mesh>
      <mesh geometry={panels.windows} castShadow>
        {sideGlass}
      </mesh>
      <group ref={hinge} position={[-0.509, 0.056, DOOR_FRONT]}>
        <group position={[0.509, -0.056, -DOOR_FRONT]}>
          <mesh geometry={panels.doorShell} castShadow receiveShadow>
            {paint}
          </mesh>
          {panels.doorWindow && (
            <mesh geometry={panels.doorWindow} castShadow>
              {sideGlass}
            </mesh>
          )}
          {body === "pickup" && (
            <mesh position={[-0.44, 0.329, 0.012]} rotation={[0, 0, -0.29]}>
              <boxGeometry args={[0.03, 0.388, 0.051]} />
              <meshStandardMaterial color="#0f1315" />
            </mesh>
          )}
          <RoundedBox
            args={[0.158, 0.061, 0.095]}
            radius={0.028}
            smoothness={2}
            position={[-0.55, mirrorY, 0.344]}
          >
            {paint}
          </RoundedBox>
          <RoundedBox
            args={[0.067, body === "pickup" ? 0.328 : 0.238, 0.645]}
            radius={0.025}
            smoothness={2}
            position={[-0.488, body === "pickup" ? -0.049 : -0.105, 0.017]}
          >
            <meshStandardMaterial color="#1d282c" roughness={0.63} />
          </RoundedBox>
          <mesh position={[-0.448, -0.063, -0.033]}>
            <boxGeometry args={[0.04, 0.033, 0.235]} />
            <meshStandardMaterial color="#9e6548" />
          </mesh>
          <mesh position={[body === "coupe" ? -0.551 : -0.579, -0.037, -0.198]}>
            <boxGeometry args={[0.023, 0.024, 0.121]} />
            <meshStandardMaterial color="#21303a" />
          </mesh>
        </group>
      </group>
      {/* Dark footwell and sill visible through the open driver's door. */}
      <mesh position={[-0.331, -0.235, 0.02]}>
        <boxGeometry args={[0.366, 0.061, 0.665]} />
        <meshStandardMaterial color="#152127" />
      </mesh>
      <mesh position={[-0.508, -0.202, 0.02]}>
        <boxGeometry args={[0.021, 0.01, 0.556]} />
        <meshBasicMaterial color="#80efdb" />
      </mesh>
      {body !== "speedster" && (
        <RoundedBox
          args={[0.285, 0.349, 0.115]}
          radius={0.05}
          smoothness={2}
          position={[-0.263, 0.021, -0.226]}
          rotation={[-0.16, 0, 0]}
        >
          <meshStandardMaterial color="#704932" roughness={0.8} />
        </RoundedBox>
      )}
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
      {body === "pickup" && <PickupDetails />}
      {body === "speedster" && <SpeedsterDetails />}
      {body === "coupe" && (
        <mesh position={[0, 0.092, -1.183]} rotation={[-0.14, 0, 0]}>
          <boxGeometry args={[1.092, 0.021, 0.084]} />
          <meshStandardMaterial color="#171921" roughness={0.36} />
        </mesh>
      )}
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
          {side > 0 && (
            <RoundedBox
              args={[0.158, 0.061, 0.095]}
              radius={0.028}
              smoothness={2}
              position={[0.55, mirrorY, 0.344]}
            >
              {paint}
            </RoundedBox>
          )}
          {body === "coupe" && (
            <mesh
              position={[side * 0.452, 0.153, -0.317]}
              rotation={[0, 0, side * 0.355]}
            >
              <boxGeometry args={[0.033, 0.236, 0.065]} />
              <meshStandardMaterial color="#11161c" metalness={0.76} />
            </mesh>
          )}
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
