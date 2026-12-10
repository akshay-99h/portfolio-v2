"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import {
  Color,
  DoubleSide,
  type Group,
  type InstancedMesh,
  Object3D,
} from "three";
import {
  EAST_BANK_STREETS,
  GLASSWORKS,
  WORLD_TOWERS,
} from "@/lib/data/developer-world";
import type { WorldTheme } from "@/lib/data/world-themes";
import { EastBank } from "./east-bank";

type Point = [number, number, number];

function Solid({
  at,
  size,
  color,
  lit = false,
}: {
  at: Point;
  size: Point;
  color: string;
  lit?: boolean;
}) {
  return (
    <mesh position={at} receiveShadow={!lit}>
      <boxGeometry args={size} />
      {lit ? (
        <meshBasicMaterial color={color} toneMapped={false} />
      ) : (
        <meshStandardMaterial color={color} roughness={0.71} />
      )}
    </mesh>
  );
}

function WindTurbine({ at, height }: { at: Point; height: number }) {
  const rotor = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (rotor.current)
      rotor.current.rotation.z = clock.elapsedTime * 0.47 + height;
  });
  return (
    <group position={at} rotation={[0, 0.86, 0]}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.23, height, 12]} />
        <meshStandardMaterial color="#e1ded5" roughness={0.58} />
      </mesh>
      <Solid at={[0, height, 0]} size={[0.34, 0.26, 0.69]} color="#d8e0d9" />
      <group ref={rotor} position={[0, height, 0.4]}>
        {[0, 1, 2].map((blade) => (
          <group key={blade} rotation={[0, 0, (blade * 2 * Math.PI) / 3]}>
            <mesh position={[0, height * 0.2, 0]} rotation={[0, 0.08, 0.04]}>
              <cylinderGeometry args={[0.025, 0.14, height * 0.37, 6]} />
              <meshStandardMaterial color="#eef1e4" />
            </mesh>
          </group>
        ))}
        <mesh>
          <sphereGeometry args={[0.18, 12, 8]} />
          <meshStandardMaterial color="#b56e50" />
        </mesh>
      </group>
    </group>
  );
}

function Glasshouse({ theme }: { theme: WorldTheme }) {
  return (
    <group
      position={[GLASSWORKS.x, 0.16, GLASSWORKS.z]}
      rotation={[0, GLASSWORKS.yaw, 0]}
    >
      <Solid at={[0, 0.07, 0]} size={[6.5, 0.14, 3.6]} color={theme.shore} />
      {[-1, 1].map((side) => (
        <group key={side} position={[0, 0, 1.63 * side]}>
          {[-3, -2, -1, 1, 2, 3].map((x) => (
            <Solid
              key={x}
              at={[x, 1.12, 0]}
              size={[0.11, 2.18, 0.11]}
              color={theme.trim}
            />
          ))}
          <Solid
            at={[0, 1.04, 0]}
            size={[6.06, 0.08, 0.11]}
            color={theme.trim}
          />
          <Solid
            at={[0, 2.18, 0]}
            size={[6.16, 0.11, 0.13]}
            color={theme.trim}
          />
          <mesh position={[0, 1.42, 0]}>
            <boxGeometry args={[5.92, 1.5, 0.04]} />
            <meshStandardMaterial
              color={theme.glass}
              transparent
              opacity={0.48}
              depthWrite={false}
              roughness={0.22}
              metalness={0.25}
            />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[0, 2.55, side * 0.84]}
          rotation={[side * 0.39, 0, 0]}
        >
          <mesh>
            <boxGeometry args={[6.24, 0.095, 1.83]} />
            <meshStandardMaterial
              color={theme.glass}
              transparent={!theme.snow}
              opacity={theme.snow ? 1 : 0.65}
              roughness={0.27}
            />
          </mesh>
          {[-3, -2, -1, 0, 1, 2, 3].map((x) => (
            <Solid
              key={x}
              at={[x, 0.056, 0]}
              size={[0.07, 0.06, 1.86]}
              color={theme.trim}
            />
          ))}
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[0, 0, side * 0.72]}>
          <Solid at={[0, 0.25, 0]} size={[5, 0.4, 0.62]} color="#8e6e53" />
          <Solid
            at={[0, 0.52, 0]}
            size={[4.84, 0.15, 0.49]}
            color={theme.leaf}
          />
          <Solid
            at={[0, 2.23, 0]}
            size={[5.4, 0.04, 0.06]}
            color={theme.glass}
            lit
          />
        </group>
      ))}
    </group>
  );
}

