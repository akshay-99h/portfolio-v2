"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type InstancedMesh,
  Object3D,
  type ShaderMaterial,
} from "three";

import {
  coastline,
  WORLD_BRIDGES,
  WORLD_ISLANDS,
} from "@/lib/data/developer-world";

import type { WorldTheme } from "@/lib/data/world-themes";
import { WorldScenery } from "./world-scenery";

const COAST_DISTANCES = WORLD_ISLANDS.map(
  ({ x, z, width, depth }) =>
    `d = min(d, coast(p, vec2(${x.toFixed(2)}, ${z.toFixed(2)}), vec2(${(width / 2).toFixed(2)}, ${(depth / 2).toFixed(2)})));`,
).join("\n");
const PLANK_OFFSETS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];

const LAYERS = [
  { scale: 0.25, y: 0.16, color: "#778b56" },
  { scale: 0.66, y: 0.16, color: "#697e4d" },
  { scale: 0.91, y: 0.16, color: "#687c55" },
  { scale: 1, y: 0.13, color: "#646f51" },
  { scale: 1.024, y: -0.1, color: "#847357" },
  { scale: 1.081, y: -0.32, color: "#9f8d68" },
  { scale: 1.115, y: -0.52, color: "#5e563f" },
  { scale: 1.12, y: -0.83, color: "#464537" },
];

function Island({
  x,
  z,
  width,
  depth,
  seed,
  theme,
}: {
  x: number;
  z: number;
  width: number;
  depth: number;
  seed: number;
  theme: WorldTheme;
}) {
  const geometry = useMemo(() => {
    const outline = coastline(width, depth, seed);
    const count = outline.length;
    const vertices = [0, 0.16, 0];
    const center = new Color(theme.ground);
    const colors = center.toArray();
    const triangles: number[] = [];
    for (const [band, layer] of LAYERS.entries()) {
      const first = 1 + band * count;
      for (const [index, [dx, dz]] of outline.entries()) {
        const next = (index + 1) % count;
        const y =
          layer.y + (band > 1 ? 0.042 * Math.sin(index * 2.4 + seed) : 0);
        const tint = new Color(band <= 3 ? theme.ground : theme.shore)
          .lerp(new Color(layer.color), band <= 3 ? 0.08 : 0.26)
          .multiplyScalar(
            0.89 +
              0.11 * Math.sin(index * 1.17 + band * 1.9 + seed) +
              0.07 * Math.cos(index * 0.61) -
              Math.max(0, band - 4) * 0.11,
          );
        const cliff =
          band > 3 ? 0.027 * Math.sin(index * 2.81 + band * 1.7) : 0;
        vertices.push(
          dx * (layer.scale + cliff),
          y,
          dz * (layer.scale + cliff),
        );
        colors.push(tint.r, tint.g, tint.b);
        if (band === 0) triangles.push(0, first + next, first + index);
        else {
          const inner = first - count;
          triangles.push(inner + index, inner + next, first + index);
          triangles.push(first + index, inner + next, first + next);
        }
      }
    }
    const mesh = new BufferGeometry();
    mesh.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    mesh.setAttribute("color", new Float32BufferAttribute(colors, 3));
    mesh.setIndex(triangles);
    mesh.computeVertexNormals();
    return mesh;
  }, [width, depth, seed, theme]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh position={[x, 0, z]} receiveShadow>
      <primitive object={geometry} attach="geometry" />
      <meshStandardMaterial vertexColors flatShading roughness={0.96} />
    </mesh>
  );
}

