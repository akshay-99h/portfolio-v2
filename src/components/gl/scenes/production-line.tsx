"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useRef } from "react";
import {
  CatmullRomCurve3,
  type Group,
  MathUtils,
  type MeshStandardMaterial,
  Vector3,
} from "three";

import { SceneCanvas } from "@/components/gl/scene-canvas";
import {
  CUBE_CELLS,
  CUBE_SIGNAL,
  CubeModules,
  StudioLighting,
} from "@/components/gl/scenes/portfolio-cube";

type ProductionLineSceneProps = {
  connect: (refresh: () => void) => () => void;
  onUnavailable: () => void;
  progressRef: RefObject<number>;
};

const POSES = [
  {
    x: -2.48,
    lift: 0.23,
    spread: 0.1,
    yaw: -0.2,
    sheets: 1,
    blueprint: 0,
    scanner: 0,
    export: 0,
    feedback: 0,
    cameraX: 4.4,
  },
  {
    x: -1.55,
    lift: 0.47,
    spread: 1.28,
    yaw: -0.1,
    sheets: 0,
    blueprint: 1,
    scanner: 0,
    export: 0,
    feedback: 0,
    cameraX: 4.7,
  },
  {
    x: -0.65,
    lift: 0.16,
    spread: 0,
    yaw: 0.1,
    sheets: 0,
    blueprint: 0,
    scanner: 0,
    export: 0,
    feedback: 0,
    cameraX: 4.2,
  },
  {
    x: 0.78,
    lift: 0.18,
    spread: 0,
    yaw: 0.08,
    sheets: 0,
    blueprint: 0,
    scanner: 1,
    export: 0,
    feedback: 0,
    cameraX: 3.7,
  },
  {
    x: 2.18,
    lift: 0.29,
    spread: 0,
    yaw: 0.43,
    sheets: 0,
    blueprint: 0,
    scanner: 0,
    export: 1,
    feedback: 0,
    cameraX: 4.6,
  },
  {
    x: 1.65,
    lift: 0.16,
    spread: 0,
    yaw: 0.2,
    sheets: 0,
    blueprint: 0,
    scanner: 0,
    export: 0,
    feedback: 1,
    cameraX: 4.1,
  },
] as const;

const ROLLERS = Array.from({ length: 17 }, (_, index) => (index - 8) * 0.41);
const CAMERA_RIGHT = new Vector3();

const RETURN_PATH = new CatmullRomCurve3([
  new Vector3(2.5, 0.22, -0.85),
  new Vector3(2.62, 0.22, -1.55),
  new Vector3(1.72, 0.22, -1.98),
  new Vector3(-1.86, 0.22, -1.98),
  new Vector3(-2.7, 0.22, -1.5),
  new Vector3(-2.58, 0.22, -0.85),
]);

const PALETTE = {
  machine: "#27364a",
  roller: "#7d95b2",
  rail: "#546d89",
  signal: CUBE_SIGNAL,
  paper: "#dbe3f5",
  alert: "#e55845",
};

function Conveyor() {
  return (
    <>
      <RoundedBox
        args={[7.45, 0.27, 2.2]}
        castShadow
        radius={0.08}
        smoothness={3}
      >
        <meshStandardMaterial
          color={PALETTE.machine}
          metalness={0.24}
          roughness={0.58}
        />
      </RoundedBox>
      {ROLLERS.map((x) => (
        <mesh
          key={x}
          position={[x, 0.21, 0]}
          receiveShadow
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.11, 0.11, 1.89, 12]} />
          <meshStandardMaterial
            color={PALETTE.roller}
            metalness={0.42}
            roughness={0.37}
          />
        </mesh>
      ))}
      {[-1.03, 1.03].map((z) => (
        <RoundedBox
          key={z}
          args={[7.35, 0.19, 0.15]}
          position={[0, 0.2, z]}
          radius={0.04}
          smoothness={2}
        >
          <meshStandardMaterial
            color={PALETTE.rail}
            metalness={0.25}
            roughness={0.58}
          />
        </RoundedBox>
      ))}
      {[-2.66, 2.66].map((x) => (
        <RoundedBox
          key={x}
          args={[0.39, 0.36, 1.82]}
          position={[x, -0.24, 0]}
          radius={0.055}
          smoothness={2}
        >
          <meshStandardMaterial
            color={PALETTE.machine}
            metalness={0.22}
            roughness={0.64}
          />
        </RoundedBox>
      ))}
    </>
  );
}