const NIGHT_LIGHTS = ["#63ffe2", "#ff5571", "#ffc372"] as const;

function CityStreets() {
  return (
    <group position={[43.7, 0.16, -0.25]}>
      {EAST_BANK_STREETS.map(({ x, z, width, depth }) => (
        <Solid
          key={x}
          at={[x - 43.7, 0.018, z + 0.25]}
          size={[width, 0.036, depth]}
          color="#586d83"
        />
      ))}
      <Solid
        at={[1.05, 0.041, 1.61]}
        size={[17.6, 0.057, 0.11]}
        color="#7198ad"
      />
      <Solid
        at={[-4.3, 0.041, -1.61]}
        size={[5.6, 0.057, 0.11]}
        color="#7198ad"
      />
      <Solid at={[5.8, 0.041, -1.61]} size={[8, 0.057, 0.11]} color="#7198ad" />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Solid
            at={[side * 1.62, 0.041, -5.98]}
            size={[0.11, 0.057, 8.78]}
            color="#7198ad"
          />
          {[-5.0, 3.7, 8.0].map((x) => (
            <group key={x} position={[x, 0, side * 1.79]}>
              <Solid
                at={[0, 0.57, 0]}
                size={[0.085, 1.14, 0.085]}
                color="#34485c"
              />
              <Solid
                at={[0, 1.15, side * -0.16]}
                size={[0.12, 0.07, 0.4]}
                color="#74f8e8"
                lit
              />
              <mesh
                position={[0, 0.022, side * -0.2]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <circleGeometry args={[1.12, 28]} />
                <meshBasicMaterial
                  color="#58959d"
                  transparent
                  opacity={0.26}
                  depthWrite={false}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {[-6.5, -4.4, -2.3, 2.35, 4.5, 6.65, 8.8].map((x) => (
        <Solid
          key={x}
          at={[x, 0.043, 0]}
          size={[0.72, 0.01, 0.051]}
          color="#93e6d6"
          lit
        />
      ))}
      {[-1, -0.6, -0.2, 0.2, 0.6, 1].map((x) => (
        <Solid
          key={x}
          at={[x, 0.047, -1.39]}
          size={[0.2, 0.01, 0.72]}
          color="#b0c6bc"
          lit
        />
      ))}
    </group>
  );
}

function NightCity() {
  const windows = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = windows.current;
    if (!mesh) return;
    const transform = new Object3D();
    const color = new Color();
    let tile = 0;
    for (const [
      index,
      [x, z, width, height, depth],
    ] of WORLD_TOWERS.entries()) {
      const levels = Math.floor(height / 0.66);
      for (let floor = 1; floor < levels; floor++) {
        for (let slot = 0; slot < 4; slot++) {
          if ((floor * 5 + slot * 3 + index) % 7 < 2) continue;
          for (const side of [0, 1, 2, 3]) {
            const isEnd = side % 2 === 0;
            const direction = side < 2 ? 1 : -1;
            transform.position.set(
              x +
                (isEnd
                  ? ((slot - 1.5) * width) / 5
                  : direction * (width / 2 + 0.015)),
              floor * 0.66 + 0.3,
              z +
                (isEnd
                  ? direction * (depth / 2 + 0.015)
                  : ((slot - 1.5) * depth) / 5),
            );
            transform.rotation.set(0, isEnd ? 0 : Math.PI / 2, 0);
            transform.scale.set((isEnd ? width : depth) / 9, 0.2, 1);
            transform.updateMatrix();
            mesh.setMatrixAt(tile, transform.matrix);
            mesh.setColorAt(
              tile++,
              color.set(NIGHT_LIGHTS[(index + slot) % 3]),
            );
          }
        }
      }
    }
    mesh.count = tile;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);
  return (
    <>
      <CityStreets />
      {WORLD_TOWERS.map(([x, z, width, height, depth], index) => (
        <group key={x} position={[x, 0.16, z]}>
          <Solid
            at={[0, height / 2, 0]}
            size={[width, height, depth]}
            color={index % 2 ? "#405a70" : "#2c425b"}
          />
          <Solid
            at={[0, height - 0.19, 0]}
            size={[width + 0.12, 0.08, depth + 0.12]}
            color={NIGHT_LIGHTS[index % 3]}
            lit
          />
          <Solid
            at={[0, height + 0.51, 0]}
            size={[0.1, 1.05, 0.1]}
            color="#66728a"
          />
          <Solid
            at={[0, height + 1.03, 0]}
            size={[0.16, 0.11, 0.16]}
            color={NIGHT_LIGHTS[index % 3]}
            lit
          />
          <Solid
            at={[-width * 0.45, height * 0.55, depth / 2 + 0.06]}
            size={[0.055, height * 0.65, 0.04]}
            color={NIGHT_LIGHTS[(index + 1) % 3]}
            lit
          />
        </group>
      ))}
      <instancedMesh ref={windows} args={[undefined, undefined, 3200]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          color="#ffffff"
          side={DoubleSide}
          toneMapped={false}
        />
      </instancedMesh>
      <EastBank />
    </>
  );
}

function FestiveTree({ at, scale }: { at: Point; scale: number }) {
  const bulbs = ["#ffd97c", "#ff6370", "#a7efcf"];
  return (
    <group position={at} scale={scale}>
      <Solid at={[0, 0.21, 0]} size={[0.26, 0.43, 0.31]} color="#7c5745" />
      {[0, 1, 2].map((tier) => (
        <group key={tier} position={[0, 0.85 + tier * 0.58, 0]}>
          <mesh castShadow>
            <coneGeometry args={[1.04 - tier * 0.24, 1.46, 12]} />
            <meshStandardMaterial color={tier === 2 ? "#7c9f91" : "#284e47"} />
          </mesh>
          {Array.from({ length: 9 }, (_, bulb) => {
            const angle = (bulb / 9 + tier * 0.14) * Math.PI * 2;
            const radius = 0.86 - tier * 0.2;
            return (
              <mesh
                key={angle}
                position={[
                  Math.sin(angle) * radius,
                  -0.48,
                  Math.cos(angle) * radius,
                ]}
              >
                <sphereGeometry args={[0.075, 8, 6]} />
                <meshBasicMaterial
                  color={bulbs[(bulb + tier) % 3]}
                  toneMapped={false}
                />
              </mesh>
            );
          })}
        </group>
      ))}
      <mesh position={[0, 2.77, 0]} scale={[0.85, 1.2, 0.6]}>
        <octahedronGeometry args={[0.26]} />
        <meshBasicMaterial color="#ffde81" toneMapped={false} />
      </mesh>
    </group>
  );
}

export function WorldScenery({ theme }: { theme: WorldTheme }) {
  return (
    <>
      {theme.id === "night" && <NightCity />}
      {theme.id === "christmas" && (
        <>
          <FestiveTree at={[4.5, 0.16, 2.9]} scale={1} />
          <FestiveTree at={[-4.9, 0.16, -2.5]} scale={0.7} />
          <FestiveTree at={[6.2, 0.16, -37.3]} scale={1.65} />
        </>
      )}
      <WindTurbine at={[-11.5, 0.16, -35]} height={4.85} />
      <WindTurbine at={[-8.4, 0.16, -42.3]} height={5.65} />
      <WindTurbine at={[13.2, 0.16, -37.2]} height={4.3} />
      <Glasshouse theme={theme} />
      <group position={[66, 0.16, 27.55]}>
        <Solid at={[0, 0.02, 0]} size={[12.5, 0.07, 1.4]} color={theme.shore} />
        {[-5, -2.5, 0, 2.5, 5].map((x) => (
          <group key={x}>
            <Solid
              at={[x, 0.32, 0.72]}
              size={[0.11, 0.64, 0.11]}
              color={theme.trim}
            />
            <Solid
              at={[x, 0.67, 0.72]}
              size={[0.14, 0.09, 0.13]}
              color={theme.glass}
              lit
            />
          </group>
        ))}
        <Solid
          at={[0, 0.6, 0.72]}
          size={[10.1, 0.056, 0.06]}
          color={theme.trim}
        />
      </group>
    </>
  );
}