function Water({ theme }: { theme: WorldTheme }) {
  const shader = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      time: { value: 0 },
      deep: { value: new Color(theme.water) },
      shallow: { value: new Color(theme.shallows) },
      sky: { value: new Color(theme.fog) },
    }),
    [theme],
  );
  useFrame(({ clock }) => {
    if (shader.current) shader.current.uniforms.time.value = clock.elapsedTime;
  });

  return (
    <mesh position={[0, -0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[340, 340]} />
      <shaderMaterial
        ref={shader}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 world;
          void main() {
            vec4 pos = modelMatrix * vec4(position, 1.);
            world = pos.xyz;
            gl_Position = projectionMatrix * viewMatrix * pos;
          }
        `}
        fragmentShader={`
          uniform float time;
          uniform vec3 deep, shallow, sky;
          varying vec3 world;

          float coast(vec2 point, vec2 center, vec2 radius) {
            vec2 q = abs((point - center) / radius);
            return (pow(pow(q.x, 3.7) + pow(q.y, 3.7), .27) - 1.1) * min(radius.x, radius.y);
          }

          void main() {
            vec2 p = world.xz;
            float d = 150.;
            ${COAST_DISTANCES}

            float swell = sin(p.x * .49 + p.y * .72 + time * .81)
                        + sin(p.x * .26 - p.y * 1.8 - time * .59);
            float angle = p.y * 9.4 + p.x * .3 + sin(p.x * 2.12 + time * .66) * .88
                          + sin(p.x * .68 + time * .43) * 1.46 + time * 1.6;
            float ripples = sin(angle);
            float glint = smoothstep(.7, 1., ripples) * smoothstep(.12, 1.86, swell);
            glint *= 1. - smoothstep(.56, 2.6, fwidth(angle));
            float shore = exp(-max(d, 0.) * .69);
            float coastWave = sin(d * 15. - time * 2.7 + swell * .55);
            float foam = smoothstep(.79, 1., coastWave) * exp(-abs(d - .16) * 2.9);
            vec3 color = mix(deep, shallow, shore * .58);
            color *= .93 + .079 * swell;
            color += shallow * glint * .27;
            color += mix(shallow, sky, .27) * foam * .47;
            float tide = max(d, 0.) - (.32 + .22 * sin(time * .72 + p.x * .6));
            float rim = 1. - smoothstep(.03, .25, abs(tide));
            color += mix(shallow, sky, .14) * rim * (.15 + .12 * sin(p.x * .48 + p.y * .27));
            float mist = .5 + .5 * sin(p.x * .16 + p.y * .11 + swell * .26);
            color += sky * .035 * mist;
            float haze = smoothstep(25., 118., distance(cameraPosition, world));
            color = mix(color, sky, haze * .62);
            gl_FragColor = vec4(color, 1.);
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

const COAST_ROCKS = [
  [-3.12, 8.0, 0.74],
  [-2.78, 8.64, 0.55],
  [-1.95, 9.02, 0.39],
  [2.15, 8.84, 0.58],
  [3.1, 7.94, 0.53],
  [-5.7, 3.01, 0.63],
  [-5.91, 1.82, 0.48],
  [-4.89, 4.02, 0.44],
  [4.7, 3.54, 0.66],
  [5.63, 2.99, 0.49],
  [5.87, 1.95, 0.38],
  [-11.82, 1.97, 0.64],
  [-10.9, 2.72, 0.52],
  [-11.81, -3.63, 0.7],
  [-8.16, -4.2, 0.64],
  [11.73, 1.63, 0.62],
  [9.35, 2.73, 0.53],
  [11.14, -4.02, 0.81],
  [-17.2, -15, 2.5],
  [-19.3, -18, 3.6],
  [-22.4, -19, 4.4],
  [21.2, -16.9, 2.85],
  [23.8, -19.1, 4.24],
  [26.3, -22.4, 4.82],
] as const;

function CoastalRocks() {
  const rocks = useRef<InstancedMesh>(null);

  useEffect(() => {
    const mesh = rocks.current;
    if (!mesh) return;
    const transform = new Object3D();
    const color = new Color();
    for (const [index, [x, z, size]] of COAST_ROCKS.entries()) {
      transform.position.set(x, size >= 2 ? 0.0 : 0.06, z);
      transform.scale.set(
        size * 0.92,
        size * (0.52 + (index % 3) * 0.1),
        size * (0.52 + (index % 4) * 0.095),
      );
      transform.rotation.set(index * 1.13, index * 0.94, index * 0.61);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
      mesh.setColorAt(index, color.set(index % 3 ? "#8d8068" : "#5e6250"));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  return (
    <instancedMesh
      ref={rocks}
      args={[undefined, undefined, COAST_ROCKS.length]}
      castShadow
      receiveShadow
    >
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#cfc2a2" roughness={0.93} flatShading />
    </instancedMesh>
  );
}

const GROVES = [
  [-5.03, -3.24],
  [-4.46, -3.57],
  [-5.19, 2.81],
  [-4.61, 3.44],
  [-4.06, 3.67],
  [-0.65, -3.52],
  [4.68, -3.57],
  [5.02, -3.0],
  [5.16, 2.65],
  [4.72, 3.12],
  [-11.55, -3.23],
  [-11.32, 1.87],
  [-10.83, 2.34],
  [-7.75, 1.88],
  [11.53, -3.15],
  [11.48, -2.57],
  [-2.38, 8.0],
  [-2.57, 7.5],
  [2.48, 8.54],
  [3.1, 7.66],
  [-17.9, -4.4],
  [-19.6, -5.0],
  [-22.2, -5.8],
  [-25.5, -4.9],
  [-27.6, 3.6],
  [17.6, 3.3],
  [19.1, 4.6],
  [24.4, 6.2],
  [27.3, 5.2],
  [29.4, 3.8],
  [-6.1, -11.9],
  [-6.9, -15.9],
  [3.5, -20.5],
  [6.5, -18.6],
  [-7.3, 16.0],
  [-6.2, 22.2],
  [4.2, 24.6],
  [7.9, 20.5],
  [-11.2, -29.1],
  [-13.3, -32.8],
  [13.8, -29.5],
  [-40.3, -4.7],
  [-43.6, -4.8],
  [-45.2, -3.2],
  [-46.5, -0.3],
  [-39.6, 5.4],
  [-43.8, 4.8],
  [41, -6.2],
  [53.6, -1.2],
  [60.8, 28.3],
  [71.5, 21.3],
  [73.8, 25.5],
] as const;

function Grove({ theme }: { theme: WorldTheme }) {
  return GROVES.map(([x, z], index) => {
    const size = 0.69 + (index % 4) * 0.14;
    return (
      <group
        key={x}
        position={[x, 0.15, z]}
        rotation={[0, index * 0.81, 0]}
        scale={size}
      >
        <mesh position={[0, 0.29, 0]}>
          <cylinderGeometry args={[0.055, 0.085, 0.58, 5]} />
          <meshStandardMaterial color="#77563b" />
        </mesh>
        <mesh position={[0, 0.69, 0]} castShadow>
          {theme.snow ? (
            <coneGeometry args={[0.45, 0.84, 10]} />
          ) : (
            <icosahedronGeometry args={[0.46, 1]} />
          )}
          <meshStandardMaterial color={theme.leaf} />
        </mesh>
        <mesh position={[0, 1.02, 0]} castShadow>
          {theme.snow ? (
            <coneGeometry args={[0.35, 0.72, 10]} />
          ) : (
            <icosahedronGeometry args={[0.34, 1]} />
          )}
          <meshStandardMaterial
            color={index % 3 === 0 || theme.snow ? theme.canopy : theme.leaf}
            flatShading
          />
        </mesh>
      </group>
    );
  });
}

function Pier({
  width,
  depth,
  spansEastWest,
}: {
  width: number;
  depth: number;
  spansEastWest: boolean;
}) {
  const length = spansEastWest ? width : depth;
  const span = spansEastWest ? depth : width;
  return (
    <group rotation={[0, spansEastWest ? 0 : Math.PI / 2, 0]}>
      <mesh position={[0, 0.025, 0]}>
        <boxGeometry args={[length + 0.14, 0.13, span]} />
        <meshStandardMaterial color="#78593e" />
      </mesh>
      {PLANK_OFFSETS.map((offset) => (
        <mesh key={offset} position={[offset * (length / 9), 0.113, 0]}>
          <boxGeometry args={[length / 9 - 0.018, 0.075, span + 0.06]} />
          <meshStandardMaterial color={offset % 2 ? "#cba378" : "#b78d65"} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[0, 0, side * span * 0.47]}>
          <mesh position={[0, 0.46, 0]}>
            <boxGeometry args={[length + 0.16, 0.067, 0.06]} />
            <meshStandardMaterial color="#c4b190" />
          </mesh>
          {[-0.45, 0, 0.45].map((offset) => (
            <mesh key={offset} position={[offset * length, -0.01, 0]}>
              <boxGeometry args={[0.085, 1, 0.085]} />
              <meshStandardMaterial color="#735b44" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

const CRYSTAL_GROVES = [
  [-2.2, 7.24, 0.82],
  [2.55, 7.45, 1.06],
  [-3.88, 3.01, 0.79],
  [-4.9, -1.69, 0.88],
  [4.62, -2.7, 0.95],
  [-8.2, -2.78, 0.76],
  [-18.75, -3.1, 1.75],
  [-24.7, 3.15, 2.15],
  [-28.1, 2.34, 1.2],
  [19.2, -3.8, 1.55],
  [24.2, -4.4, 2.25],
  [29.2, 2.8, 1.35],
  [-4.6, -9.7, 1.34],
  [3.1, -14.4, 2.35],
  [-4.8, -18.7, 1.74],
  [3.7, 14.6, 1.47],
  [-3.4, 19.3, 2.18],
  [5.6, 21.7, 1.65],
  [46.0, 6.7, 2.2],
  [51.4, 11.5, 2.7],
  [52.3, 15.5, 1.45],
  [-40.0, 12.9, 2.3],
  [-45.2, 18.9, 2.6],
  [-47.6, 20.7, 1.2],
  [18.4, 29.7, 1.67],
  [24.8, 31.9, 2.35],
  [27.9, 27.8, 2.15],
] as const;

function CrystalGroves() {
  return CRYSTAL_GROVES.map(([x, z, scale], index) => (
    <group
      key={x}
      position={[x, 0.16, z]}
      rotation={[0, index * 1.6, 0]}
      scale={scale}
    >
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial color="#67624b" roughness={0.81} />
      </mesh>
      <mesh position={[0.06, 0.62, -0.07]} rotation={[0.09, 0.5, -0.16]}>
        <octahedronGeometry args={[0.36]} />
        <meshStandardMaterial
          color={index % 2 ? "#ffbd76" : "#83e1c3"}
          emissive={index % 2 ? "#b3672e" : "#2eaf9b"}
          emissiveIntensity={0.65}
          metalness={0.16}
          roughness={0.34}
        />
      </mesh>
      <mesh
        position={[-0.28, 0.31, 0.13]}
        rotation={[0.23, 0, 0.29]}
        scale={[0.78, 1.45, 0.78]}
      >
        <octahedronGeometry args={[0.22]} />
        <meshStandardMaterial
          color="#89e9c5"
          emissive="#2b8d78"
          emissiveIntensity={0.65}
          roughness={0.42}
        />
      </mesh>
    </group>
  ));
}

const MONUMENTS = [
  { x: -23.8, z: -3.0, yaw: 0.48, glow: "#ffca89" },
  { x: 25.3, z: -3.46, yaw: 0.82, glow: "#a1f0d1" },
  { x: 0.1, z: -17.2, yaw: 0.27, glow: "#e8d5a3" },
  { x: -0.5, z: 21.45, yaw: 0.22, glow: "#ade7cf" },
  { x: 48.7, z: 8.3, yaw: -0.68, glow: "#91ecd1" },
  { x: -43.7, z: 14.1, yaw: 0.84, glow: "#f1b681" },
  { x: 25.8, z: 30.1, yaw: 0.25, glow: "#8ae1c8" },
] as const;

function Monuments() {
  return MONUMENTS.map(({ x, z, yaw, glow }) => (
    <group key={x} position={[x, 0.16, z]} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[2.15, 2.38, 0.14, 10]} />
        <meshStandardMaterial color="#605943" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.72, 1.75, 36]} />
        <meshBasicMaterial color={glow} toneMapped={false} />
      </mesh>
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * 1.27, 1.12, 0]}
          rotation={[0, 0, side * -0.15]}
        >
          <mesh castShadow>
            <cylinderGeometry args={[0.23, 0.45, 2.22, 5]} />
            <meshStandardMaterial color="#877a5c" roughness={0.59} />
          </mesh>
          <mesh position={[0, 1.15, 0]}>
            <coneGeometry args={[0.24, 0.55, 5]} />
            <meshStandardMaterial
              color={glow}
              emissive={glow}
              emissiveIntensity={0.32}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.26, 0]} rotation={[0.12, 0, 0.24]}>
        <torusGeometry args={[0.73, 0.039, 6, 36]} />
        <meshBasicMaterial color={glow} toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.26, -0.02]} scale={[0.75, 1.3, 0.75]}>
        <octahedronGeometry args={[0.45]} />
        <meshStandardMaterial
          color={glow}
          emissive={glow}
          emissiveIntensity={0.48}
          roughness={0.28}
        />
      </mesh>
    </group>
  ));
}

function SignalMotes({ snow }: { snow: boolean }) {
  const material = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({ time: { value: 0 }, snow: { value: snow ? 1 : 0 } }),
    [snow],
  );
  const positions = useMemo(
    () =>
      Float32Array.from(
        Array.from({ length: 420 }, (_, index) => [
          Math.sin(index * 91.763) * 82,
          0.35 + (index % 19) * 0.62,
          Math.cos(index * 67.617) * 62,
        ]).flat(),
      ),
    [],
  );

  useFrame(({ clock }) => {
    if (material.current)
      material.current.uniforms.time.value = clock.elapsedTime;
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        blending={AdditiveBlending}
        depthWrite={false}
        transparent
        vertexShader={`
          uniform float time;
          uniform float snow;
          varying float pulse;
          varying float hue;
          void main() {
            vec3 p = position;
            float seed = p.x * .71 + p.z * 1.37;
            p.y = mix(max(.3, p.y * .32 + sin(time * .63 + seed) * .28), mod(p.y - time * .72, 12.), snow);
            p.x += cos(time * .21 + seed) * .35;
            vec4 view = modelViewMatrix * vec4(p, 1.);
            pulse = (.48 + .38 * sin(time * 1.02 + seed)) *
              smoothstep(1.5, 4., -view.z) * (1. - smoothstep(17., 35., -view.z));
            hue = .5 + .5 * sin(seed);
            gl_PointSize = clamp(50. / max(2., -view.z), 1.2, 6.);
            gl_Position = projectionMatrix * view;
          }
        `}
        fragmentShader={`
          uniform float snow;
          varying float pulse;
          varying float hue;
          void main() {
            float radius = length(gl_PointCoord - .5);
            float alpha = (1. - smoothstep(.08, .5, radius)) * pulse;
            gl_FragColor = vec4(mix(mix(vec3(.26,.79,.61), vec3(.95,.62,.29), hue), vec3(.90,.97,1.), snow), alpha);
            #include <colorspace_fragment>
          }
        `}
      />
    </points>
  );
}

export function Landscape({ theme }: { theme: WorldTheme }) {
  return (
    <>
      <color attach="background" args={[theme.sky]} />
      <fog
        attach="fog"
        args={[
          theme.fog,
          theme.id === "night" ? 19 : 29,
          theme.id === "night" ? 90 : 132,
        ]}
      />
      <Water theme={theme} />
      {WORLD_ISLANDS.map((island, index) => (
        <Island
          key={island.id}
          {...island}
          seed={index * 2.3 + 1}
          theme={theme}
        />
      ))}
      {theme.id !== "night" &&
        (
          [
            [-52, -62, 19, 9],
            [-29, -67, 28, 15],
            [-12, -67, 32, 10],
            [21, -68, 36, 17],
            [43, -62, 24, 12],
            [56, -57, 22, 9],
          ] as const
        ).map(([x, z, width, height]) => (
          <mesh
            key={x}
            position={[x, height * 0.39, z]}
            scale={[1, 1, 0.51]}
            rotation={[0, x * 0.16, 0]}
          >
            <coneGeometry args={[width, height, 5]} />
            <meshStandardMaterial
              color={theme.shore}
              roughness={1}
              flatShading
            />
          </mesh>
        ))}
      <WorldScenery theme={theme} />
      <CoastalRocks />
      <Grove theme={theme} />
      <CrystalGroves />
      <SignalMotes key={theme.id} snow={theme.snow} />
      <Monuments />
      {WORLD_BRIDGES.map((bridge) => (
        <group
          key={`${bridge.x}:${bridge.z}`}
          position={[bridge.x, "raise" in bridge ? bridge.raise : 0, bridge.z]}
        >
          <Pier
            width={bridge.width}
            depth={bridge.depth}
            spansEastWest={bridge.width > bridge.depth}
          />
        </group>
      ))}
    </>
  );
}
