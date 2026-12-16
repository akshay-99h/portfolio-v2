"use client";

import { useFrame } from "@react-three/fiber";
import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import {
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

import { coupePanels, SportCoupe, WHEELS } from "./sport-coupe";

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
    for (const panel of Object.values(coupePanels())) append(panel);
    for (const { x, z } of WHEELS) {
      append(
        new CylinderGeometry(0.215, 0.215, 0.185, 12)
          .rotateZ(Math.PI / 2)
          .translate(x, -0.195, z),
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
    blocks.visible = fold < 1;
    if (!blocks.visible) return;
    const mix = (a: number, b: number) => MathUtils.lerp(a, b, fold);
    for (const [i, { x, y, z }] of WORLD_MODULES.entries()) {
      matrix.position.set(
        mix(x * 0.343, x * 0.296),
        mix(0.27 - y * 0.343, -0.09 - y * 0.08),
        mix(z * 0.343, z * 0.323 - 0.086),
      );
      matrix.scale.set(mix(0.332, 0.288), mix(0.332, 0.076), mix(0.332, 0.313));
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
  night,
}: {
  wheels: RefObject<Group | null>;
  night: boolean;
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
          <SportCoupe wheels={wheels} night={night} />
        </group>
      </group>
      <RoverOutline assembly={assembly} />
    </group>
  );
}
