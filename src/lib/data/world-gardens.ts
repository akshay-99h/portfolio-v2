import { type Building, LOBBY, SKY_PARK, STOREY } from "./world-city.ts";

// Positions and sizes are in world units. Each list becomes a single instanced
// mesh, including the foliage on the balconies and the trees along the quays.
export type CityPart = [
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  yaw: number,
  color: string,
];

type Plot = Pick<Building, "x" | "z" | "yaw" | "front">;
export function developGardens(
  buildings: Building[],
  trees: { x: number; z: number; size: number }[],
) {
  const decks: CityPart[] = [],
    foliage: CityPart[] = [],
    palms: CityPart[] = [],
    trim: CityPart[] = [],
    bulbs: CityPart[] = [];
  let seed = 4459;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const greens = ["#32734e", "#6b9a46", "#216747", "#97b956", "#4f8d4a"];
  const leaf = () => greens[Math.floor(random() * greens.length)];
  function place({ x, z, yaw, front }: Plot) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    return (
      parts: CityPart[],
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      color: string,
      rotate = 0,
    ) => {
      parts.push([
        x + u * c + v * front * s,
        y,
        z - u * s + v * front * c,
        w,
        h,
        d,
        yaw + rotate,
        color,
      ]);
    };
  }

  for (const b of buildings) {
    const { width: w, depth: d, height, style } = b;
    const put = place(b);
    const roof = 0.16 + height;
    const first = LOBBY + 0.16;
    const glass = style === 0;
    const residential = style === 2;
    const porcelain = "#e8e4d7",
      bronze = "#c19258";
    const face = d / 2;

    if (b.skyPark) {
      // Tall bronze-edged blades taper towards the top of the three piers.
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const h = height - (2 - i) * 0.44;
          put(
            trim,
            side * (w * 0.5 - 0.14 - i * 0.13),
            0.16 + h * 0.5,
            0,
            0.095,
            h,
            d + 0.1 + i * 0.11,
            i === 0 ? bronze : porcelain,
          );
        }
        put(
          bulbs,
          side * (w * 0.5 - 0.4),
          roof * 0.5,
          face + 0.226,
          0.035,
          height - 0.5,
          0.036,
          "#ffd28e",
        );
      }
      continue;
    }

    // Warm, narrow shophouses have a projecting cornice and slatted shutters.
    if (style === 1 && height < 8) {
      const paint = ["#689c97", "#b86544", "#207274", "#6786a0"][
        Math.floor(random() * 4)
      ];
      put(trim, 0, roof + 0.18, face - 0.05, w, 0.37, 0.18, porcelain);
      put(trim, 0, roof + 0.38, face - 0.04, w + 0.14, 0.086, 0.26, paint);
      put(trim, 0, roof + 0.29, face + 0.09, w * 0.5, 0.23, 0.09, paint);
      for (const side of [-1, 1]) {
        put(
          trim,
          side * (w / 2 - 0.08),
          roof / 2,
          face + 0.06,
          0.14,
          roof,
          0.17,
          porcelain,
        );
        for (let y = first; y < roof - 0.2; y += STOREY) {
          const u = side * w * 0.29;
          put(trim, u, y + 0.64, face + 0.07, 0.32, 0.93, 0.12, paint);
          for (let slat = 0; slat < 4; slat++)
            put(
              trim,
              u,
              y + 0.36 + 0.19 * slat,
              face + 0.14,
              0.32,
              0.041,
              0.067,
              "#acccbe",
            );
        }
      }
      continue;
    }

    // Vary the reach and spacing of the sunshades. Gardens wrap the corner
    // every few storeys, with longer trailing plants on the outer edge.
    const stride = glass ? 4 : residential ? 3 : 2;
    const tall = height > 7.5;
    for (let i = 0; first + i * STOREY < roof - 0.3; i += stride) {
      const y = first + i * STOREY;
      const side = (i / stride) % 2 === 0 ? 1 : -1;
      const reach = 0.28 + random() * 0.12;
      const span = w + 0.36;
      put(decks, 0, y, 0.085, span, 0.145, d + reach + 0.16, porcelain);
      put(
        decks,
        0,
        y - 0.088,
        0.082,
        span - 0.075,
        0.056,
        d + reach + 0.1,
        "#9d7a53",
      );
      put(trim, 0, y + 0.15, face + 0.16, w - 0.1, 0.17, 0.29, "#365947");
      put(
        bulbs,
        0,
        y - 0.093,
        face + reach / 2 + 0.17,
        w * 0.8,
        0.026,
        0.04,
        "#ffdea1",
      );
      const count = Math.max(4, Math.ceil(w / 0.85));
      for (let j = 0; j < count; j++) {
        const u = ((j - (count - 1) / 2) * (w - 0.2)) / count;
        const drop = random();
        put(
          foliage,
          u,
          y + 0.22 + 0.07 * random(),
          face + 0.23,
          0.56,
          0.15 + random() * 0.16,
          0.205,
          leaf(),
        );
        if (drop > 0.56)
          put(
            foliage,
            u + 0.1,
            y + 0.12 - 0.24 * drop,
            face + 0.36,
            0.16,
            0.29 * drop + 0.09,
            0.087,
            leaf(),
          );
      }
      for (let j = -1; j <= 1; j++) {
        put(
          foliage,
          side * w * 0.5,
          y + 0.22,
          j * d * 0.23,
          0.2,
          0.24,
          0.25 * d,
          leaf(),
        );
      }
    }

    if (tall) {
      // A pergola and rooftop planting soften the silhouette seen from the air.
      const edge = d * 0.34;
      put(trim, 0, roof + 0.18, edge, w * 0.86, 0.18, 0.53, "#b3aca0");
      for (let k = -2; k <= 2; k++) {
        put(
          foliage,
          w * k * 0.16,
          roof + 0.33,
          edge,
          0.115 * w,
          0.17 + random() * 0.15,
          0.31,
          leaf(),
        );
      }
      if (style === 3 || b.z > -46) {
        for (const k of [-1, 1]) {
          const h = 0.87 + 0.3 * random();
          put(
            palms,
            w * k * 0.28,
            roof + 0.22,
            edge,
            h,
            h,
            h,
            "#ffffff",
            random() * 6,
          );
        }
      } else {
        for (const k of [-1, 0, 1])
          put(
            trim,
            w * k * 0.34,
            roof + 0.46,
            edge,
            0.063,
            0.73,
            0.063,
            bronze,
          );
        for (const k of [-1, 0, 1])
          put(
            trim,
            0,
            roof + 0.84,
            edge + k * 0.19,
            w * 0.78,
            0.065,
            0.093,
            porcelain,
          );
      }
    }
  }

  if (buildings.some((b) => b.skyPark)) {
    // An infinity pool, a timber walkway and a grove on the cantilevered end.
    const roof = SKY_PARK.height + 0.16;
    const put = place({ ...SKY_PARK, front: 1 });
    put(trim, -1.1, roof + 0.54, 0.5, 13, 0.09, 1.43, "#caaf81");
    put(bulbs, -1.1, roof + 0.6, 0.56, 12.8, 0.04, 1.18, "#42d1c3");
    for (const sign of [-1, 1]) {
      put(trim, 0, roof + 0.68, 1.52 * sign, 16.8, 0.048, 0.055, "#cead76");
      for (let i = -8; i <= 8; i += 2)
        put(trim, i, roof + 0.59, 1.52 * sign, 0.046, 0.22, 0.046, "#d3c5a5");
    }
    for (let i = -9; i < 10; i++) {
      const h = 0.85 + 0.46 * random();
      const z = i > 6 || i < -7 ? -0.24 : -0.95;
      put(foliage, i, roof + 0.64, z, 0.78, 0.21, 0.43, leaf());
      if (i % 2)
        put(palms, i, roof + 0.54, z, h, h, h, "#ffffff", random() * 6);
    }
    for (let i = -7; i < 6; i += 2) {
      put(trim, i, roof + 0.64, -0.35, 0.34, 0.095, 0.65, "#f4ece2");
    }
  }
  // Avenues of palms on the coast, broad rain-tree crowns further inland.
  for (const { x, z, size } of trees) {
    const yaw = random() * Math.PI * 2;
    const add = place({ x, z, yaw, front: 1 });
    if (z > -85 || random() < 0.13) {
      add(palms, 0, 0.19, 0, size, size, size, "#ffffff");
    } else {
      add(
        trim,
        0,
        0.17 + size * 0.36,
        0,
        0.054 * size,
        size * 0.72,
        0.054 * size,
        "#655440",
      );
      for (let j = 0; j < 3; j++) {
        const a = (j * Math.PI * 2) / 3;
        add(
          foliage,
          Math.cos(a) * size * 0.16,
          0.17 + size * (0.7 + j * 0.06),
          Math.sin(a) * size * 0.16,
          0.32 * size,
          0.145 * size,
          0.28 * size,
          leaf(),
          a,
        );
      }
    }
  }
  return { decks, foliage, palms, trim, bulbs };
}
