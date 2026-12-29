"use client";

import { useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Box3,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  type Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Ray,
  RingGeometry,
  Vector3,
} from "three";
import { HANGAR, HELICOPTER, JET, TOWER } from "@/lib/data/airport";
import { HELIPAD } from "@/lib/data/developer-world";
import { AIRPORT } from "@/lib/data/world-city";
import { blades, commuterJet, helicopter, landingGear } from "./aircraft";
import type { WorldPose } from "./developer-world";
import { type VehicleMesh, VehicleParts } from "./vehicle-mesh";

const NAVY = "#1e3446",
  METAL = "#90aab7",
  WHITE = "#f1efe4",
  AMBER = "#ffaf39",
  SIGNAL = "#ee532c",
  GLASS = "#163440";
const SIDES = [-1, 1];

// Threshold numbers face the direction of approach. The bars are baked
// into the pavement mesh, so lettering stays legible at oblique angles.
function runwayNumber(m: VehicleMesh, side: number) {
  const bars = [
    [0, -0.59, 0.64, 0.12],
    [0.26, -0.3, 0.12, 0.6],
    [0.26, 0.3, 0.12, 0.6],
    [0, 0.59, 0.64, 0.12],
    [-0.26, 0.3, 0.12, 0.6],
    [-0.26, -0.3, 0.12, 0.6],
    [0, 0, 0.64, 0.12],
  ];
  const pair = side === 1 ? ["abdeg", "abc"] : ["abcdef", "abcdfg"];
  pair.forEach((segments, i) => {
    for (const id of segments) {
      const [u, v, w, h] = bars[id.charCodeAt(0) - 97];
      m.box(
        [h, 0.008, w],
        [side * (17.9 + v), 0.19, -8 + side * ((i - 0.5) * 0.92 - u)],
        WHITE,
      );
    }
  });
}

function airfield(m: VehicleMesh) {
  m.box([42, 0.022, 16], [0, 0.164, 4], "#83919a");
  m.box([44, 0.03, 6], [0, 0.167, -8], "#35434e");
  m.box([5, 0.022, 4], [-23.5, 0.164, 0], "#83919a");
  for (let i = -18; i <= 18; i += 3) {
    m.box([0.02, 0.004, 15.94], [i, 0.176, 4], "#677984");
  }
  for (let i = -1; i <= 11; i += 3) {
    m.box([42, 0.004, 0.02], [0, 0.176, i], "#677984");
  }
  for (let i = -15; i <= 15; i += 3) {
    m.box([1.45, 0.007, 0.098], [i, 0.19, -8], WHITE);
  }
  for (const s of SIDES) {
    m.box([40, 0.007, 0.08], [0, 0.19, -8 + s * 2.62], WHITE);
    for (let i = -21; i <= 21; i += 2) {
      m.box(
        [0.112, 0.067, 0.112],
        [i, 0.2, -8 + s * 2.88],
        i * s > 14 ? "#ffcb6c" : "#eeffff",
        [0, 0, 0],
        "lamp",
      );
    }
    for (let i = -5; i <= 5; i++) {
      if (i)
        m.box([1.93, 0.007, 0.263], [s * 20.37, 0.19, -8 + i * 0.42], WHITE);
      m.box(
        [0.11, 0.056, 0.11],
        [s * 21.79, 0.2, -8 + i * 0.49],
        s > 0 ? "#ff6542" : "#58ffbc",
        [0, 0, 0],
        "lamp",
      );
    }
    runwayNumber(m, s);
    m.box([3.7, 0.015, 4.4], [s * 14, 0.172, -5.8], "#647481");
    m.box([0.084, 0.007, 7.96], [s * 14, 0.185, -4], AMBER);
    for (let i = 0; i < 5; i++) {
      m.box(
        [0.086, 0.048, 0.086],
        [s * 15.62, 0.19, -0.4 - i],
        "#77dcff",
        [0, 0, 0],
        "lamp",
      );
    }
  }
  m.box([40, 0.006, 0.089], [-6, 0.185, 0], AMBER);
  for (let i = -25; i < 20; i += 2) {
    for (const s of SIDES) {
      m.box([0.83, 0.006, 0.064], [i, 0.185, 1.87 * s], WHITE);
    }
  }
  m.box([0.093, 0.006, 7.44], [-6.84, 0.186, 3.66], AMBER, [0, 0.21, 0]);
  m.box([2.36, 0.006, 0.12], [-6.85, 0.186, 3.55], AMBER, [0, 0.21, 0]);
  const { x, z } = HELICOPTER;
  m.rod([x, 0.169, z], [x, 0.192, z], 3.76, NAVY, 3.76, "body", 64);
  for (const r of [2.7, 3.55]) {
    m.add(
      new RingGeometry(r - 0.113, r, 64)
        .rotateX(-Math.PI / 2)
        .translate(x, 0.2, z),
      r === 2.7 ? AMBER : WHITE,
    );
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    m.box(
      [0.107, 0.06, 0.107],
      [x + 3.62 * Math.sin(a), 0.213, z + 3.62 * Math.cos(a)],
      "#79ffdc",
      [0, a, 0],
      "lamp",
    );
  }
  for (const s of SIDES)
    m.box([0.42, 0.007, 3.49], [x + s * 1.15, 0.2, z], WHITE);
  m.box([2.32, 0.007, 0.42], [x, 0.2, z], WHITE);
}

