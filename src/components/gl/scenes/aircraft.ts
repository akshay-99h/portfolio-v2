import { BufferGeometry, Float32BufferAttribute } from "three";
import type { Point, VehicleMesh } from "./vehicle-mesh";

const WHITE = "#f3f5ef";
const BLUE = "#113457";
const SIGNAL = "#ed5b32";
const GLASS = "#0b2232";
const STEEL = "#b8c7d3";
const TIRE = "#161b27";
const SIDES = [-1, 1];

// Closed swept foil with a narrow leading edge and tapered tip. Three.js
// standard materials use the per-face normals on the upper, lower and tip caps.
function foil(
  m: VehicleMesh,
  corners: [Point, Point, Point, Point],
  thickness: Point,
  paint: string,
) {
  const points: Point[] = [...corners];
  for (const [x, y, z] of corners)
    points.push([x + thickness[0], y + thickness[1], z + thickness[2]]);
  const faces = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    faces.push(i, j, j + 4, i, j + 4, i + 4);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(points.flat(), 3),
  );
  geometry.setIndex(faces);
  const flat = geometry.toNonIndexed();
  geometry.dispose();
  flat.computeVertexNormals();
  // Orient the triangles outwards regardless of which side of the plane they are on.
  const normal = flat.getAttribute("normal");
  if (
    normal.getX(0) * thickness[0] +
      normal.getY(0) * thickness[1] +
      normal.getZ(0) * thickness[2] >
    0
  ) {
    const attr = flat.getAttribute("position");
    for (let k = 0; k < attr.count; k += 3) {
      const x = attr.getX(k),
        y = attr.getY(k),
        z = attr.getZ(k);
      attr.setXYZ(k, attr.getX(k + 2), attr.getY(k + 2), attr.getZ(k + 2));
      attr.setXYZ(k + 2, x, y, z);
    }
    flat.computeVertexNormals();
  }
  m.add(flat, paint);
}

