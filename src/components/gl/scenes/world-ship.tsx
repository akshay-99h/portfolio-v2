"use client";

import { useFrame } from "@react-three/fiber";
import { type RefObject, useMemo, useRef } from "react";
import { type Group, Quaternion, Vector3 } from "three";
import { WORLD_DOCKS } from "@/lib/data/developer-world";
import { type VehicleMesh, VehicleParts } from "./vehicle-mesh";

const WHITE = "#f2f1eb",
  BRASS = "#d8b079",
  GLASS = "#10283c",
  STEEL = "#bfcdd1",
  TEAK = "#b97942";
const SIDES = [-1, 1];

function launch(m: VehicleMesh) {
  m.loft(
    [
      [-1.34, -0.06, 0.495, 0.31],
      [-1.17, -0.06, 0.56, 0.32],
      [-0.56, -0.05, 0.64, 0.32],
      [0.41, -0.02, 0.62, 0.31],
      [1.03, 0.04, 0.43, 0.28],
      [1.44, 0.21, 0.19, 0.16],
      [1.68, 0.34, 0.012, 0.055],
    ],
    "#0f3648",
    0.56,
  );
  m.loft(
    [
      [-1.32, 0.216, 0.515, 0.045],
      [-1.14, 0.22, 0.571, 0.05],
      [-0.55, 0.237, 0.65, 0.049],
      [0.43, 0.26, 0.632, 0.048],
      [1.04, 0.3, 0.44, 0.046],
      [1.45, 0.35, 0.2, 0.041],
      [1.69, 0.387, 0.008, 0.032],
    ],
    WHITE,
    0.42,
  );
  m.loft(
    [
      [-1.334, 0.165, 0.513, 0.018],
      [-1.15, 0.175, 0.574, 0.016],
      [-0.55, 0.187, 0.653, 0.015],
      [0.43, 0.21, 0.63, 0.014],
      [1.04, 0.246, 0.448, 0.014],
      [1.45, 0.306, 0.2, 0.014],
      [1.67, 0.36, 0.012, 0.014],
    ],
    BRASS,
    0.45,
  );
  // Teak swimming platform, aft lounge and companion seats.
  m.box([1.08, 0.08, 0.24], [0, 0.111, -1.413], WHITE);
  for (let i = 0; i < 13; i++) {
    const x = i * 0.077 - 0.462;
    m.box([0.071, 0.017, 0.219], [x, 0.159, -1.42], TEAK);
    m.box([0.071, 0.021, 0.83], [x, 0.27, -0.91], TEAK);
  }
  for (const s of SIDES) {
    m.box([0.4, 0.122, 0.33], [s * 0.214, 0.335, -1.028], "#ffeed1");
    m.box(
      [0.395, 0.213, 0.092],
      [s * 0.213, 0.4, -0.844],
      "#d19665",
      [-0.12, 0, 0],
    );
    m.box([0.077, 0.12, 0.76], [s * 0.49, 0.315, -0.93], WHITE);
    m.box([0.311, 0.14, 0.32], [s * 0.21, 0.365, -0.21], "#fedeb5");
    m.box(
      [0.31, 0.254, 0.077],
      [s * 0.21, 0.48, -0.362],
      "#f4b681",
      [-0.14, 0, 0],
    );
    // Double stainless handrails trace the bow.
    const edge = [
      [0.55, -1.1, 0.326],
      [0.633, -0.37, 0.371],
      [0.595, 0.5, 0.404],
      [0.396, 1.06, 0.449],
      [0.203, 1.39, 0.49],
      [0, 1.577, 0.512],
    ];
    for (const [i, [x, z, y]] of edge.entries()) {
      m.rod([s * x, y - 0.13, z], [s * x, y, z], 0.01, STEEL);
      if (i) {
        const [px, pz, py] = edge[i - 1];
        m.rod([s * px, py, pz], [s * x, y, z], 0.014, STEEL);
      }
    }
    m.box(
      [0.035, 0.048, 0.68],
      [s * 0.644, 0.061, -0.13],
      GLASS,
      [0, 0, 0.11 * s],
      "glass",
    );
    m.box(
      [0.105, 0.035, 0.051],
      [s * 0.365, 0.239, -1.343],
      "#ff5129",
      [0, 0, 0],
      "lamp",
    );
    m.rod([s * 0.42, 0.296, -0.615], [s * 0.356, 0.843, -0.343], 0.035, WHITE);
    m.rod([s * 0.486, 0.32, 0.332], [s * 0.36, 0.81, 0.098], 0.022, STEEL);
    m.sphere(
      [0.031, 0.019, 0.064],
      [s * 0.423, 0.85, 0.095],
      s > 0 ? "#ff3e39" : "#1effbf",
      "lamp",
    );
  }
  // Wraparound windscreen, hardtop and electronics.
  m.loft(
    [
      [-0.26, 0.461, 0.45, 0.15],
      [0.16, 0.54, 0.488, 0.281],
      [0.31, 0.502, 0.461, 0.218],
      [0.626, 0.365, 0.335, 0.068],
    ],
    GLASS,
    0.62,
    "glass",
  );
  m.loft(
    [
      [-0.61, 0.813, 0.373, 0.013],
      [-0.46, 0.835, 0.44, 0.043],
      [0.09, 0.853, 0.44, 0.043],
      [0.345, 0.84, 0.345, 0.013],
    ],
    WHITE,
    0.52,
  );
  m.box([0.516, 0.019, 0.388], [0, 0.89, -0.053], GLASS, [0, 0, 0], "glass");
  m.rod([0, 0.858, -0.398], [0, 0.99, -0.441], 0.025, STEEL);
  m.rod([0, 0.972, -0.442], [0, 1.037, -0.442], 0.094, WHITE);
  m.rod([0.275, 0.85, -0.39], [0.28, 1.169, -0.462], 0.009, STEEL);
  m.sphere([0.022, 0.022, 0.022], [0.28, 1.169, -0.462], "#fff6bf", "lamp");
  m.box([0.498, 0.027, 0.537], [0, 0.345, 0.92], TEAK, [-0.074, 0, 0]);
  m.box(
    [0.346, 0.02, 0.266],
    [0, 0.372, 0.891],
    GLASS,
    [-0.074, 0, 0],
    "glass",
  );
  m.rod([0, 0.382, -1.201], [0, 0.382, -1.37], 0.018, STEEL);
}

