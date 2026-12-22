import {
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Shape,
} from "three";

// A soft-edged slab with a wider curve on the side facing the street.
export function planterSlab() {
  const outline = new Shape();
  outline.moveTo(-0.5, -0.36);
  outline.quadraticCurveTo(-0.5, -0.5, -0.33, -0.5);
  outline.lineTo(0.33, -0.5);
  outline.quadraticCurveTo(0.5, -0.5, 0.5, -0.36);
  outline.lineTo(0.5, 0.4);
  outline.quadraticCurveTo(0.5, 0.5, 0.4, 0.5);
  outline.lineTo(-0.4, 0.5);
  outline.quadraticCurveTo(-0.5, 0.5, -0.5, 0.4);
  outline.closePath();
  return new ExtrudeGeometry(outline, {
    depth: 1,
    bevelEnabled: false,
    curveSegments: 3,
  })
    .translate(0, 0, -0.5)
    .rotateX(-Math.PI / 2);
}

export function crown() {
  const mesh = new IcosahedronGeometry(1, 0);
  const points = mesh.getAttribute("position");
  const colors = [];
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i),
      x = points.getX(i),
      z = points.getZ(i);
    const glow = 0.77 + 0.48 * y + 0.09 * x;
    colors.push(glow, glow, 0.84 - 0.15 * y);
    points.setXYZ(i, x * (1 - 0.25 * y), y + 0.14 * x * z, z * (1 - 0.18 * y));
  }
  mesh.setAttribute("color", new Float32BufferAttribute(colors, 3));
  mesh.computeVertexNormals();
  return mesh;
}

type Point = [number, number, number];
export function palm() {
  // One instanced palm includes the tapered trunk and folded, arching fronds.
  const vertices: number[] = [],
    colors: number[] = [];
  const triangle = (a: Point, b: Point, c: Point, tint: Color) => {
    vertices.push(...a, ...b, ...c);
    for (let j = 0; j < 3; j++) colors.push(tint.r, tint.g, tint.b);
  };
  const bark = new Color("#80694c");
  const trunk = (i: number, top: boolean): Point => {
    const t = (i * Math.PI) / 3;
    const r = top ? 0.018 : 0.032;
    return [
      r * Math.cos(t) + (top ? 0.04 : 0),
      top ? 0.82 : 0,
      r * Math.sin(t),
    ];
  };
  for (let j = 0; j < 6; j++) {
    triangle(trunk(j, false), trunk(j, true), trunk(j + 1, true), bark);
    triangle(trunk(j, false), trunk(j + 1, true), trunk(j + 1, false), bark);
  }
  for (let i = 0; i < 11; i++) {
    const angle = i * 2.4,
      c = Math.cos(angle),
      s = Math.sin(angle);
    const reach = 0.23 + 0.033 * (i % 5);
    const leaf = new Color(["#589943", "#2d7540", "#92ad48", "#498946"][i % 4]);
    const section = (t: number, side: number): Point => {
      const spread = Math.sin(t * Math.PI) * 0.062 * side;
      const y =
        0.81 +
        t * (0.63 - 0.052 * (i % 5)) -
        t * t * 0.55 -
        Math.abs(spread) * 0.42;
      return [0.04 + reach * t * c - spread * s, y, t * reach * s + spread * c];
    };
    for (const side of [-1, 1]) {
      const shade = leaf.clone().multiplyScalar(side === 1 ? 1 : 0.72);
      triangle(section(0, 0), section(0.46, 0), section(0.46, side), shade);
      triangle(section(0.46, 0), section(0.82, 0), section(0.46, side), shade);
      triangle(
        section(0.46, side),
        section(0.82, 0),
        section(0.78, side),
        shade,
      );
      triangle(section(0.82, 0), section(1, 0), section(0.78, side), shade);
    }
  }
  const geom = new BufferGeometry();
  geom.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geom.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
}
