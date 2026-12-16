"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type Group,
  MathUtils,
  OrthographicCamera,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from "three";

const WIDTH = 1.66;
const HEIGHT = WIDTH / 1.6;

export function ProjectExhibit({
  src,
  position,
  yaw,
  screenHeight = 1.12,
  glow,
  featured,
  followCamera,
  lowered,
  onOpen,
}: {
  src: string;
  position: readonly [number, number, number];
  yaw: number;
  screenHeight?: number;
  glow: string;
  featured: boolean;
  followCamera: boolean;
  lowered: boolean;
  onOpen: () => void;
}) {
  const [screenshot, setScreenshot] = useState<Texture | null>(null);
  const [hovered, setHovered] = useState(false);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const stand = useRef<Group>(null);
  const swivel = useRef<Group>(null);
  const face = useRef<Group>(null);
  const sightline = useMemo(() => new Vector3(), []);
  const lit = featured || hovered;
  const stemHeight = screenHeight - HEIGHT / 2 - 0.1;

  useFrame(({ camera }, delta) => {
    if (!swivel.current || !face.current || !stand.current) return;
    // Lower the other displays into their pedestals when the guided camera focuses on a project.
    const targetHeight = lowered ? 0.06 : 1;
    const height = MathUtils.damp(
      stand.current.scale.y,
      targetHeight,
      14,
      delta,
    );
    stand.current.scale.y = height;
    if (Math.abs(targetHeight - height) > 0.004) invalidate();
    if (camera instanceof OrthographicCamera) {
      camera.getWorldDirection(sightline).negate();
    } else {
      sightline.set(
        camera.position.x - position[0],
        camera.position.y - position[1] - screenHeight,
        camera.position.z - position[2],
      );
    }
    const range = Math.hypot(sightline.x, sightline.z);
    const tracking = followCamera && range > 0.26;
    const target = tracking ? Math.atan2(sightline.x, sightline.z) : yaw;
    const turn =
      MathUtils.euclideanModulo(
        target - swivel.current.rotation.y + Math.PI,
        Math.PI * 2,
      ) - Math.PI;
    const pitch = tracking
      ? MathUtils.clamp(Math.atan2(-sightline.y, range), -0.99, 0.19)
      : -0.14;
    const lift = pitch - face.current.rotation.x;
    const ease = 1 - Math.exp(-15 * Math.min(delta || 1 / 60, 0.045));
    swivel.current.rotation.y += turn * ease;
    face.current.rotation.x += lift * ease;
    if (Math.abs(turn) + Math.abs(lift) > 0.007) invalidate();
  });

  useEffect(() => {
    let mounted = true;
    const texture = new TextureLoader().load(src, (image) => {
      if (!mounted) return;
      image.colorSpace = SRGBColorSpace;
      image.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
      const visibleHeight = Math.min(
        1,
        image.image.width / (1.6 * image.image.height),
      );
      image.repeat.y = visibleHeight;
      image.offset.y = 1 - visibleHeight;
      setScreenshot(image);
    });

    return () => {
      mounted = false;
      texture.dispose();
    };
  }, [gl, src]);

  useEffect(() => {
    if (!hovered) return;
    const canvas = gl.domElement;
    const cursor = canvas.style.cursor;
    canvas.style.cursor = "pointer";
    return () => {
      canvas.style.cursor = cursor;
    };
  }, [gl, hovered]);

  return (
    <group position={[...position]}>
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.63, 0.1, 8]} />
        <meshStandardMaterial
          color="#364536"
          roughness={0.68}
          metalness={0.32}
        />
      </mesh>
      <mesh position={[0, 0.115, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.46, 0.48, 32]} />
        <meshBasicMaterial color={glow} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.027, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.61, 0.71, 36]} />
        <meshBasicMaterial
          color={glow}
          transparent
          opacity={lit ? 0.43 : 0.12}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>
      <group ref={stand}>
        <mesh position={[0, 0.1 + stemHeight / 2, -0.05]} castShadow>
          <cylinderGeometry args={[0.1, 0.21, stemHeight, 6]} />
          <meshStandardMaterial
            color="#5e6750"
            metalness={0.46}
            roughness={0.44}
          />
        </mesh>
        <group
          ref={swivel}
          position={[0, screenHeight, 0]}
          rotation={[0, yaw, 0]}
        >
          <group ref={face} rotation={[-0.14, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[WIDTH + 0.16, HEIGHT + 0.16, 0.115]} />
              <meshStandardMaterial
                color="#27362d"
                metalness={0.45}
                roughness={0.42}
              />
            </mesh>
            <mesh position={[0, 0, 0.064]}>
              <planeGeometry args={[WIDTH + 0.052, HEIGHT + 0.052]} />
              <meshBasicMaterial
                color={lit ? glow : "#557767"}
                toneMapped={false}
              />
            </mesh>
            {/* biome-ignore lint/a11y/noStaticElementInteractions: The chapter also includes a keyboard-accessible project link. */}
            <mesh
              position={[0, 0, 0.069]}
              onPointerOver={() => setHovered(true)}
              onPointerOut={() => setHovered(false)}
              onClick={(event) => {
                if (event.delta > 5) return;
                event.stopPropagation();
                onOpen();
              }}
            >
              <planeGeometry args={[WIDTH, HEIGHT]} />
              <meshBasicMaterial
                key={screenshot ? "display" : "standby"}
                color={lit && screenshot ? "#ffffff" : "#a4ad93"}
                map={screenshot}
                toneMapped={false}
              />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[
                  side * (WIDTH / 2 + 0.035),
                  -HEIGHT / 2 - 0.04,
                  0.085,
                ]}
              >
                <boxGeometry args={[0.17, 0.075, 0.07]} />
                <meshBasicMaterial color={glow} toneMapped={false} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}