function marina(m: VehicleMesh) {
  for (const { land, water, yaw } of WORLD_DOCKS) {
    const length = Math.hypot(water[0] - land[0], water[1] - land[1]) - 1.34;
    const x = land[0] + (Math.sin(yaw) * length) / 2;
    const z = land[1] + (Math.cos(yaw) * length) / 2;
    const across = Math.abs(Math.sin(yaw)) > 0.5;
    const sign = across ? Math.sign(Math.sin(yaw)) : Math.sign(Math.cos(yaw));
    const count = Math.ceil(length / 0.16);
    m.box(
      across ? [length, 0.16, 1.49] : [1.49, 0.16, length],
      [x, 0.057, z],
      "#473128",
    );
    for (let i = 0; i < count; i++) {
      const offset = ((i + 0.5) / count - 0.5) * length;
      const w = length / count - 0.008;
      m.box(
        across ? [w, 0.051, 1.46] : [1.46, 0.051, w],
        [x + (across ? offset : 0), 0.152, z + (across ? 0 : offset)],
        i % 3 ? "#b67f55" : "#a36842",
      );
    }
    for (const s of SIDES) {
      const px = x + (across ? sign * (length / 2 - 0.084) : s * 0.701);
      const pz = z + (across ? s * 0.701 : sign * (length / 2 - 0.084));
      m.rod([px, -0.61, pz], [px, 0.603, pz], 0.071, "#455662");
      m.rod([px, 0.501, pz], [px, 0.584, pz], 0.076, "#82fff0", 0.076, "lamp");
      m.rod([px, 0.592, pz], [px, 0.636, pz], 0.091, STEEL, 0.034);
      m.rod([px, 0.164, pz], [px, 0.22, pz], 0.115, STEEL);
    }
  }
}

export function WorldDocks() {
  return <VehicleParts build={marina} ground />;
}

type Motion = RefObject<{ speed: number }>;

function Wake({ pose }: { pose: Motion }) {
  const wake = useRef<Group>(null);
  const uniforms = useMemo(
    () => ({ time: { value: 0 }, throttle: { value: 0 } }),
    [],
  );
  const yAxis = useMemo(() => new Vector3(0, 1, 0), []);
  const heading = useMemo(() => new Quaternion(), []);
  useFrame(({ clock }) => {
    const group = wake.current;
    if (!group?.parent) return;
    const speed = Math.max(0, pose.current.speed);
    group.visible = speed > 0.18 && group.parent.visible;
    if (!group.visible) return;
    // Counter the boat's roll and bob so spray meets the water at a fixed height.
    const parent = group.parent;
    heading.setFromAxisAngle(yAxis, parent.rotation.y);
    group.quaternion.copy(parent.quaternion).invert();
    group.position
      .set(0, -0.44 - parent.position.y, 0)
      .applyQuaternion(group.quaternion);
    group.quaternion.multiply(heading);
    uniforms.time.value = clock.elapsedTime;
    uniforms.throttle.value = Math.min(speed / 8, 1);
  });
  return (
    <group ref={wake}>
      <mesh position={[0, 0, -2.71]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.8, 7]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={uniforms}
          fragmentShader={`
        varying vec2 coord;
        uniform float throttle,time;
        void main(){
          float aft=coord.y*7.;
          float x=abs(coord.x-.5)*5.8;
          float ripple=sin(aft*17.-time*14.+sin(26.*x+time)*1.2);
          float d=x-(.43+aft*.29+.05*ripple);
          float foam=(1.-smoothstep(.05,.17+aft*.065,abs(d)));
          float wash=(1.-smoothstep(.2,1.4,x))*smoothstep(1.7,2.7,aft);
          float spray=sin(aft*58.-time*28.+sin(x*39.)*5.);
          float mask=smoothstep(.0,.69,aft)*(1.-smoothstep(.54,1.,aft/(2.9+throttle*4.1)));
          gl_FragColor=vec4(.69,.95,1.,mask*throttle*(foam+wash*.42)*(.5+.16*ripple+.15*spray));
          #include <colorspace_fragment>
        }
      `}
          vertexShader={`
        varying vec2 coord;
        void main(){
          coord=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `}
        />
      </mesh>
    </group>
  );
}

export function WorldShip({
  pose,
  night = false,
}: {
  pose?: Motion;
  night?: boolean;
}) {
  return (
    <>
      <VehicleParts build={launch} night={night} />
      {pose && <Wake pose={pose} />}
    </>
  );
}