function tower(m: VehicleMesh) {
  m.box([2.28, 0.44, 2.28], [0, 0.22, 0], NAVY);
  m.box([1.9, 5.06, 1.9], [0, 2.87, 0], WHITE);
  m.box([0.78, 4.97, 1.942], [0, 2.81, 0], NAVY);
  m.box([0.56, 1.15, 0.064], [0, 0.575, -0.985], GLASS, [0, 0, 0], "glass");
  for (const s of SIDES) {
    m.box([0.1, 5.1, 0.32], [s * 0.95, 2.83, -0.6], SIGNAL);
  }
  for (let i = 0; i < 4; i++) {
    m.box(
      [0.82, 0.185, 0.054],
      [0, 1.65 + i * 0.86, -0.979],
      "#f8d49e",
      [0, 0, 0],
      "lamp",
    );
  }
  m.rod([0, 4.81, 0], [0, 5.39, 0], 1.14, NAVY, 1.78, "body", 8);
  m.rod([0, 5.39, 0], [0, 5.5, 0], 1.82, WHITE, 1.82, "body", 8);
  m.rod([0, 5.5, 0], [0, 6.6, 0], 1.29, GLASS, 1.55, "glass", 8);
  m.rod([0, 6.6, 0], [0, 6.71, 0], 1.71, SIGNAL, 1.71, "body", 8);
  m.rod([0, 6.71, 0], [0, 6.9, 0], 1.71, WHITE, 1.21, "body", 8);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      b = a + Math.PI / 4;
    const x = Math.sin(a),
      z = Math.cos(a);
    m.rod([1.29 * x, 5.5, 1.29 * z], [1.55 * x, 6.6, 1.55 * z], 0.044, METAL);
    m.rod([1.78 * x, 5.5, 1.78 * z], [1.78 * x, 5.91, 1.78 * z], 0.029, NAVY);
    m.rod(
      [1.78 * x, 5.91, 1.78 * z],
      [1.78 * Math.sin(b), 5.91, 1.78 * Math.cos(b)],
      0.02,
      NAVY,
    );
  }
  m.rod([0.8, 6.81, 0], [0.8, 8.5, 0], 0.055, NAVY, 0.026);
  m.sphere([0.096, 0.093, 0.096], [0.8, 8.52, 0], "#ff4023", "lamp");
  m.rod([-0.27, 6.9, 0], [-0.27, 7.2, 0], 0.33, NAVY);
  m.sphere([0.59, 0.59, 0.59], [-0.27, 7.53, 0], WHITE);
}

