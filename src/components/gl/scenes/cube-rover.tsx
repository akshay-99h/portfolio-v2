"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  EdgesGeometry,
  Float32BufferAttribute,
  GreaterDepth,
  type Group,
  type InstancedMesh,
  KeepStencilOp,
  type LineSegments,
  MathUtils,
  Mesh,
  NotEqualStencilFunc,
  Object3D,
  ReplaceStencilOp,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { WORLD_MODULES } from "@/lib/data/world-opening";

const WHEEL_POSITIONS = [-0.62, 0.62].flatMap((x) =>
  [-0.55, 0.62].map((z) => ({ x, z })),
);

function RoverOutline({ assembly }: { assembly: RefObject<number> }) {
  const outline = useRef<LineSegments>(null);
  const sketch = useMemo(() => {
    const lines: number[] = [];
    function append(body: BufferGeometry) {
      const outline = new EdgesGeometry(body, 24);
      lines.push(...outline.getAttribute("position").array);
      body.dispose();
      outline.dispose();
    }
    append(new BoxGeometry(1.13, 0.235, 1.62).translate(0, -0.12, 0.03));
    for (const { x, y, z } of WORLD_MODULES) {
      if (y === 1) continue;
      append(
        new BoxGeometry(0.288, 0.157, 0.313).translate(
          x * 0.296,
          0.15 - y * 0.167,
          z * 0.323 - 0.086,
        ),
      );
    }
    for (const { x, z } of WHEEL_POSITIONS) {
      append(
        new CylinderGeometry(0.247, 0.247, 0.18, 8)
          .rotateZ(Math.PI / 2)
          .translate(x, -0.16, z),
      );
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(lines, 3));
    return geometry;
  }, []);
  useEffect(() => () => sketch.dispose(), [sketch]);
  useFrame(() => {
    if (outline.current) outline.current.visible = assembly.current >= 0.999;
  });

  // Draw just the edges that are behind world geometry and outside visible rover pixels.
  return (
    <lineSegments ref={outline} renderOrder={100}>
      <primitive object={sketch} attach="geometry" />
      <lineBasicMaterial
        color="#9dfff0"
        opacity={0.9}
        transparent
        fog={false}
        toneMapped={false}
        depthFunc={GreaterDepth}
        depthWrite={false}
        stencilWrite
        stencilRef={1}
        stencilFunc={NotEqualStencilFunc}
        stencilFail={KeepStencilOp}
        stencilZFail={KeepStencilOp}
        stencilZPass={KeepStencilOp}
      />
    </lineSegments>
  );
}

function RoverModules({ assembly }: { assembly: RefObject<number> }) {
  const mesh = useRef<InstancedMesh>(null);
  const matrix = useMemo(() => new Object3D(), []);
  const rounded = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.09), []);
  const last = useRef(-1);
  useEffect(() => () => rounded.dispose(), [rounded]);

  useLayoutEffect(() => {
    const blocks = mesh.current;
    if (!blocks) return;
    const color = new Color();
    for (const [i, { signal, x, y, z }] of WORLD_MODULES.entries()) {
      blocks.setColorAt(
        i,
        color.set(
          signal
            ? "#66e3c7"
            : y === 1
              ? "#607a78"
              : (x + z) % 2
                ? "#a8b8b6"
                : "#d6ddd1",
        ),
      );
    }
    if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
  }, []);

  useFrame(() => {
    const blocks = mesh.current;
    const fold = assembly.current;
    if (!blocks || fold === last.current) return;
    last.current = fold;
    const mix = (a: number, b: number) => MathUtils.lerp(a, b, fold);
    for (const [i, { x, y, z }] of WORLD_MODULES.entries()) {
      matrix.position.set(
        mix(x * 0.343, x * 0.296),
        mix(0.27 - y * 0.343, 0.15 - y * 0.167),
        mix(z * 0.343, z * 0.323 - 0.086),
      );
      matrix.scale.set(mix(0.332, 0.288), mix(0.332, 0.157), mix(0.332, 0.313));
      matrix.updateMatrix();
      blocks.setMatrixAt(i, matrix.matrix);
    }
    blocks.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, WORLD_MODULES.length]}
      frustumCulled={false}
      castShadow
      receiveShadow
    >
      <primitive object={rounded} attach="geometry" />
      <meshStandardMaterial color="#fff" metalness={0.35} roughness={0.34} />
    </instancedMesh>
  );
}