function Machine({
  connect,
  onUnavailable,
  progressRef,
}: ProductionLineSceneProps) {
  const rig = useRef<Group>(null);
  const part = useRef<Group>(null);
  const modules = useRef<Group>(null);
  const sheets = useRef<Group>(null);
  const blueprint = useRef<Group>(null);
  const scanner = useRef<Group>(null);
  const scanBeam = useRef<Group>(null);
  const exportPaper = useRef<Group>(null);
  const feedback = useRef<Group>(null);
  const signalMaterial = useRef<MeshStandardMaterial>(null);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const canvas = gl.domElement;
    const disconnect = connect(invalidate);
    canvas.addEventListener("webglcontextlost", onUnavailable);
    return () => {
      canvas.removeEventListener("webglcontextlost", onUnavailable);
      disconnect();
    };
  }, [connect, gl, invalidate, onUnavailable]);

  useFrame(({ camera, size }) => {
    const progress = MathUtils.clamp(progressRef.current, 0, POSES.length - 1);
    const index = Math.floor(progress);
    const from = POSES[index];
    const to = POSES[Math.min(index + 1, POSES.length - 1)];
    const blend = MathUtils.smoothstep(progress - index, 0, 1);
    const x = MathUtils.lerp(from.x, to.x, blend);
    const lift = MathUtils.lerp(from.lift, to.lift, blend);
    const spread = MathUtils.lerp(from.spread, to.spread, blend);
    const inspect = MathUtils.lerp(from.scanner, to.scanner, blend);

    const aspect = size.width / size.height;
    const distance = 9.75 + Math.max(0, 1.65 - aspect) * 2.4;
    camera.position.set(
      MathUtils.lerp(from.cameraX, to.cameraX, blend) + x * 0.26,
      3.85 + inspect * 0.5,
      distance,
    );
    camera.lookAt(x * 0.21, 0.34, 0);
    camera.updateMatrixWorld();
    const viewWidth =
      2 *
      Math.tan(MathUtils.degToRad(17.5)) *
      camera.position.length() *
      aspect;
    CAMERA_RIGHT.setFromMatrixColumn(camera.matrixWorld, 0);
    rig.current?.position.copy(CAMERA_RIGHT).multiplyScalar(viewWidth * 0.17);

    part.current?.position.set(x, 0.73 + lift, 0);
    if (part.current)
      part.current.rotation.y = MathUtils.lerp(from.yaw, to.yaw, blend);

    modules.current?.children.forEach((module, moduleIndex) => {
      const corner = CUBE_CELLS[moduleIndex];
      module.position.set(
        corner.x * (0.283 + spread * 0.19),
        corner.y * (0.283 + spread * 0.19),
        corner.z * (0.283 + spread * 0.16),
      );
    });

    if (signalMaterial.current) {
      const signal = inspect > 0.58 ? PALETTE.alert : PALETTE.signal;
      signalMaterial.current.color.set(signal);
      signalMaterial.current.emissive.set(signal);
      signalMaterial.current.emissiveIntensity = 0.1 + inspect * 0.16;
    }

    animateStation(
      sheets.current,
      MathUtils.lerp(from.sheets, to.sheets, blend),
    );
    animateStation(
      blueprint.current,
      MathUtils.lerp(from.blueprint, to.blueprint, blend),
    );
    animateStation(scanner.current, inspect);
    animateStation(
      exportPaper.current,
      MathUtils.lerp(from.export, to.export, blend),
    );
    animateStation(
      feedback.current,
      MathUtils.lerp(from.feedback, to.feedback, blend),
    );

    if (scanBeam.current) {
      scanBeam.current.position.y = 0.39 + inspect * 0.32;
    }
  });

  return (
    <>
      <StudioLighting />
      <group ref={rig}>
        <Conveyor />

        <group ref={sheets} position={[-3.12, 0.4, 0.61]}>
          {[-0.08, 0, 0.08].map((height, index) => (
            <RoundedBox
              key={height}
              args={[0.8, 0.04, 0.64]}
              position={[height, height, 0]}
              radius={0.015}
              rotation={[0, -0.2 + index * 0.17, 0]}
              smoothness={2}
            >
              <meshStandardMaterial
                color={index === 2 ? PALETTE.signal : PALETTE.paper}
                roughness={0.77}
              />
            </RoundedBox>
          ))}
        </group>

        <group ref={part}>
          <group ref={blueprint}>
            <mesh>
              <boxGeometry args={[1.98, 1.98, 1.92]} />
              <meshBasicMaterial
                color={PALETTE.signal}
                opacity={0.26}
                transparent
                wireframe
              />
            </mesh>
          </group>

          <CubeModules modules={modules} signalMaterial={signalMaterial} />
        </group>

        <group ref={scanner} position={[0.81, 0.29, 0]}>
          {[-0.8, 0.8].map((z) => (
            <RoundedBox
              key={z}
              args={[0.13, 1.6, 0.14]}
              position={[0, 0.76, z]}
              radius={0.025}
              smoothness={2}
            >
              <meshStandardMaterial
                color={PALETTE.rail}
                metalness={0.28}
                roughness={0.58}
              />
            </RoundedBox>
          ))}
          <RoundedBox
            args={[0.15, 0.15, 1.74]}
            position={[0, 1.55, 0]}
            radius={0.025}
            smoothness={2}
          >
            <meshStandardMaterial
              color={PALETTE.rail}
              metalness={0.28}
              roughness={0.58}
            />
          </RoundedBox>
          <group ref={scanBeam}>
            <mesh>
              <boxGeometry args={[0.05, 0.045, 1.55]} />
              <meshBasicMaterial
                color={PALETTE.alert}
                opacity={0.84}
                transparent
              />
            </mesh>
          </group>
        </group>

        <group
          ref={exportPaper}
          position={[2.95, 1.23, 0.59]}
          rotation={[0.08, -0.15, -0.12]}
        >
          <RoundedBox args={[0.72, 0.89, 0.045]} radius={0.055} smoothness={2}>
            <meshStandardMaterial color={PALETTE.paper} roughness={0.74} />
          </RoundedBox>
          {[0.22, 0.04, -0.14].map((y, index) => (
            <mesh key={y} position={[-0.035, y, 0.025]}>
              <boxGeometry args={[index === 0 ? 0.4 : 0.46, 0.035, 0.012]} />
              <meshBasicMaterial color={PALETTE.signal} />
            </mesh>
          ))}
        </group>

        <group ref={feedback}>
          <mesh>
            <tubeGeometry args={[RETURN_PATH, 40, 0.04, 6, false]} />
            <meshStandardMaterial
              color={PALETTE.signal}
              emissive={PALETTE.signal}
              emissiveIntensity={0.2}
            />
          </mesh>
          {[0.03, 0.27, 0.5, 0.73, 0.97].map((t) => (
            <mesh key={t} position={RETURN_PATH.getPoint(t)}>
              <sphereGeometry args={[0.078, 12, 8]} />
              <meshStandardMaterial
                color={PALETTE.signal}
                emissive={PALETTE.signal}
                emissiveIntensity={0.32}
              />
            </mesh>
          ))}
        </group>
        <mesh
          position={[0, -0.44, 0]}
          receiveShadow
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[12, 6]} />
          <shadowMaterial opacity={0.34} />
        </mesh>
      </group>
    </>
  );
}

function animateStation(station: Group | null, visibility: number) {
  if (!station) return;
  station.visible = visibility > 0.025;
  station.scale.setScalar(MathUtils.lerp(0.82, 1, visibility));
}

export type { ProductionLineSceneProps };

export default function ProductionLineScene(props: ProductionLineSceneProps) {
  return (
    <SceneCanvas className="h-full w-full" fov={35} cameraZ={8.65} shadows>
      <Machine {...props} />
    </SceneCanvas>
  );
}
