// The overview, road surface and collision grid all share these world-space paths.
// Reference image coordinates are scaled around the central junction. North is -Z.
type Point = readonly [number, number];
export type Street = { points: Point[]; width: number };
const project = ([x, y]: Point): Point => [
  (x - 1360) / 16,
  (y - 1024) / 16 - 114,
];
const street = (width: number, ...points: Point[]): Street => ({
  width,
  points: points.map(project),
});

export const CITY = {
  id: "city",
  x: 34,
  z: -122,
  width: 260,
  depth: 136,
} as const;
export const AIRPORT = {
  id: "airport",
  x: 202,
  z: -103,
  width: 54,
  depth: 34,
} as const;
// Face the two aircraft from a clear space beyond the jet's taxi path.
export const AIRPORT_ARRIVAL = { x: AIRPORT.x, z: AIRPORT.z + 3.4, yaw: 0 };
export const CAPE = {
  id: "cape",
  x: -121,
  z: -128,
  width: 30,
  depth: 24,
} as const;
export const GARAGE = { x: -9, z: -124 };
export const GARAGE_ARRIVAL = { x: GARAGE.x, z: GARAGE.z + 10, yaw: Math.PI };
export const CITY_DOCK = {
  id: "city-dock",
  name: "City marina",
  land: [34, -55.3],
  water: [34, -51.5],
  yaw: 0,
} as const;
export const CANALS = [
  street(
    3.3,
    [-130, 960],
    [0, 981],
    [190, 1040],
    [312, 1115],
    [356, 1260],
    [375, 1470],
    [336, 1820],
    [297, 1965],
  ),
  street(
    1.1,
    [2070, -70],
    [2270, 72],
    [2268, 125],
    [2370, 170],
    [2440, 66],
    [2490, 32],
    [2690, 112],
    [2820, 219],
    [2960, 233],
    [3120, 130],
    [3370, -55],
  ),
];

export const STREETS: Street[] = [
  street(
    6.5,
    [0, 1445],
    [566, 1250],
    [894, 1150],
    [1360, 1035],
    [1500, 1000],
    [1650, 1015],
    [1780, 1050],
    [1970, 1130],
    [2130, 1240],
    [2280, 1400],
    [2510, 1640],
    [2670, 1820],
  ),
  street(5.9, [0, 300], [132, 515], [320, 787], [565, 1250], [900, 1810]),
  street(
    5.2,
    [1770, 1820],
    [2010, 1640],
    [2280, 1400],
    [2730, 1145],
    [2900, 1040],
    [3500, 650],
    [3810, 430],
  ),
  street(
    4.7,
    [1330, 30],
    [1360, 215],
    [1350, 310],
    [1380, 525],
    [1360, 1035],
    [1360, 1970],
  ),
  street(
    4.2,
    [2220, 1110],
    [2460, 870],
    [2480, 680],
    [2850, 480],
    [3030, 390],
    [3210, 336],
    [3410, 710],
  ),
  street(4.2, [2480, 680], [2730, 1145], [2960, 1500], [3430, 1690]),
  street(
    4.0,
    [132, 515],
    [320, 405],
    [610, 230],
    [760, 160],
    [823, 366],
    [564, 550],
    [607, 788],
    [785, 923],
    [889, 1158],
  ),
  street(3.8, [565, 36], [652, 211]),
  street(3.9, [2000, 75], [2250, 210], [2480, 387], [2550, 467], [2480, 680]),
  street(3.4, [1360, 215], [1670, 363], [1840, 230], [2000, 75]),
  street(3.7, [1895, 1101], [2035, 686], [2220, 397], [2330, 255]),
  street(3.4, [1580, 1007], [1687, 516], [1380, 525], [1090, 406], [823, 366]),
  street(
    3.3,
    [1609, 872],
    [1825, 929],
    [2040, 1015],
    [2220, 1110],
    [2470, 1290],
  ),
  street(3.3, [2120, 1238], [2220, 1110]),
  street(
    3.6,
    [320, 787],
    [607, 788],
    [917, 770],
    [1090, 406],
    [1008, 110],
    [760, 160],
  ),
  street(
    3.2,
    [894, 1150],
    [1090, 1495],
    [1360, 1620],
    [1750, 1370],
    [2130, 1240],
  ),
  street(3.5, [1904, 1965], [1904, 1720], [1750, 1370], [1650, 1015]),
  street(
    3.5,
    [900, 1810],
    [1360, 1790],
    [1770, 1820],
    [1904, 1720],
    [2240, 1770],
    [2510, 1640],
    [2960, 1500],
    [3430, 1360],
    [3750, 1450],
  ),
  street(
    3.1,
    [2900, 1040],
    [3210, 1250],
    [3430, 1360],
    [3640, 1060],
    [3500, 650],
    [3210, 336],
    [3580, 122],
  ),
  street(3.1, [3190, 840], [3410, 1170], [3640, 1060], [3850, 930]),
  street(
    3.3,
    [0, 300],
    [267, 121],
    [565, 36],
    [760, 160],
    [1210, 54],
    [1330, 30],
  ),
  street(3.3, [0, 1445], [145, 1730], [560, 1600], [720, 1510]),
  street(3.4, [0, 1445], [70, 1040], [107, 800], [320, 787]),
  street(3.2, [1360, 1035], [1216, 1080], [1216, 864]),
  {
    width: 4.7,
    points: [
      [-94, -128],
      [-78.31, -128],
    ],
  },
  {
    width: 4.7,
    points: [
      [159, -103],
      [144, -103],
      [133.75, -118.4],
    ],
  },
];