function hangar(m: VehicleMesh) {
  m.box([7.2, 3.03, 5.6], [0, 1.515, 0], WHITE);
  m.box([7.27, 0.36, 5.68], [0, 0.18, 0], NAVY);
  m.box([7.26, 0.14, 5.65], [0, 2.78, 0], SIGNAL);
  m.box([6.36, 2.5, 0.13], [0, 1.25, -2.854], NAVY);
  for (const s of SIDES) {
    m.box([3.94, 0.175, 6.01], [s * 1.84, 3.31, 0], NAVY, [0, 0, -s * 0.168]);
    m.box([3.91, 0.61, 5.64], [s * 1.78, 2.981, 0], WHITE, [0, 0, -s * 0.168]);
    m.box([3.86, 0.092, 0.087], [s * 1.88, 3.31, -3.02], METAL, [
      0,
      0,
      -s * 0.168,
    ]);
    m.box([0.26, 2.54, 0.077], [s * 3.33, 1.27, -2.86], SIGNAL);
    for (let j = 0; j < 13; j++) {
      m.box([0.07, 2.68, 0.061], [s * 3.6, 1.5, -2.51 + j * 0.417], METAL);
      m.box([3.78, 0.03, 0.071], [s * 1.84, 3.404, -2.81 + j * 0.468], METAL, [
        0,
        0,
        -s * 0.168,
      ]);
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = -2.695 + i * 0.77;
    m.box([0.743, 2.409, 0.064], [x, 1.207, -2.95], METAL);
    m.box([0.74, 0.58, 0.05], [x, 1.615, -2.99], GLASS, [0, 0, 0], "glass");
    m.box(
      [0.67, 0.035, 0.065],
      [x, 2.49, -2.971],
      "#ffefb1",
      [0, 0, 0],
      "lamp",
    );
  }
}

type AirfieldProps = { night: boolean; pose: RefObject<WorldPose> };

// Both wingtip ribbons share one draw call. Sample in airport coordinates so
// each strip follows the actual turn instead of rotating rigidly with the jet.
function wingTrails() {
  const steps = 20;
  const geometry = new BufferGeometry();
  const stride = 2 * 3 * 3; // two wings, three vertices each, XYZ per vertex
  const position = new Float32BufferAttribute(
    new Float32Array(steps * stride),
    3,
  );
  position.setUsage(DynamicDrawUsage);
  const colors: number[] = [],
    indices: number[] = [];
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    for (let side = 0; side < 2; side++) {
      const j = 6 * i + 3 * side;
      for (const alpha of [0, (1 - t) ** 2, 0]) colors.push(1, 1, 1, alpha);
      if (i === 0) continue;
      for (const k of [j, j + 1])
        indices.push(k - 6, k, k + 1, k - 6, k + 1, k - 5);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute("position", position);
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 4));
  const previous = new Vector3(),
    tip = new Vector3();
  let filled = false;
  return {
    geometry,
    update(jet: Group, show: boolean) {
      if (!show) {
        filled = false;
        return;
      }
      if (!filled || previous.distanceToSquared(jet.position) >= 0.45 ** 2) {
        position.array.copyWithin(stride, 0);
        previous.copy(jet.position);
      }
      jet.updateMatrix();
      for (let i = 0; i < 6; i++) {
        const side = i < 3 ? -1 : 1;
        tip
          .set(side * 3.8 + ((i % 3) - 1) * 0.087, 1.16, -1.38)
          .applyMatrix4(jet.matrix);
        position.setXYZ(i, tip.x, tip.y, tip.z);
      }
      if (!filled) {
        for (let i = 1; i < steps; i++)
          position.array.copyWithin(i * stride, 0, stride);
        filled = true;
      }
      position.needsUpdate = true;
    },
  };
}

// A ground reference for a vertical approach. It follows the actual skid
// footprint, even when the pilot orbits the camera or flies in first person.
function LandingGuide({ pose }: { pose: RefObject<WorldPose> }) {
  const guide = useRef<Group>(null);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: DoubleSide,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => {
    if (!guide.current) return;
    const { x, z, yaw, flight } = pose.current;
    const active =
      flight?.kind === "helicopter" &&
      flight.phase === "flying" &&
      flight.altitude > 0.15 &&
      flight.altitude < 37 &&
      Math.abs(pose.current.speed) < 9;
    guide.current.visible = active;
    if (!active) return;
    guide.current.position.set(x - AIRPORT.x, 0.29, z - AIRPORT.z);
    guide.current.rotation.y = yaw;
    material.color.set(flight.site === "clear" ? "#53ffbb" : "#ffad48");
    material.opacity =
      0.93 *
      MathUtils.smoothstep(flight.altitude, 0.15, 1.4) *
      (1 - MathUtils.smoothstep(flight.altitude, 28, 37));
  });
  return (
    <group ref={guide} visible={false}>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation-y={(i * Math.PI) / 2}>
          <mesh material={material} rotation-x={-Math.PI / 2}>
            <ringGeometry
              args={[2.14, 2.28, 20, 1, 0.12, Math.PI / 2 - 0.24]}
            />
          </mesh>
          <mesh
            material={material}
            position={[0, 0, 2.35]}
            rotation-x={-Math.PI / 2}
          >
            <planeGeometry args={[0.12, 0.72]} />
          </mesh>
        </group>
      ))}
      {SIDES.map((s) => (
        <mesh
          key={s}
          material={material}
          position={[s * 0.71, 0, 0.12]}
          rotation-x={-Math.PI / 2}
        >
          <planeGeometry args={[0.09, 2.4]} />
        </mesh>
      ))}
    </group>
  );
}