export function commuterJet(m: VehicleMesh) {
  // Sectioned fuselage with upswept tail cone, contoured nose and wraparound cockpit.
  m.loft(
    [
      [-4, 1.45, 0.04, 0.06],
      [-3.25, 1.32, 0.233, 0.23],
      [-2.03, 1.21, 0.476, 0.49],
      [-1.4, 1.19, 0.54, 0.554],
      [1.98, 1.19, 0.54, 0.554],
      [2.53, 1.18, 0.53, 0.55],
      [2.97, 1.104, 0.49, 0.443],
      [3.26, 1.055, 0.412, 0.316],
      [3.59, 1.02, 0.214, 0.148],
      [3.73, 0.997, 0.046, 0.047],
    ],
    WHITE,
  );
  m.loft(
    [
      [2.29, 1.405, 0.468, 0.04],
      [2.4, 1.43, 0.497, 0.172],
      [2.68, 1.43, 0.505, 0.244],
      [3.05, 1.376, 0.474, 0.143],
      [3.19, 1.347, 0.375, 0.041],
    ],
    GLASS,
    0.64,
    "glass",
  );
  m.rod([0, 1.36, 3.206], [0, 1.68, 2.692], 0.022, WHITE);
  foil(
    m,
    [
      [-0.06, 1.32, -3.67],
      [-0.06, 1.32, -2.22],
      [-0.06, 2.86, -3.36],
      [-0.06, 2.86, -3.93],
    ],
    [0.12, 0, 0],
    BLUE,
  );
  foil(
    m,
    [
      [-0.065, 2.53, -3.88],
      [-0.065, 2.24, -2.92],
      [-0.065, 2.49, -3.078],
      [-0.065, 2.737, -3.918],
    ],
    [0.13, 0, 0],
    SIGNAL,
  );
  m.sphere([0.051, 0.047, 0.066], [0, 2.88, -3.65], "#ff503a", "lamp");
  for (const s of SIDES) {
    const nav = s > 0 ? "#ff3954" : "#6affaf";
    // Swept wings with flap actuators, upturned navigation fins and tailplanes.
    foil(
      m,
      [
        [s * 0.234, 0.9, 0.702],
        [s * 3.8, 1.1, -0.847],
        [s * 3.8, 1.1, -1.382],
        [s * 0.234, 0.9, -1.052],
      ],
      [0, 0.106, 0],
      WHITE,
    );
    foil(
      m,
      [
        [s * 0.32, 1.563, -2.728],
        [s * 1.58, 1.644, -3.427],
        [s * 1.58, 1.644, -3.715],
        [s * 0.11, 1.563, -3.511],
      ],
      [0, 0.071, 0],
      WHITE,
    );
    foil(
      m,
      [
        [s * 3.76, 1.175, -0.841],
        [s * 3.76, 1.175, -1.38],
        [s * 3.95, 1.633, -1.511],
        [s * 3.95, 1.633, -1.323],
      ],
      [s * 0.06, 0, 0],
      SIGNAL,
    );
    m.rod([s * 0.52, 1.021, 0.58], [s * 3.8, 1.2, -0.847], 0.027, STEEL);
    m.rod([s * 2.1, 1.138, -0.89], [s * 3.73, 1.221, -1.211], 0.012, BLUE);
    m.sphere([0.052, 0.042, 0.068], [s * 3.98, 1.641, -1.373], nav, "lamp");
    for (let n = 1; n <= 3; n++) {
      const k = n * 0.67 + 0.56;
      m.rod(
        [s * k, 0.876 + k * 0.052, -1.17 - 0.12 * n],
        [s * k, 0.876 + k * 0.052, -0.66],
        0.028,
        STEEL,
        0.073,
      );
    }
    // Fan intake with a polished nacelle lip, hub, and blades.
    const x = 1.53 * s;
    m.box([0.172, 0.39, 0.69], [x, 0.935, 0.035], STEEL, [0.27, 0, 0]);
    m.rod(
      [x, 0.648, -0.543],
      [x, 0.648, 0.491],
      0.274,
      BLUE,
      0.421,
      "body",
      22,
    );
    m.rod([x, 0.648, -0.673], [x, 0.648, -0.5], 0.241, TIRE, 0.271);
    m.rod([x, 0.648, 0.44], [x, 0.648, 0.561], 0.422, STEEL, 0.422, "body", 22);
    m.rod([x, 0.648, 0.561], [x, 0.648, 0.576], 0.362, TIRE, 0.362, "body", 22);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      m.box(
        [0.028, 0.245, 0.019],
        [x + 0.203 * Math.sin(a), 0.648 + 0.203 * Math.cos(a), 0.588],
        "#555e67",
        [0, 0, 0.18 - a],
      );
    }
    m.sphere([0.104, 0.104, 0.119], [x, 0.648, 0.589], STEEL);
    for (let i = 0; i < 10; i++) {
      const z = 1.89 - i * 0.372;
      m.sphere([0.044, 0.126, 0.093], [s * 0.525, 1.347, z], STEEL);
      m.sphere([0.048, 0.111, 0.079], [s * 0.531, 1.347, z], GLASS, "glass");
    }
    m.rod([s * 0.516, 1.031, 2.4], [s * 0.516, 1.031, -1.495], 0.027, BLUE);
    m.rod([s * 0.516, 1.031, -1.495], [s * 0.212, 1.36, -3.344], 0.032, BLUE);
    m.rod([s * 0.5, 0.978, 2.4], [s * 0.5, 0.978, -1.495], 0.017, SIGNAL);
    m.rod([s * 0.516, 1.605, 2.684], [s * 0.48, 1.328, 2.993], 0.02, WHITE);
    m.sphere([0.075, 0.048, 0.061], [s * 0.82, 0.98, 0.478], "#fffbdd", "lamp");
  }
}

export function landingGear(m: VehicleMesh) {
  for (const x of [-0.815, 0.815, 0]) {
    const z = x ? -0.559 : 2.556;
    m.rod([x, 0.18, z], [x, 0.932, z], 0.045, STEEL);
    m.rod([x, 0.33, z], [x, 0.84, z - 0.29], 0.03, STEEL);
    for (const s of SIDES) {
      m.rod(
        [x + s * 0.016, 0.192, z],
        [x + s * 0.16, 0.192, z],
        0.178,
        TIRE,
        0.178,
        "body",
        16,
      );
      m.rod([x + s * 0.154, 0.192, z], [x + s * 0.168, 0.192, z], 0.095, STEEL);
    }
  }
}