export function CubeRover({
  wheels,
  assembly,
}: {
  wheels: RefObject<Group | null>;
  assembly: RefObject<number>;
}) {
  const body = useRef<Group>(null);
  const chassis = useRef<Group>(null);
  useFrame(() => {
    if (!chassis.current) return;
    const deployment = MathUtils.smoothstep(assembly.current, 0.16, 0.91);
    chassis.current.visible = deployment > 0;
    chassis.current.scale.set(
      0.78 + 0.22 * deployment,
      Math.max(0.1, deployment),
      0.77 + 0.23 * deployment,
    );
    chassis.current.position.y = 0.18 * (1 - deployment);
  });

  useLayoutEffect(() => {
    body.current?.traverse((part) => {
      if (!(part instanceof Mesh) || Array.isArray(part.material)) return;
      part.renderOrder = 20;
      part.material.stencilWrite = true;
      part.material.stencilRef = 1;
      part.material.stencilZPass = ReplaceStencilOp;
    });
  }, []);

  return (
    <group>
      <group ref={body}>
        <RoverModules assembly={assembly} />
        <group ref={chassis}>
          <RoundedBox
            args={[1.13, 0.24, 1.62]}
            position={[0, -0.12, 0.03]}
            radius={0.11}
            smoothness={3}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#414c3d"
              roughness={0.52}
              metalness={0.43}
            />
          </RoundedBox>
          <RoundedBox
            args={[0.86, 0.17, 0.38]}
            position={[0, -0.01, 0.67]}
            radius={0.06}
            smoothness={3}
            castShadow
          >
            <meshStandardMaterial
              color="#537664"
              metalness={0.27}
              roughness={0.43}
            />
          </RoundedBox>
          <mesh position={[0, 0.245, 0.44]}>
            <boxGeometry args={[0.72, 0.24, 0.044]} />
            <meshStandardMaterial
              color="#304c43"
              metalness={0.38}
              roughness={0.19}
            />
          </mesh>
          {[-0.33, 0.33].map((x) => (
            <group key={x}>
              <mesh position={[x, -0.055, 0.86]}>
                <boxGeometry args={[0.18, 0.076, 0.03]} />
                <meshBasicMaterial color="#a0ffff" toneMapped={false} />
              </mesh>
              <mesh position={[x, -0.064, -0.79]}>
                <boxGeometry args={[0.14, 0.055, 0.03]} />
                <meshBasicMaterial color="#ffadad" toneMapped={false} />
              </mesh>
            </group>
          ))}
          <group ref={wheels}>
            {WHEEL_POSITIONS.map(({ x, z }) => (
              <group key={`${x}:${z}`} position={[x, -0.16, z]}>
                <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                  <cylinderGeometry args={[0.247, 0.247, 0.18, 14]} />
                  <meshStandardMaterial color="#262f27" roughness={0.84} />
                </mesh>
                <mesh
                  position={[Math.sign(x) * 0.096, 0, 0]}
                  rotation={[0, 0, Math.PI / 2]}
                >
                  <cylinderGeometry args={[0.157, 0.157, 0.03, 12]} />
                  <meshStandardMaterial
                    color="#87bfc8"
                    metalness={0.55}
                    roughness={0.36}
                  />
                </mesh>
                <mesh position={[Math.sign(x) * 0.117, 0.055, 0]}>
                  <boxGeometry args={[0.018, 0.075, 0.037]} />
                  <meshBasicMaterial color="#b2fff7" toneMapped={false} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </group>
      <RoverOutline assembly={assembly} />
    </group>
  );
}
