"use client";

import { useEffect, useMemo } from "react";
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  MixOperation,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { useWorldSky } from "./developer-landscape";

export type Point = [number, number, number];
type Finish = "body" | "glass" | "lamp";

// Bake local details into one mesh per finish. The vehicles use moving groups
// for the propellers, leaving even small windows and railings inexpensive.
export class VehicleMesh {
  private parts: Record<Finish, BufferGeometry[]> = {
    body: [],
    glass: [],
    lamp: [],
  };

  add(geometry: BufferGeometry, paint: string, finish: Finish = "body") {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    if (part !== geometry) geometry.dispose();
    part.deleteAttribute("uv");
    const color = new Color(paint);
    const channels = new Float32Array(part.getAttribute("position").count * 3);
    for (let i = 0; i < channels.length; i += 3) color.toArray(channels, i);
    part.setAttribute("color", new Float32BufferAttribute(channels, 3));
    this.parts[finish].push(part);
  }

  box(
    size: Point,
    at: Point,
    color: string,
    rotation: Point = [0, 0, 0],
    finish: Finish = "body",
  ) {
    this.add(
      new BoxGeometry(...size)
        .applyQuaternion(new Quaternion().setFromEuler(new Euler(...rotation)))
        .translate(...at),
      color,
      finish,
    );
  }

  sphere(scale: Point, at: Point, color: string, finish: Finish = "body") {
    const small = Math.max(...scale) <= 0.16;
    this.add(
      new SphereGeometry(1, small ? 9 : 16, small ? 6 : 10)
        .scale(...scale)
        .translate(...at),
      color,
      finish,
    );
  }

  // Circular section between two arbitrary points, tapered for struts and engine nacelles.
  rod(
    a: Point,
    b: Point,
    radius: number,
    color: string,
    end = radius,
    finish: Finish = "body",
    sides = 10,
  ) {
    const tip = new Vector3(...b);
    const base = new Vector3(...a);
    const center = tip.clone().lerp(base, 0.5);
    const body = new CylinderGeometry(end, radius, tip.distanceTo(base), sides);
    body.applyQuaternion(
      new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        tip.sub(base).normalize(),
      ),
    );
    this.add(body.translate(...center.toArray()), color, finish);
  }

  // Parallel rings along local Z. Horizontally squared sections are useful
  // for a raked yacht bow and for the flattened shape of a cockpit canopy.
  loft(
    sections: [z: number, y: number, rx: number, ry: number][],
    color: string,
    exponent = 1,
    finish: Finish = "body",
  ) {
    const vertices: number[] = [],
      indices: number[] = [];
    const n = 24;
    const curve = (t: number) => Math.sign(t) * Math.abs(t) ** exponent;
    for (const [section, [z, y, rx, ry]] of sections.entries()) {
      for (let i = 0; i < n; i++) {
        const angle = (i * 2 * Math.PI) / n;
        vertices.push(
          rx * curve(Math.cos(angle)),
          y + ry * curve(Math.sin(angle)),
          z,
        );
        if (!section) continue;
        const a = (section - 1) * n + i;
        const b = (section - 1) * n + ((i + 1) % n);
        indices.push(a, b, a + n, b, b + n, a + n);
      }
    }
    const last = (sections.length - 1) * n;
    for (let i = 1; i < n - 1; i++)
      indices.push(0, i + 1, i, last, last + i, last + i + 1);
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    this.add(geo, color, finish);
  }

  merge() {
    const combine = (parts: BufferGeometry[]) => {
      if (!parts.length) return null;
      const geometry = mergeGeometries(parts);
      for (const g of parts) g.dispose();
      return geometry;
    };
    return {
      body: combine(this.parts.body),
      glass: combine(this.parts.glass),
      lamp: combine(this.parts.lamp),
    };
  }
}

export function VehicleParts({
  build,
  night = false,
  ground = false,
}: {
  build: (mesh: VehicleMesh) => void;
  night?: boolean;
  ground?: boolean;
}) {
  const sky = useWorldSky(night);
  const model = useMemo(() => {
    const mesh = new VehicleMesh();
    build(mesh);
    return mesh.merge();
  }, [build]);
  useEffect(
    () => () => {
      for (const item of Object.values(model)) item?.dispose();
    },
    [model],
  );
  return (
    <>
      {model.body && (
        <mesh geometry={model.body} castShadow={!ground} receiveShadow>
          <meshStandardMaterial
            vertexColors
            roughness={ground ? 0.85 : 0.36}
            metalness={ground ? 0.04 : 0.18}
          />
        </mesh>
      )}
      {model.glass && (
        <mesh geometry={model.glass} castShadow>
          <meshPhongMaterial
            vertexColors
            envMap={sky}
            combine={MixOperation}
            reflectivity={night ? 0.44 : 0.32}
            shininess={100}
            specular="#e4faff"
          />
        </mesh>
      )}
      {model.lamp && (
        <mesh geometry={model.lamp}>
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>
      )}
    </>
  );
}