// Work in helicopter coordinates. Only fade the parts between the camera
// and the walker, so a blade overhead never hides the player's head.
const cabin = new Box3(
  new Vector3(-0.93, 0.2, -1.15),
  new Vector3(0.93, 2.1, 1.88),
);
const boom = new Box3(new Vector3(-0.4, 1, -3.78), new Vector3(0.4, 2.12, -1));

function usePilotVisibility(
  pose: RefObject<WorldPose>,
  heli: RefObject<Group | null>,
  rotor: RefObject<Group | null>,
) {
  const ray = useMemo(() => new Ray(), []);
  const hit = useMemo(() => new Vector3(), []);
  const previous = useRef(0);
  useFrame(({ camera }) => {
    const p = pose.current;
    const stand = p.helicopter ?? HELIPAD;
    const dx = p.x - stand.x,
      dz = p.z - stand.z;
    let fade = 0;
    if (
      p.mode === "roam" &&
      p.parked &&
      !p.flight &&
      p.cameraView !== "first" &&
      dx * dx + dz * dz < 18 ** 2
    ) {
      const c = Math.cos(stand.yaw),
        s = Math.sin(stand.yaw);
      ray.origin.set(dx * c - dz * s, 1.09, dx * s + dz * c);
      const eye = camera.position;
      const x = eye.x - p.x,
        z = eye.z - p.z;
      ray.direction.set(x * c - z * s, eye.y - 1.26, x * s + z * c).normalize();
      if (ray.intersectBox(cabin, hit) || ray.intersectBox(boom, hit)) fade = 2;
      else if (eye.y > 2.56 && ray.direction.y > 0) {
        ray.at((2.42 - ray.origin.y) / ray.direction.y, hit);
        if (hit.x ** 2 + hit.z ** 2 < 3.55 ** 2) fade = 1;
      }
    }
    if (!heli.current || previous.current === fade) return;
    previous.current = fade;
    heli.current.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const dim = fade === 2 || (fade === 1 && node.parent === rotor.current);
      node.material.transparent = dim;
      node.material.opacity = dim ? 0.23 : 1;
      node.material.depthWrite = !dim;
    });
  });
}

