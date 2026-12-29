/** Every shape the line can take, drawn in a 100 by 100 box. */

function star(x: number, y: number, radius: number) {
  const points = Array.from({ length: 10 }, (_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    const reach = index % 2 ? radius * 0.45 : radius;
    return `${(x + Math.cos(angle) * reach).toFixed(2)} ${(y + Math.sin(angle) * reach).toFixed(2)}`;
  });
  return `M${points.join("L")}Z`;
}

export const STARS = [19, 29.5, 40, 50.5, 61].map((x) => star(x, 25, 4.4));

export const PHONE =
  "M66 28H86a4 4 0 0 1 4 4V86a4 4 0 0 1-4 4H66a4 4 0 0 1-4-4V32a4 4 0 0 1 4-4Z";
export const RECEIPT =
  "M26 6H74V86L68 81L62 86L56 81L50 86L44 81L38 86L32 81L26 86Z";
export const BUBBLE =
  "M14 12H86a6 6 0 0 1 6 6V60a6 6 0 0 1-6 6H40L26 79V66H14a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6Z";

export const SHAPES = {
  tangle: [
    "M8 60C20 8 52 92 45 40S10 18 40 25S92 72 60 65S18 40 55 30S97 18 70 50S28 82 50 55S80 28 92 58",
  ],
  bulb: [
    "M42 62C42 53 30 49 30 36A20 20 0 0 1 70 36C70 49 58 53 58 62Z",
    "M43 67.5H57",
    "M46 73H54",
    "M46 62V47L42 39L47 42L50 37L53 42L58 39L54 47V62",
    "M50 10V4",
    "M23 36H17",
    "M77 36H83",
    "M31 17L27 13",
    "M69 17L73 13",
  ],
  cube: ["M50 8L78 24V56L50 72L22 56V24Z", "M22 24L50 40L78 24", "M50 40V72"],
  screens: [
    "M62 72H9a3 3 0 0 1-3-3V17a3 3 0 0 1 3-3H91a3 3 0 0 1 3 3V69a3 3 0 0 1-3 3H90",
    "M6 22H94",
    PHONE,
    "M73 32H79",
  ],
  dashboard: [
    "M9 10H91a3 3 0 0 1 3 3V81a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3Z",
    "M6 34H94",
    "M64 34V84",
    "M14.5 73L21.5 71L28.5 71.5L35.5 67L42.5 65L49.5 60L56.5 53",
  ],
  gamepad: [
    "M30 28H70C86 28 94 46 94 60C94 75 80 77 74 67L69 60H31L26 67C20 77 6 75 6 60C6 46 14 28 30 28Z",
    "M31 37V51",
    "M24 44H38",
    "M63 44a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7",
    "M74 36a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7",
  ],
  shield: [
    "M50 8L82 20V44C82 64 68 76 50 86C32 76 18 64 18 44V20Z",
    "M35 46L46 57L66 35",
  ],
  spark: [
    BUBBLE,
    "M50 18C52 33 56 37 71 39C56 41 52 45 50 60C48 45 44 41 29 39C44 37 48 33 50 18Z",
  ],
  growth: ["M10 10V84H94", "M20 72L38 54L51 63L84 24", "M68 24H84V40"],
  receipt: [
    RECEIPT,
    "M50 13a7 7 0 1 1 0 14a7 7 0 1 1 0-14",
    "M46.4 20.2L49 22.8L53.8 17.4",
    "M32 58H68",
  ],
  review: [BUBBLE, ...STARS],
  message: [BUBBLE, "M20 28H80", "M20 39H72", "M20 50H54"],
  tick: ["M50 12a34 34 0 1 1 0 68a34 34 0 1 1 0-68", "M34 47L46 59L67 34"],
} as const;

export type ShapeName = keyof typeof SHAPES;