// Cross streets follow the angle of each district rather than a single global grid.
function blocks(
  origin: Point,
  along: Point,
  across: Point,
  columns: number,
  rows: number,
) {
  const at = (i: number, j: number): Point => [
    origin[0] + along[0] * i + across[0] * j,
    origin[1] + along[1] * i + across[1] * j,
  ];
  for (let i = 0; i <= columns; i++)
    STREETS.push(street(2.7, at(i, 0), at(i, rows)));
  for (let j = 0; j <= rows; j++)
    STREETS.push(street(2.65, at(0, j), at(columns, j)));
}
blocks([187, 482], [108, -65], [63, 107], 3, 3);
blocks([833, 384], [94, 41], [-49, 117], 4, 3);
blocks([1360, 215], [125, 60], [45, -100], 4, 2);
blocks([2480, 680], [121, -63], [60, 113], 6, 4);
blocks([2780, 1120], [120, -74], [74, 116], 4, 3);
blocks([70, 1040], [102, 32], [-22, 100], 3, 3);
blocks([2240, 1770], [116, -92], [-83, -93], 2, 3);
blocks([1865, 1290], [-115, 67], [59, 100], 3, 3);

type Segment = {
  x: number;
  z: number;
  dx: number;
  dz: number;
  length: number;
  radius: number;
};
function segments(streets: Street[]) {
  return streets.flatMap(({ points, width }) =>
    points.slice(1).map(([toX, toZ], i) => {
      const [x, z] = points[i];
      const length = Math.hypot(toX - x, toZ - z);
      return {
        x,
        z,
        dx: (toX - x) / length,
        dz: (toZ - z) / length,
        length,
        radius: width / 2,
      };
    }),
  );
}
const roads = segments(STREETS);
const water = segments(CANALS);
function near(x: number, z: number, line: Segment, clearance = 0) {
  const a = x - line.x,
    b = z - line.z;
  const t = Math.min(line.length, Math.max(0, a * line.dx + b * line.dz));
  return (
    (a - t * line.dx) ** 2 + (b - t * line.dz) ** 2 <
    (line.radius + clearance) ** 2
  );
}
export function inCanal(x: number, z: number) {
  return (
    water.some((line) => near(x, z, line, -0.08)) &&
    !roads.some((line) => near(x, z, line, 0.2))
  );
}

type Building = {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  yaw: number;
  radius: number;
  style: number;
};
function develop() {
  const buildings: Building[] = [];
  const trees: { x: number; z: number; size: number }[] = [];
  const lights: { x: number; z: number; yaw: number }[] = [];
  const cells = new Map<number, Building[]>();
  let seed = 77;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const inBounds = (x: number, z: number) =>
    Math.abs((x - CITY.x) / 119) ** 6 + Math.abs((z - CITY.z) / 61) ** 6 < 1 &&
    !(Math.abs(x - GARAGE.x) < 6 && z > GARAGE.z - 6 && z < GARAGE.z + 12);
  for (const line of roads) {
    const { dx, dz } = line;
    for (const side of [-1, 1]) {
      const yaw = Math.atan2(-dz, dx);
      for (let t = 1.7; t < line.length; t += 3.4 + random() * 2.2) {
        const a = line.x + t * dx,
          b = line.z + t * dz;
        const x = a - side * dz * (line.radius + 0.62),
          z = b + side * dx * (line.radius + 0.62);
        if (
          !inBounds(x, z) ||
          roads.some((other) => other !== line && near(x, z, other, 0.68)) ||
          water.some((w) => near(x, z, w, 1))
        )
          continue;
        if (line.radius > 2 && t % 9 < 4.5)
          lights.push({ x, z, yaw: yaw + (side > 0 ? 0 : Math.PI) });
        else trees.push({ x, z, size: 1.35 + random() * 1.7 });
      }
      for (let t = 2; t < line.length; t += 3.4 + random() * 2.8) {
        const width = 1.85 + random() * 2.3,
          depth = 1.9 + random() * 1.65,
          radius = Math.hypot(width, depth) / 2;
        const offset = side * (line.radius + radius + 1.05 + random() * 1.1);
        const x = line.x + t * dx - dz * offset,
          z = line.z + t * dz + dx * offset;
        if (
          !inBounds(x, z) ||
          roads.some((other) => near(x, z, other, radius + 0.5)) ||
          water.some((w) => near(x, z, w, radius + 0.4)) ||
          buildings.some(
            (b) =>
              (b.x - x) ** 2 + (b.z - z) ** 2 < (radius + b.radius + 0.36) ** 2,
          )
        )
          continue;
        const center = Math.abs(z + 115) < 20 && Math.abs(x) < 42;
        const high = center || (x < -43 && z < -131) || (x > 68 && z < -120);
        const height = 1.45 + random() ** 1.6 * (high ? 11 : 4.2);
        const building = {
          x,
          z,
          width,
          depth,
          height,
          yaw,
          radius,
          style: Math.floor(random() * 4),
        };
        buildings.push(building);
        // Each lookup examines only the footprints touching the player's eight-unit cell.
        const pad = radius + 0.6;
        for (
          let i = Math.floor((x - pad) / 8);
          i <= Math.floor((x + pad) / 8);
          i++
        )
          for (
            let j = Math.floor((z - pad) / 8);
            j <= Math.floor((z + pad) / 8);
            j++
          ) {
            const key = i * 128 + j;
            const cell = cells.get(key) ?? [];
            cell.push(building);
            cells.set(key, cell);
          }
      }
    }
  }
  return { buildings, trees, lights, cells };
}
export const CITY_SCENE = develop();
export function cityBlocks(x: number, z: number) {
  return CITY_SCENE.cells.get(Math.floor(x / 8) * 128 + Math.floor(z / 8));
}