export function helicopter(m: VehicleMesh) {
  const shell = "#ffb42e";
  m.loft(
    [
      [-3.56, 1.445, 0.082, 0.069],
      [-2.62, 1.4, 0.139, 0.127],
      [-1.11, 1.21, 0.282, 0.298],
      [-0.85, 1.16, 0.532, 0.502],
      [-0.39, 1.121, 0.67, 0.72],
      [0.801, 1.13, 0.712, 0.742],
      [1.23, 0.979, 0.613, 0.58],
      [1.565, 0.888, 0.512, 0.418],
      [1.722, 0.78, 0.15, 0.23],
    ],
    shell,
  );
  m.loft(
    [
      [0.502, 1.286, 0.651, 0.318],
      [0.712, 1.268, 0.723, 0.597],
      [0.943, 1.23, 0.701, 0.607],
      [1.293, 1.161, 0.632, 0.533],
      [1.576, 1.028, 0.488, 0.375],
      [1.735, 0.951, 0.293, 0.215],
      [1.796, 0.908, 0.081, 0.069],
    ],
    GLASS,
    0.91,
    "glass",
  );
  m.loft(
    [
      [-1.034, 1.79, 0.291, 0.142],
      [-0.752, 1.79, 0.481, 0.326],
      [0.163, 1.796, 0.479, 0.289],
      [0.48, 1.723, 0.328, 0.16],
    ],
    TIRE,
  );
  m.rod([0, 1.847, 0.926], [0, 1.433, 1.616], 0.038, shell);
  m.rod([0, 1.433, 1.616], [0, 0.9, 1.798], 0.034, shell);
  for (const s of SIDES) {
    m.rod(
      [s * 0.52, 1.796, -1.11],
      [s * 0.491, 1.796, -0.66],
      0.131,
      STEEL,
      0.17,
    );
    m.rod([s * 0.52, 1.796, -1.127], [s * 0.52, 1.796, -1.11], 0.094, TIRE);
    m.sphere([0.118, 0.337, 0.419], [s * 0.594, 1.386, 0.062], GLASS, "glass");
    m.rod([s * 0.692, 0.967, 0.569], [s * 0.629, 1.798, 0.569], 0.051, shell);
    m.rod([s * 0.69, 0.885, 0.148], [s * 0.7, 0.885, 0.31], 0.016, TIRE);
    m.rod([s * 0.631, 0.875, 0.891], [s * 0.526, 0.913, -0.819], 0.045, BLUE);
    m.rod([s * 0.71, 0.091, -1.029], [s * 0.71, 0.091, 1.203], 0.053, TIRE);
    m.rod([s * 0.71, 0.091, 1.203], [s * 0.71, 0.217, 1.473], 0.053, TIRE);
    for (const z of [-0.544, 0.758]) {
      m.rod([s * 0.71, 0.091, z], [s * 0.484, 0.799, z], 0.043, STEEL);
    }
    m.box([0.83, 0.053, 0.296], [s * 0.411, 1.384, -2.624], BLUE);
    m.sphere(
      [0.05, 0.05, 0.05],
      [s * 0.823, 1.402, -2.627],
      s > 0 ? "#ff3d4c" : "#6affb8",
      "lamp",
    );
  }
  foil(
    m,
    [
      [-0.05, 1.375, -3.547],
      [-0.05, 1.375, -2.992],
      [-0.05, 2.262, -3.489],
      [-0.05, 2.262, -3.696],
    ],
    [0.1, 0, 0],
    shell,
  );
  m.sphere([0.05, 0.05, 0.07], [0, 2.276, -3.576], "#ff302d", "lamp");
  m.sphere([0.135, 0.11, 0.146], [0, 0.647, 1.629], "#fff9d6", "lamp");
  m.rod([0, 2.052, 0], [0, 2.42, 0], 0.081, STEEL);
  m.rod([0, 1.83, -3.385], [0.21, 1.83, -3.385], 0.059, TIRE);
  m.rod([0, 2.207, 0], [0, 2.292, 0], 0.211, TIRE);
}

export function blades(m: VehicleMesh) {
  for (const s of SIDES) {
    m.box([0.144, 0.034, 2.968], [0, 0, 1.708 * s], TIRE);
    m.box([2.968, 0.034, 0.144], [1.708 * s, 0, 0], TIRE);
    m.box([0.144, 0.034, 0.164], [0, 0, 3.273 * s], "#ffa32a");
    m.box([0.164, 0.034, 0.144], [3.273 * s, 0, 0], "#ffa32a");
  }
  m.rod([0, -0.097, 0], [0, 0.091, 0], 0.264, STEEL, 0.195);
}
