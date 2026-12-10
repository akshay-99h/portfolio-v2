"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useRef } from "react";
import { type Group, MathUtils, Vector3 } from "three";

import { SceneCanvas } from "@/components/gl/scene-canvas";
import {
  CUBE_CELLS,
  CubeModules,
  StudioLighting,
} from "@/components/gl/scenes/portfolio-cube";

type LandingCubePose = {
  scroll: number;
  pointerX: number;
  pointerY: number;
};

type LandingCubeProps = {
  connect: (refresh: () => void) => () => void;
  onUnavailable: () => void;
  pose: RefObject<LandingCubePose>;
};

const CAMERA_RIGHT = new Vector3();
const ROLLERS = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

function LandingCubeModel({ connect, onUnavailable, pose }: LandingCubeProps) {
  const rig = useRef<Group>(null);
  const assembly = useRef<Group>(null);
  const modules = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const canvas = useThree((state) => state.gl.domElement);

  useEffect(() => {
    const disconnect = connect(invalidate);
    canvas.addEventListener("webglcontextlost", onUnavailable);
    return () => {
      canvas.removeEventListener("webglcontextlost", onUnavailable);
      disconnect();
    };
  }, [canvas, connect, invalidate, onUnavailable]);

  useFrame(({ camera, size }) => {
    const { scroll, pointerX, pointerY } = pose.current;
    const look = MathUtils.smoothstep(scroll, 0, 0.92);
    const distance = 8.3 - look * 1.05;
    camera.position.set(
      2.75 - look * 0.95 + pointerX * 0.13,
      1.75 + look * 1.1 + pointerY * 0.11,
      distance,
    );
    camera.lookAt(0, 0.03, 0);
    camera.updateMatrixWorld();
    const viewWidth =
      2 *
      Math.tan(MathUtils.degToRad(16)) *
      camera.position.length() *
      (size.width / size.height);
    CAMERA_RIGHT.setFromMatrixColumn(camera.matrixWorld, 0);
    rig.current?.position.copy(CAMERA_RIGHT).multiplyScalar(viewWidth * 0.23);

    if (assembly.current) {
      assembly.current.rotation.set(
        -0.14 + look * 0.11 - pointerY * 0.07,
        -0.42 + look * 0.56 + pointerX * 0.11,
        0.14 - look * 0.2,
      );
      assembly.current.position.y = 0.72 - look * 0.25;
    }

    const spread = 0.37 - look * 0.075;
    modules.current?.children.forEach((module, index) => {
      const { x, y, z } = CUBE_CELLS[index];
      module.position.set(
        x * spread,
        y * (spread + (index === 7 ? (1 - look) * 0.17 : 0)),
        z * spread,
      );
    });
  });

  return (
    <>
      <StudioLighting />
      <group ref={rig}>
        <group position={[0, -0.77, 0]} rotation={[0, -0.17, 0]}>
          <RoundedBox
            args={[3.45, 0.18, 1.98]}
            castShadow
            radius={0.085}
            receiveShadow
            smoothness={3}
          >
            <meshStandardMaterial
              color="#202c3c"
              metalness={0.47}
              roughness={0.36}
            />
          </RoundedBox>
          {ROLLERS.map((index) => (
            <mesh
              key={index}
              position={[index * 0.273, 0.095, 0]}
              receiveShadow
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.105, 0.105, 1.58, 12]} />
              <meshStandardMaterial
                color="#5e7289"
                metalness={0.46}
                roughness={0.37}
              />
            </mesh>
          ))}
          {[-0.91, 0.91].map((z) => (
            <RoundedBox
              args={[3.38, 0.16, 0.115]}
              key={z}
              position={[0, 0.13, z]}
              radius={0.036}
              receiveShadow
              smoothness={2}
            >
              <meshStandardMaterial
                color="#596b84"
                metalness={0.4}
                roughness={0.35}
              />
            </RoundedBox>
          ))}
        </group>
        <group position={[0, 0.72, 0]} ref={assembly} scale={1.53}>
          <CubeModules modules={modules} />
        </group>
        <mesh
          position={[0, -0.91, 0]}
          receiveShadow
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[7, 5]} />
          <shadowMaterial opacity={0.38} />
        </mesh>
      </group>
    </>
  );
}

export type { LandingCubePose, LandingCubeProps };

export default function LandingCube(props: LandingCubeProps) {
  return (
    <SceneCanvas className="h-full w-full" fov={32} shadows>
      <LandingCubeModel {...props} />
    </SceneCanvas>
  );
}
