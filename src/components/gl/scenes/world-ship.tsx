"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { ExtrudeGeometry, Shape } from "three";
import { WORLD_DOCKS } from "@/lib/data/developer-world";

export function WorldShip() {
  const outline = useMemo(() => {
    const shape = new Shape();
    shape.moveTo(-0.48, -0.89);
    shape.lineTo(0.48, -0.89);
    shape.lineTo(0.57, 0.32);
    shape.lineTo(0.36, 0.83);
    shape.lineTo(0, 1.11);
    shape.lineTo(-0.36, 0.83);
    shape.lineTo(-0.57, 0.32);
    shape.closePath();
    return new ExtrudeGeometry(shape, {
      depth: 0.25,
      bevelEnabled: true,
      bevelSize: 0.075,
      bevelThickness: 0.065,
      bevelSegments: 2,
    });
  }, []);

  useEffect(() => () => outline.dispose(), [outline]);

  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.26, 0]}>
        <primitive object={outline} attach="geometry" />
        <meshStandardMaterial
          color="#506a52"
          metalness={0.47}
          roughness={0.46}
        />
      </mesh>
      <RoundedBox
        args={[0.78, 0.35, 0.84]}
        position={[0, 0.42, -0.21]}
        radius={0.11}
        smoothness={2}
      >
        <meshStandardMaterial
          color="#334738"
          metalness={0.49}
          roughness={0.26}
        />
      </RoundedBox>
      <mesh position={[0, 0.47, 0.22]}>
        <boxGeometry args={[0.54, 0.13, 0.06]} />
        <meshBasicMaterial color="#91fff4" toneMapped={false} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.49, 0.26, 0.14]}>
          <boxGeometry args={[0.07, 0.06, 0.82]} />
          <meshBasicMaterial
            color={side < 0 ? "#ffc68a" : "#82ebec"}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

export function WorldDocks() {
  return WORLD_DOCKS.map(({ id, land, water, yaw }) => {
    const x = (land[0] + water[0]) / 2;
    const z = (land[1] + water[1]) / 2;
    return (
      <group key={id}>
        <group position={[x, 0.06, z]} rotation={[0, yaw, 0]}>
          <mesh receiveShadow>
            <boxGeometry
              args={[
                1.04,
                0.18,
                Math.hypot(water[0] - land[0], water[1] - land[1]),
              ]}
            />
            <meshStandardMaterial
              color="#78715a"
              roughness={0.54}
              metalness={0.35}
            />
          </mesh>
          {[-0.43, 0.43].map((side) => (
            <group key={side} position={[side, 0, 1.48]}>
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[0.075, 0.09, 0.6, 8]} />
                <meshStandardMaterial
                  color="#cbbaa0"
                  metalness={0.4}
                  roughness={0.49}
                />
              </mesh>
              <mesh position={[0, 0.49, 0]}>
                <sphereGeometry args={[0.091, 8, 6]} />
                <meshBasicMaterial color="#82ebec" toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    );
  });
}