function AircraftModels({ night, pose }: AirfieldProps) {
  const jet = useRef<Group>(null);
  const heli = useRef<Group>(null);
  const gear = useRef<Group>(null);
  const rotor = useRef<Group>(null);
  const tail = useRef<Group>(null);
  usePilotVisibility(pose, heli, rotor);
  const rotorSpeed = useRef(0);
  const occupied = useRef(false);
  const lastPad = useRef<WorldPose["helicopter"]>(undefined);
  const beacon = useRef<Mesh>(null);
  const vapor = useRef<Mesh<BufferGeometry, MeshBasicMaterial>>(null);
  const trails = useMemo(wingTrails, []);
  useEffect(() => () => trails.geometry.dispose(), [trails]);
  useFrame(({ clock, invalidate }, delta) => {
    if (!jet.current || !heli.current) return;
    const player = pose.current;
    const flight = player.mode === "roam" ? player.flight : null;
    // The apron is static except during a flight and the rotor wind-down.
    const parked = player.mode === "roam" ? player.helicopter : undefined;
    if (
      !flight &&
      !occupied.current &&
      rotorSpeed.current < 0.02 &&
      lastPad.current === parked
    )
      return;
    lastPad.current = parked;
    occupied.current = !!flight;
    const flyingJet = flight?.kind === "jet";
    const piloted = flyingJet ? jet.current : heli.current;
    for (const [model, stand, y] of [
      [jet.current, JET, 0.18],
      [heli.current, HELICOPTER, 0.196],
    ] as const) {
      if (flight && model === piloted) {
        model.visible = player.cameraView !== "first";
        model.position.set(
          player.x - AIRPORT.x,
          (flyingJet || Math.abs(player.x - AIRPORT.x) < 27 ? y : 0.15) +
            flight.altitude,
          player.z - AIRPORT.z,
        );
        model.rotation.set(flight.pitch, player.yaw, flight.roll, "YXZ");
      } else if (parked && model === heli.current) {
        model.visible = true;
        model.position.set(
          parked.x - AIRPORT.x,
          Math.abs(parked.x - AIRPORT.x) < 27 ? 0.196 : 0.15,
          parked.z - AIRPORT.z,
        );
        model.rotation.set(0, parked.yaw, 0, "YXZ");
      } else {
        model.visible = true;
        model.position.set(stand.x, y, stand.z);
        model.rotation.set(0, stand.yaw, 0, "YXZ");
      }
    }

    if (gear.current) {
      const retract = flyingJet
        ? MathUtils.smoothstep(flight.altitude, 0.8, 5)
        : 0;
      gear.current.position.y = 0.72 * retract;
      gear.current.scale.y = 1 - 0.76 * retract;
      gear.current.visible = retract < 1;
    }
    if (vapor.current) {
      const show = flyingJet && jet.current.visible && flight.altitude > 5;
      vapor.current.visible = show;
      trails.update(jet.current, show);
      if (show) {
        vapor.current.material.opacity =
          MathUtils.smoothstep(flight.altitude, 5, 10) *
          (0.26 + Math.min(0.45, Math.abs(flight.roll)));
      }
    }

    // Integrate speed instead of multiplying elapsed time to avoid jumps
    // in blade angle while spinning up, touching down or pausing the game.
    const dt = player.paused ? 0 : Math.min(0.067, delta);
    const powered = flight?.kind === "helicopter" && flight.phase !== "parked";
    rotorSpeed.current = MathUtils.damp(
      rotorSpeed.current,
      powered ? 23 : 0,
      powered ? 4 : 1.55,
      dt,
    );
    if (rotor.current && tail.current && rotorSpeed.current > 0.02) {
      rotor.current.rotation.y += dt * rotorSpeed.current;
      tail.current.rotation.y -= dt * rotorSpeed.current * 2.5;
      if (!player.paused && heli.current.visible) invalidate();
    }
    if (beacon.current) {
      const cycle = clock.elapsedTime % 1.28;
      beacon.current.visible =
        !!flight &&
        piloted.visible &&
        (cycle < 0.085 || (cycle > 0.2 && cycle < 0.28));
      if (beacon.current.visible) {
        piloted.updateMatrix();
        beacon.current.position
          .set(0, flyingJet ? 2.88 : 2.276, flyingJet ? -3.65 : -3.576)
          .applyMatrix4(piloted.matrix);
      }
    }
  });
  return (
    <>
      <group
        ref={jet}
        position={[JET.x, 0.18, JET.z]}
        rotation={[0, JET.yaw, 0]}
      >
        <VehicleParts build={commuterJet} night={night} />
        <group ref={gear}>
          <VehicleParts build={landingGear} />
        </group>
      </group>
      <mesh
        ref={vapor}
        geometry={trails.geometry}
        visible={false}
        frustumCulled={false}
      >
        <meshBasicMaterial
          vertexColors
          color="#e8f4ff"
          side={DoubleSide}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh ref={beacon} visible={false}>
        <sphereGeometry args={[0.092, 8, 6]} />
        <meshBasicMaterial
          color="#ff3323"
          toneMapped={false}
          blending={AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
      <group
        ref={heli}
        position={[HELICOPTER.x, 0.196, HELICOPTER.z]}
        rotation={[0, HELICOPTER.yaw, 0]}
      >
        <VehicleParts build={helicopter} night={night} />
        <group ref={rotor} position={[0, 2.42, 0]}>
          <VehicleParts build={blades} />
        </group>
        <group
          position={[0.21, 1.83, -3.385]}
          scale={0.136}
          rotation={[0, 0, Math.PI / 2]}
        >
          <group ref={tail}>
            <VehicleParts build={blades} />
          </group>
        </group>
      </group>
    </>
  );
}

export function WorldAirport({ night, pose }: AirfieldProps) {
  return (
    <group>
      <VehicleParts build={airfield} ground />
      <group position={[TOWER.x, 0.18, TOWER.z]}>
        <VehicleParts build={tower} night={night} />
      </group>
      <group position={[HANGAR.x, 0.18, HANGAR.z]}>
        <VehicleParts build={hangar} night={night} />
      </group>
      <AircraftModels night={night} pose={pose} />
      <LandingGuide pose={pose} />
    </group>
  );
}
