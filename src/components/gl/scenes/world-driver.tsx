"use client";

import { useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo } from "react";
import {
  Bone,
  BufferGeometry,
  Float32BufferAttribute,
  MathUtils,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  Uint16BufferAttribute,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { type Point, VehicleMesh } from "./vehicle-mesh";

type Motion = { walk: number; seated: number; pace: number };
type Ring = [
  y: number,
  halfWidth: number,
  halfDepth: number,
  z?: number,
  x?: number,
];
const SIDES = [-1, 1];
const PELVIS = 0.609,
  THIGH = 0.283,
  SHIN = 0.268,
  ANKLE = 0.066,
  ELBOW = 0.201;
const SKIN = "#b66b46",
  HAIR = "#1d1515",
  BEARD = "#3b2520",
  PANTS = "#243141",
  SHADOW = "#15212a",
  COAT = "#ff6824",
  TRIM = "#b83113",
  GOLD = "#ffad47",
  IVORY = "#fff3d8";

// Tailored cross sections form continuous surfaces from hip to cuff or
// shoulder to wrist. The skin weights below bend these around each joint.
function profile(m: VehicleMesh, rings: Ring[], color: string, shape = 0.89) {
  const points: number[] = [],
    indices: number[] = [];
  const curve = (v: number) => Math.sign(v) * Math.abs(v) ** shape;
  const sides = 16;
  for (const [i, [y, w, d, z = 0, x = 0]] of rings.entries()) {
    for (let j = 0; j < sides; j++) {
      const a = (2 * Math.PI * j) / sides;
      points.push(x + w * curve(Math.cos(a)), y, z - d * curve(Math.sin(a)));
      if (i) {
        const u = (i - 1) * sides + j,
          v = (i - 1) * sides + ((j + 1) % sides);
        indices.push(u, v, u + sides, v, v + sides, u + sides);
      }
    }
  }
  const top = (rings.length - 1) * sides;
  for (let i = 1; i < sides - 1; i++)
    indices.push(0, i + 1, i, top, top + i, top + i + 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  m.add(geometry, color);
}

function ellipsoid(
  m: VehicleMesh,
  scale: Point,
  at: Point,
  color: string,
  tilt: Point = [0, 0, 0],
) {
  m.add(
    new SphereGeometry(1, 12, 8)
      .scale(...scale)
      .rotateX(tilt[0])
      .rotateY(tilt[1])
      .rotateZ(tilt[2])
      .translate(...at),
    color,
  );
}

function head(m: VehicleMesh) {
  profile(
    m,
    [
      [0.008, 0.027, 0.034, 0.029],
      [0.023, 0.049, 0.051, 0.018],
      [0.058, 0.067, 0.067, 0.01],
      [0.084, 0.072, 0.068, 0.009],
      [0.132, 0.07, 0.075, 0.002],
      [0.159, 0.046, 0.049],
      [0.168, 0.021, 0.024],
    ],
    SKIN,
    0.8,
  );
  // Beard follows the jaw, with narrower cheeks and a separate upper lip.
  profile(
    m,
    [
      [0.001, 0.023, 0.025, 0.038],
      [0.006, 0.038, 0.037, 0.032],
      [0.026, 0.057, 0.053, 0.023],
      [0.043, 0.064, 0.057, 0.014],
      [0.052, 0.058, 0.052, 0.013],
    ],
    BEARD,
    0.78,
  );
  m.rod([-0.021, 0.031, 0.077], [0.021, 0.031, 0.077], 0.003, "#733c36");
  m.sphere([0.012, 0.022, 0.012], [0, 0.063, 0.079], SKIN);
  m.sphere([0.014, 0.009, 0.011], [0, 0.054, 0.087], "#c87b55");
  // Tinted aviators, wire bridge, ears, temple fade and swept curls.
  m.rod([-0.018, 0.087, 0.085], [0.018, 0.087, 0.085], 0.0038, HAIR);
  for (const s of SIDES) {
    m.sphere([0.013, 0.021, 0.012], [s * 0.069, 0.067, 0], SKIN);
    m.sphere([0.009, 0.012, 0.007], [s * 0.075, 0.068, 0.004], "#914c38");
    m.rod(
      [s * 0.004, 0.044, 0.08],
      [s * 0.027, 0.038, 0.076],
      0.005,
      BEARD,
      0.003,
    );
    m.rod(
      [s * 0.052, 0.034, 0.044],
      [s * 0.066, 0.083, 0.021],
      0.008,
      BEARD,
      0.006,
    );
    const angle: Point = [-0.04, s * 0.27, s * 0.09];
    ellipsoid(
      m,
      [0.034, 0.024, 0.008],
      [s * 0.034, 0.083, 0.078],
      "#322321",
      angle,
    );
    ellipsoid(
      m,
      [0.029, 0.019, 0.007],
      [s * 0.034, 0.083, 0.081],
      "#152a34",
      angle,
    );
    m.rod(
      [s * 0.018, 0.092, 0.09],
      [s * 0.048, 0.094, 0.084],
      0.0017,
      "#a3c1c8",
    );
    m.rod([s * 0.061, 0.088, 0.068], [s * 0.073, 0.088, -0.012], 0.0033, HAIR);
    m.rod([s * 0.015, 0.107, 0.079], [s * 0.049, 0.111, 0.066], 0.0039, HAIR);
    m.rod(
      [s * 0.068, 0.077, 0.017],
      [s * 0.068, 0.131, 0.004],
      0.008,
      HAIR,
      0.014,
    );
  }
  ellipsoid(m, [0.081, 0.081, 0.082], [0, 0.119, -0.012], HAIR);
  ellipsoid(m, [0.069, 0.045, 0.035], [0, 0.067, -0.045], HAIR);
  for (let i = 0; i < 7; i++) {
    const f = (i - 3) / 3;
    const crown = 0.175 - 0.035 * f * f + 0.009 * f;
    ellipsoid(
      m,
      [0.026, 0.035, 0.07],
      [0.066 * f, crown, 0.017],
      i % 2 ? "#2a1c1a" : "#211714",
      [-0.14, 0.18, -0.38],
    );
  }
}

function jacket(m: VehicleMesh) {
  // Layered jersey hem, ribbed waistband, windbreaker and contrast shoulder yoke.
  profile(
    m,
    [
      [-0.032, 0.128, 0.091],
      [0.012, 0.12, 0.088],
    ],
    SHADOW,
  );
  profile(
    m,
    [
      [-0.012, 0.118, 0.086],
      [0.023, 0.121, 0.085],
    ],
    TRIM,
  );
  profile(
    m,
    [
      [0.018, 0.118, 0.086],
      [0.036, 0.143, 0.101],
      [0.07, 0.143, 0.104],
      [0.096, 0.137, 0.097],
      [0.109, 0.142, 0.101],
      [0.133, 0.135, 0.097],
      [0.218, 0.148, 0.106],
      [0.271, 0.156, 0.105],
      [0.31, 0.165, 0.099],
      [0.341, 0.149, 0.084],
      [0.37, 0.087, 0.069],
      [0.377, 0.055, 0.057],
    ],
    COAT,
    0.81,
  );
  profile(
    m,
    [
      [0.27, 0.156, 0.107],
      [0.308, 0.166, 0.101],
      [0.342, 0.151, 0.087],
      [0.372, 0.093, 0.072],
      [0.382, 0.06, 0.055],
    ],
    SHADOW,
    0.82,
  );
  m.rod([0, 0.332, 0], [0, 0.423, 0.007], 0.055, SKIN, 0.047);
  profile(
    m,
    [
      [0.334, 0.115, 0.076],
      [0.38, 0.097, 0.077],
      [0.397, 0.078, 0.071],
    ],
    TRIM,
  );
  profile(
    m,
    [
      [0.39, 0.081, 0.073],
      [0.401, 0.078, 0.073],
    ],
    COAT,
  );
  // Hood rests across the back of the shoulders, with rolled edge and lining.
  ellipsoid(m, [0.133, 0.079, 0.061], [0, 0.325, -0.082], TRIM, [0.25, 0, 0]);
  ellipsoid(m, [0.132, 0.069, 0.052], [0, 0.335, -0.088], COAT, [0.32, 0, 0]);
  ellipsoid(m, [0.112, 0.034, 0.037], [0, 0.377, -0.096], SHADOW, [0.32, 0, 0]);
  for (const s of SIDES) {
    m.rod([s * 0.052, 0.389, 0.068], [s * 0.035, 0.274, 0.106], 0.0039, IVORY);
    m.rod([s * 0.035, 0.274, 0.106], [s * 0.033, 0.248, 0.109], 0.0046, SHADOW);
    m.rod([s * 0.103, 0.149, 0.072], [s * 0.058, 0.07, 0.099], 0.008, TRIM);
    m.rod([s * 0.099, 0.148, 0.076], [s * 0.055, 0.07, 0.103], 0.0032, SHADOW);
    m.rod([s * 0.015, 0.159, -0.106], [s * 0.07, 0.074, -0.101], 0.013, IVORY);
    m.rod(
      [s * 0.004, 0.213, -0.109],
      [s * 0.075, 0.113, -0.103],
      0.011,
      SHADOW,
    );
  }
  // Twin chevrons on the back and a small woven badge on the front.
  m.box([0.066, 0.017, 0.012], [0, 0.139, -0.105], IVORY);
  m.box([0.055, 0.029, 0.012], [-0.089, 0.236, 0.093], SHADOW, [0, -0.32, 0]);
  m.rod([-0.102, 0.237, 0.098], [-0.074, 0.237, 0.108], 0.004, GOLD);
  const seam: Point[] = [
    [0, -0.01, 0.085],
    [0, 0.042, 0.106],
    [0, 0.122, 0.1],
    [0, 0.23, 0.109],
    [0, 0.299, 0.106],
    [0, 0.34, 0.087],
    [0, 0.395, 0.074],
  ];
  for (let i = 1; i < seam.length; i++)
    m.rod(seam[i - 1], seam[i], 0.005, SHADOW);
  m.box([0.013, 0.029, 0.009], [0, 0.346, 0.091], IVORY, [-0.34, 0, 0]);
}

function arm(m: VehicleMesh, s: number) {
  profile(
    m,
    [
      [-0.357, 0.034, 0.035],
      [-0.33, 0.04, 0.042],
      [-0.303, 0.04, 0.043],
      [-0.291, 0.049, 0.05],
      [-0.266, 0.047, 0.048],
      [-0.232, 0.057, 0.057],
      [-0.201, 0.058, 0.059, -0.004],
      [-0.18, 0.055, 0.057],
      [-0.166, 0.061, 0.061],
      [-0.14, 0.059, 0.058],
      [-0.092, 0.064, 0.063],
      [-0.052, 0.065, 0.069],
      [-0.009, 0.067, 0.066],
      [0.021, 0.058, 0.054],
      [0.039, 0.033, 0.035],
      [0.044, 0.016, 0.019],
    ],
    COAT,
  );
  profile(
    m,
    [
      [-0.112, 0.066, 0.066],
      [-0.094, 0.066, 0.067],
    ],
    GOLD,
  );
  profile(
    m,
    [
      [-0.087, 0.067, 0.069],
      [-0.075, 0.067, 0.07],
    ],
    IVORY,
  );
  profile(
    m,
    [
      [-0.356, 0.033, 0.035],
      [-0.318, 0.04, 0.043],
    ],
    TRIM,
  );
  m.box([0.012, 0.05, 0.064], [s * 0.063, -0.042, 0], SHADOW);
  m.box([0.013, 0.008, 0.035], [s * 0.064, -0.041, 0], IVORY);
  m.rod([0, -0.347, 0], [0, -0.405, 0.002], 0.026, SKIN, 0.029);
  ellipsoid(m, [0.03, 0.041, 0.038], [0, -0.41, 0.006], SKIN);
  for (let k = 0; k < 4; k++) {
    const z = k * 0.014 - 0.012;
    m.rod(
      [s * 0.009, -0.417, z],
      [-s * 0.005, -0.45 + 0.003 * Math.abs(k - 1), z],
      0.01,
      SKIN,
      0.008,
    );
  }
  m.rod(
    [-s * 0.012, -0.387, 0.029],
    [-s * 0.026, -0.416, 0.033],
    0.012,
    SKIN,
    0.009,
  );
  if (s === 1) {
    m.rod([0, -0.381, 0], [0, -0.355, 0], 0.032, SHADOW);
    m.box([0.014, 0.031, 0.035], [0.03, -0.369, 0], "#637480");
    m.box([0.017, 0.025, 0.031], [0.031, -0.369, 0], "#12232a");
  }
}

function leg(m: VehicleMesh, s: number) {
  profile(
    m,
    [
      [-0.538, 0.035, 0.035],
      [-0.505, 0.041, 0.042],
      [-0.485, 0.048, 0.045],
      [-0.454, 0.045, 0.046],
      [-0.396, 0.048, 0.052, -0.005],
      [-0.34, 0.054, 0.057, -0.009],
      [-0.316, 0.049, 0.052],
      [-0.291, 0.055, 0.054],
      [-0.268, 0.054, 0.054],
      [-0.25, 0.06, 0.061],
      [-0.23, 0.058, 0.057],
      [-0.192, 0.064, 0.068],
      [-0.122, 0.068, 0.075],
      [-0.041, 0.072, 0.079],
      [0.012, 0.072, 0.071],
      [0.032, 0.055, 0.059],
    ],
    PANTS,
  );
  profile(
    m,
    [
      [-0.541, 0.037, 0.038],
      [-0.51, 0.042, 0.044],
    ],
    SHADOW,
  );
  m.box(
    [0.029, 0.099, 0.096],
    [s * 0.058, -0.154, -0.005],
    SHADOW,
    [0.08, 0, 0],
  );
  m.box(
    [0.032, 0.023, 0.103],
    [s * 0.06, -0.116, -0.002],
    "#364754",
    [0.08, 0, 0],
  );
  m.box([0.03, 0.013, 0.023], [s * 0.065, -0.13, 0.014], GOLD);
  m.rod(
    [s * 0.044, -0.297, 0.026],
    [s * 0.016, -0.292, 0.053],
    0.0028,
    "#415168",
  );
}

function shoe(m: VehicleMesh, s: number) {
  // Heel cup, raised toe, contrast sole, lace stays and a pull loop.
  m.loft(
    [
      [-0.053, -0.049, 0.031, 0.014],
      [-0.039, -0.047, 0.043, 0.019],
      [0.047, -0.047, 0.048, 0.019],
      [0.106, -0.043, 0.046, 0.017],
      [0.135, -0.035, 0.035, 0.012],
      [0.142, -0.03, 0.017, 0.006],
    ],
    IVORY,
    0.52,
  );
  m.loft(
    [
      [-0.048, -0.018, 0.036, 0.034],
      [-0.029, -0.01, 0.041, 0.043],
      [0.021, -0.009, 0.042, 0.044],
      [0.069, -0.018, 0.043, 0.027],
      [0.117, -0.023, 0.041, 0.016],
      [0.134, -0.024, 0.026, 0.013],
    ],
    "#e6ded2",
    0.69,
  );
  m.box([0.022, 0.032, 0.013], [0, 0.018, -0.048], COAT);
  m.rod([s * 0.044, -0.031, -0.038], [s * 0.044, -0.003, 0.039], 0.009, SHADOW);
  m.rod([s * 0.044, -0.003, 0.039], [s * 0.044, -0.019, 0.082], 0.008, COAT);
  for (let i = 0; i < 4; i++) {
    const y = 0.034 - i * 0.009,
      z = 0.022 + i * 0.015;
    m.rod([-0.025, y, z], [0.025, y, z + 0.005], 0.0038, IVORY);
  }
}

function driverRig() {
  const bones: Bone[] = [],
    sections: BufferGeometry[] = [];
  function joint(parent: Bone | null, x: number, y: number, z = 0) {
    const bone = new Bone();
    bone.position.set(x, y, z);
    parent?.add(bone);
    bone.updateWorldMatrix(true, false);
    bones.push(bone);
    return bone;
  }
  function skin(bone: Bone, model: (m: VehicleMesh) => void, bend?: Bone) {
    const builder = new VehicleMesh();
    model(builder);
    const geometry = builder.merge().body;
    if (!geometry) throw new Error("Missing driver geometry");
    const position = geometry.getAttribute("position");
    const indices = new Uint16Array(position.count * 4);
    const weights = new Float32Array(position.count * 4);
    const a = bones.indexOf(bone),
      b = bend ? bones.indexOf(bend) : 0;
    for (let i = 0; i < position.count; i++) {
      const blend = bend
        ? 1 -
          MathUtils.smoothstep(
            position.getY(i),
            bend.position.y - 0.056,
            bend.position.y + 0.056,
          )
        : 0;
      indices[i * 4] = a;
      indices[i * 4 + 1] = b;
      weights[i * 4] = 1 - blend;
      weights[i * 4 + 1] = blend;
    }
    geometry.setAttribute("skinIndex", new Uint16BufferAttribute(indices, 4));
    geometry.setAttribute("skinWeight", new Float32BufferAttribute(weights, 4));
    geometry.applyMatrix4(bone.matrixWorld);
    sections.push(geometry);
  }
  const root = joint(null, 0, PELVIS);
  const torso = joint(root, 0, 0);
  const neck = joint(torso, 0, 0.402, 0.008);
  skin(root, (m) =>
    ellipsoid(m, [0.135, 0.083, 0.087], [0, -0.012, -0.003], PANTS),
  );
  skin(torso, jacket);
  skin(neck, head);
  const limbs = SIDES.map((s) => {
    const thigh = joint(root, s * 0.068, 0),
      knee = joint(thigh, 0, -THIGH);
    const ankle = joint(knee, 0, -SHIN);
    const shoulder = joint(torso, s * 0.158, 0.315),
      elbow = joint(shoulder, 0, -ELBOW);
    skin(shoulder, (m) => arm(m, s), elbow);
    skin(thigh, (m) => leg(m, s), knee);
    skin(ankle, (m) => shoe(m, s));
    return { s, thigh, knee, ankle, shoulder, elbow };
  });
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
  });
  const driver = new SkinnedMesh(mergeGeometries(sections), material);
  for (const g of sections) g.dispose();
  driver.add(root);
  const skeleton = new Skeleton(bones);
  driver.bind(skeleton);
  driver.castShadow = true;
  driver.receiveShadow = true;
  const dispose = () => {
    skeleton.dispose();
    driver.geometry.dispose();
    material.dispose();
  };
  return { driver, root, torso, neck, limbs, dispose };
}

