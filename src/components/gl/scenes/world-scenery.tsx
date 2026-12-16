"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { type Group, type InstancedMesh, Object3D, type Texture } from "three";
import {
  EAST_BANK_STREETS,
  GLASSWORKS,
  WORLD_TOWERS,
} from "@/lib/data/developer-world";
import type { WorldTheme } from "@/lib/data/world-themes";
import { EastBank } from "./east-bank";
import { skyMapping } from "./world-sky";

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

// Scale the facade grid in world units so windows stay the same size on
// large and small towers. Every building shares a single box and material.
function NightCity({ panorama }: { panorama: Texture }) {
  const towers = useRef<InstancedMesh>(null);
  const uniforms = useMemo(
    () => ({
      panorama: { value: panorama },
      skylineScale: { value: 2.6 },
    }),
    [panorama],
  );
  useLayoutEffect(() => {
    const mesh = towers.current;
    if (!mesh) return;
    const transform = new Object3D();
    WORLD_TOWERS.forEach(([x, z, width, height, depth], i) => {
      transform.position.set(x, 0.16 + height / 2, z);
      transform.scale.set(width, height, depth);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  return (
    <>
      <CityStreets />
      <instancedMesh
        ref={towers}
        args={[undefined, undefined, WORLD_TOWERS.length]}
        castShadow
      >
        <boxGeometry />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={`
            varying vec3 wall;
            varying vec3 world;
            varying vec2 grid;
            void main(){
              wall = normal;
              vec3 span = vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
              float width = abs(normal.x) > .5 ? span.z : span.x;
              grid = uv * max(vec2(1.),floor(vec2(width/.21, span.y/.35)));
              vec4 p = modelMatrix * instanceMatrix * vec4(position,1.);
              world = p.xyz;
              gl_Position = projectionMatrix * viewMatrix * p;
            }
          `}
          fragmentShader={`
            ${skyMapping}
            varying vec3 wall;
            varying vec3 world;
            varying vec2 grid;
            float room(vec2 p){
              vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
              q += dot(q,q.yzx+33.33);
              return fract((q.x+q.y)*q.z);
            }
            void main(){
              vec3 view = normalize(world-cameraPosition);
              vec3 glass = skyColor(reflect(view,wall)) * (.13 + .42*pow(1.-abs(dot(view,wall)),3.));
              vec2 cell = floor(grid);
              float seed = dot(world,wall);
              float office = room(vec2(floor(cell.x/3.),cell.y)+seed);
              float brightness = room(cell+seed);
              vec2 pane = fract(grid);
              vec2 border = min(pane,1.-pane);
              vec2 aa = max(vec2(.001), .5*fwidth(grid));
              vec2 mask = smoothstep(vec2(.045,.13)-aa,vec2(.045,.13)+aa,border);
              float lights = smoothstep(.5,.68,office) * (.08+.75*brightness*brightness);
              vec3 tint = office>.8 ? vec3(1.,.68,.39) : vec3(.42,.77,1.);
              vec3 interior = lights*tint*(.35+.65*pane.y);
              vec3 frame = vec3(.009,.018,.032);
              vec3 color = mix(frame, glass+interior+vec3(.002,.01,.019), mask.x*mask.y);
              if(abs(wall.y)>.5) color=frame;
              gl_FragColor = vec4(mix(color,vec3(.045,.098,.145), smoothstep(21.,90.,length(world-cameraPosition))),1.);
              #include <colorspace_fragment>
            }
          `}
        />
      </instancedMesh>
      {WORLD_TOWERS.map(([x, z, width, height, depth], index) => (
        <group key={x} position={[x, 0.16, z]}>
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

export function WorldScenery({
  theme,
  panorama,
}: {
  theme: WorldTheme;
  panorama: Texture;
}) {
  return (
    <>
      {theme.id === "night" && <NightCity panorama={panorama} />}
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
