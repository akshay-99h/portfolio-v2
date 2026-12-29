import { useEffect, useMemo } from "react";
import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Float32BufferAttribute,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from "three";
import { WINDWARD_COURSE, WORLD_TOUR_PATH } from "@/lib/data/developer-world";

type Route = readonly (readonly [number, number])[];

const routes: { points: Route; width: number; height: number }[] = [
  {
    width: 3.24,
    height: 0.184,
    points: [
      [-45, -0.25],
      [-37, -0.25],
      [-30.4, -0.25],
      [-22, -0.25],
      [-13, -0.25],
      [-6.36, -0.25],
    ],
  },
  {
    // Follow the tour through the narrower campus streets between workshops.
    width: 2.12,
    height: 0.192,
    points: WORLD_TOUR_PATH.slice(1, 12),
  },
  {
    width: 1.94,
    height: 0.194,
    points: WORLD_TOUR_PATH.slice(27, 36),
  },
  {
    width: 3.24,
    height: 0.184,
    points: [
      [6.4, -0.25],
      [13.45, -0.25],
      [23.7, -0.25],
      [34, -0.25],
      [43.7, -0.25],
      [53, -0.25],
    ],
  },
  {
    width: 2.97,
    height: 0.186,
    points: [
      [0, 3],
      [0, 4.65],
      [1.29, 6],
      [1.3, 8],
      [0, 9.5],
      [0, 12],
      [-0.4, 15.6],
      [-1.35, 19.4],
    ],
  },
  {
    width: 3.05,
    height: 0.226,
    points: [
      [11.05, -0.25],
      [11.05, -6.7],
      [11.05, -9.8],
      [11.05, -12.5],
    ],
  },
  {
    width: 4.42,
    height: 0.19,
    points: [
      [0, -2.7],
      [0, -5.75],
      [0, -9.1],
      WINDWARD_COURSE.start,
      ...WINDWARD_COURSE.checkpoints,
      [-8, -35],
      [-4, -32.1],
      [0, -32.1],
    ],
  },
  {
    width: 4.72,
    height: 0.196,
    points: [
      [0, -32.1],
      [0, -44],
      [0, -58],
      [0, -62],
    ],
  },
  {
    width: 4.72,
    height: 0.19,
    points: [
      [157, -103],
      [169, -103],
      [182, -103],
    ],
  },
  {
    width: 4.68,
    height: 0.19,
    points: [
      [-122, -128],
      [-104, -128],
      [-92, -128],
    ],
  },
];

// Distance-based UVs keep the lane markings evenly spaced through the bends.
function road(points: Route, width: number, height: number) {
  const path = new CatmullRomCurve3(
    points.map(([x, z]) => new Vector3(x, height, z)),
  );
  const length = path.getLength();
  const steps = Math.ceil(length * 6);
  const vertices: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const center = path.getPointAt(t);
    const tangent = path.getTangentAt(t);
    const x = (tangent.z * width) / 2;
    const z = (-tangent.x * width) / 2;
    vertices.push(
      center.x + x,
      height,
      center.z + z,
      center.x - x,
      height,
      center.z - z,
    );
    const v = (length * t) / width;
    uv.push(0, v, 1, v);
    const j = i * 2;
    if (i) indices.push(j - 2, j - 1, j, j - 1, j + 1, j);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function asphalt() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#44474d";
  ctx.fillRect(0, 0, 512, 512);
  // Two polished wheel paths per lane with a band of grit beside the gutter.
  for (const x of [84, 188, 324, 428]) {
    const track = ctx.createLinearGradient(x - 35, 0, x + 35, 0);
    track.addColorStop(0, "rgba(18,20,23,0)");
    track.addColorStop(0.5, "rgba(18,20,23,.26)");
    track.addColorStop(1, "rgba(18,20,23,0)");
    ctx.fillStyle = track;
    ctx.fillRect(x - 35, 0, 70, 512);
  }
  ctx.fillStyle = "#34373c";
  ctx.fillRect(17, 0, 7, 512);
  ctx.fillRect(488, 0, 7, 512);
  for (const edge of [0, 496]) {
    ctx.fillStyle = "#b4ada1";
    ctx.fillRect(edge, 0, 16, 512);
    ctx.fillStyle = "#484a4c";
    for (let y = 0; y < 512; y += 64) ctx.fillRect(edge, y, 16, 2);
  }
  ctx.fillStyle = "#ebe9d9";
  for (const x of [28, 478]) ctx.fillRect(x, 0, 6, 512);
  ctx.fillStyle = "#f7bc5a";
  for (const y of [0, 256]) ctx.fillRect(253, y, 6, 142);
  ctx.fillStyle = "#272b2d";
  ctx.fillRect(22, 188, 31, 65);
  ctx.fillStyle = "#656765";
  for (let y = 192; y < 250; y += 6) ctx.fillRect(25, y, 25, 3);
  ctx.strokeStyle = "rgba(25,29,30,.56)";
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  for (const [x, y] of [
    [494, 388],
    [455, 376],
    [410, 382],
    [381, 369],
    [375, 349],
    [347, 343],
    [310, 361],
    [292, 354],
  ])
    ctx.lineTo(x, y);
  ctx.stroke();
  const pixels = ctx.getImageData(0, 0, 512, 512);
  for (let x = 0; x < 512; x++) {
    const wear = Math.sin(((x - 68) * Math.PI) / 118) * 2 + Math.random() * 3;
    for (let y = 0; y < 512; y++) {
      const index = (y * 512 + x) * 4;
      const grit = wear + (Math.random() + Math.random() - 1) * 36;
      for (let channel = 0; channel < 3; channel++)
        pixels.data[index + channel] += grit;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapT = RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

function TurnBoard() {
  const [, , [x, z]] = WINDWARD_COURSE.checkpoints;
  return (
    <group position={[x - 3.85, 0.93, z - 2.7]}>
      {[-0.78, 0.78].map((offset) => (
        <mesh key={offset} position={[offset, -0.48, 0]}>
          <boxGeometry args={[0.048, 0.58, 0.048]} />
          <meshStandardMaterial color="#939ba3" />
        </mesh>
      ))}
      <mesh>
        <boxGeometry args={[2.3, 0.64, 0.06]} />
        <meshBasicMaterial color="#15191b" />
      </mesh>
      {[-0.69, 0, 0.69].map((offset) => (
        <group key={offset} position={[offset, 0, 0.04]}>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[0, side * 0.112, 0]}
              rotation={[0, 0, -side * 0.72]}
            >
              <planeGeometry args={[0.4, 0.124]} />
              <meshBasicMaterial color="#ffcf56" toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function WorldRoads({ night }: { night: boolean }) {
  const map = useMemo(asphalt, []);
  const ribbons = useMemo(
    () =>
      routes.map(({ points, width, height }) => road(points, width, height)),
    [],
  );
  useEffect(
    () => () => {
      for (const geometry of ribbons) geometry.dispose();
      map?.dispose();
    },
    [map, ribbons],
  );
  return (
    <>
      <TurnBoard />
      {ribbons.map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry} receiveShadow>
          <meshStandardMaterial
            map={map}
            roughness={night ? 0.38 : 0.64}
            metalness={0.12}
            bumpMap={map}
            bumpScale={0.008}
          />
        </mesh>
      ))}
    </>
  );
}