type Rig = ReturnType<typeof driverRig>;
function animate(
  { root, torso, neck, limbs }: Rig,
  { walk, seated, pace }: Motion,
  time: number,
) {
  const sit = MathUtils.clamp(seated, 0, 1);
  const step = MathUtils.clamp(pace, 0, 1) * (1 - sit);
  const swing = Math.sin(walk) * step;
  const dip = Math.sin(sit * Math.PI);
  const breathing = Math.sin(time * 2.67) * (1 - step) * (1 - sit);
  const hipY = MathUtils.lerp(PELVIS, 0.292, sit) - 0.019 * swing * swing;
  root.position.set(0.014 * Math.cos(walk) * step, hipY, 0);
  root.rotation.y = -0.083 * swing;
  torso.rotation.set(
    0.045 * step + 0.004 * breathing + 0.44 * dip - 0.135 * sit,
    0.218 * swing,
    0.024 * step * Math.cos(walk),
  );
  neck.rotation.set(
    -0.033 * step + 0.16 * sit - 0.19 * dip,
    -0.103 * swing + 0.045 * breathing,
    0,
  );
  for (const { s, thigh, knee, ankle, shoulder, elbow } of limbs) {
    // Over half a cycle the foot remains planted while the pelvis travels.
    // A raised swing phase follows with toe-off and a gentle heel strike.
    const phase = s * (2 / Math.PI) * Math.asin(Math.sin(walk));
    const lift = Math.max(0, s * Math.cos(walk)) * step;
    const stride = 0.16 * phase * step;
    const reach = MathUtils.lerp(0, 0.406, sit);
    const footZ = stride + reach + 0.048 * dip * s;
    const footY = ANKLE + 0.088 * lift + 0.084 * dip * (s > 0 ? 1 : 0.55);
    const down = hipY - footY;
    const bend = Math.acos(
      MathUtils.clamp(
        (down * down + footZ * footZ - THIGH * THIGH - SHIN * SHIN) /
          (2 * THIGH * SHIN),
        -1,
        1,
      ),
    );
    const pitch =
      -Math.atan2(footZ, down) -
      Math.atan2(SHIN * Math.sin(bend), THIGH + SHIN * Math.cos(bend));
    thigh.rotation.set(pitch, 0, s * (0.069 * sit + 0.12 * dip));
    knee.rotation.x = bend;
    ankle.rotation.set(
      -pitch - bend - 0.27 * lift * s * Math.sin(walk) - 0.075 * sit,
      s * 0.077,
      0,
    );
    shoulder.rotation.set(
      0.137 + 0.475 * s * swing - 0.696 * sit - 0.43 * dip,
      0.037 * s,
      s * (0.121 + 0.035 * step + 0.184 * dip),
    );
    elbow.rotation.set(
      -0.26 - 0.27 * step - 0.76 * sit - 0.29 * dip,
      -s * 0.21,
      s * (-0.092 - 0.117 * sit),
    );
  }
}

export function WorldDriver({ motion }: { motion: RefObject<Motion> }) {
  const rig = useMemo(driverRig, []);
  useEffect(() => rig.dispose, [rig]);
  useFrame(({ clock }) => {
    if (rig.driver.parent?.visible)
      animate(rig, motion.current, clock.elapsedTime);
  });
  return <primitive object={rig.driver} />;
}
