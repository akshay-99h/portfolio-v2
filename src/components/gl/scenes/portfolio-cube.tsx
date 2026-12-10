"use client";

import { RoundedBox } from "@react-three/drei";
import type { RefObject } from "react";
import type { Group, MeshStandardMaterial } from "three";

const CUBE_CELLS = [-1, 1].flatMap((x) =>
  [-1, 1].flatMap((y) => [-1, 1].map((z) => ({ x, y, z }))),
);

const CUBE_FINISHES = ["#b5c1d2", "#d3dbe7", "#95a6bf", "#becbdc"];
const CUBE_SIGNAL = "#315ff1";

function CubeModules({
  modules,
  signalMaterial,
  tone,
}: {
  modules: RefObject<Group | null>;
  signalMaterial?: RefObject<MeshStandardMaterial | null>;
  tone?: "teal";
}) {
  return (
    <group ref={modules}>
      {CUBE_CELLS.map(({ x, y, z }, index) => {
        const signal = x === 1 && y === 1 && z === 1;
        return (
          <RoundedBox
            args={[0.53, 0.53, 0.53]}
            castShadow
            key={`${x}:${y}:${z}`}
            position={[x * 0.283, y * 0.283, z * 0.283]}
            radius={0.046}
            receiveShadow
            smoothness={3}
          >
            <meshStandardMaterial
              color={
                signal
                  ? tone === "teal"
                    ? "#20cdb4"
                    : CUBE_SIGNAL
                  : CUBE_FINISHES[index % 4]
              }
              metalness={signal ? 0.34 : 0.4}
              emissive={signal && tone === "teal" ? "#1da997" : "#000000"}
              emissiveIntensity={tone === "teal" ? 0.54 : 0.24}
              ref={signal ? signalMaterial : undefined}
              roughness={signal ? 0.27 : 0.35}
            />
          </RoundedBox>
        );
      })}
    </group>
  );
}

function StudioLighting() {
  return (
    <>
      <hemisphereLight args={["#dae6ff", "#272d3a", 1.12]} />
      <directionalLight
        castShadow
        color="#fff0dc"
        intensity={3.1}
        position={[-3.5, 6.5, 4]}
        shadow-bias={-0.0004}
        shadow-camera-bottom={-4.5}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={4.5}
        shadow-mapSize={[1024, 1024]}
        shadow-normalBias={0.024}
      />
      <directionalLight
        color="#a9c4ff"
        intensity={1.9}
        position={[2.2, 4, -5]}
      />
      <directionalLight color="#a6bbdf" intensity={0.55} position={[6, 1, 4]} />
    </>
  );
}

export { CUBE_CELLS, CUBE_SIGNAL, CubeModules, StudioLighting };
