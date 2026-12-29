"use client";

import { useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import {
  CatmullRomCurve3,
  Color,
  Frustum,
  type InstancedMesh,
  MathUtils,
  Matrix4,
  Object3D,
  Sphere,
  Vector3,
} from "three";
import { GARAGE, STREETS, type Street } from "@/lib/data/world-city";
import type { WorldPose } from "./developer-world";
import { VehicleMesh } from "./vehicle-mesh";

// Both sides of each boulevard form one continuous drive. Small semicircles
// turn cars back before the waterfront, even when both ends are in view.
function circuit({ points, width }: Street) {
  const lane = width * 0.276;
  const path: Vector3[] = [];
  for (const side of [points, [...points].reverse()]) {
    const p = side.map(([x, z]) => new Vector3(x, 0.18, z));
    for (let i = 1; i < p.length; i++) {
      const start = p[i - 1],
        end = p[i];
      const forward = end.clone().sub(start).normalize();
      const right = new Vector3(forward.z, 0, -forward.x);
      const from = i === 1 ? 7 : 1.8;
      const to = start.distanceTo(end) - (i === p.length - 1 ? 7 : 1.8);
      const count = Math.max(1, Math.ceil((to - from) / 5));
      for (let j = 0; j <= count; j++) {
        const at = start
          .clone()
          .addScaledVector(forward, MathUtils.lerp(from, to, j / count))
          .addScaledVector(right, lane);
        // Leave the north curb and the garage forecourt clear.
        if (at.z > GARAGE.z + 8 && at.z < GARAGE.z + 15 && forward.x > 0.8)
          at.z +=
            1.15 * (1 - MathUtils.smoothstep(Math.abs(at.x - GARAGE.x), 4, 13));
        path.push(at);
      }
      if (i === p.length - 1) {
        for (let j = 1; j < 8; j++) {
          const a = (j * Math.PI) / 8;
          path.push(
            end
              .clone()
              .addScaledVector(forward, lane * Math.sin(a) - 7)
              .addScaledVector(right, lane * Math.cos(a)),
          );
        }
      }
    }
  }
  const curve = new CatmullRomCurve3(path, true);
  curve.arcLengthDivisions = path.length * 10;
  return curve;
}

const colors = [
  "#f4d066",
  "#bf3930",
  "#e8ece6",
  "#458b9d",
  "#173b53",
  "#db7b42",
  "#4c9190",
].map((c) => new Color(c));
function fleet() {
  return [8, 5, 7].flatMap((count, road) => {
    const route = circuit(STREETS[road]);
    const length = route.getLength();
    return Array.from({ length: count }, (_, index) => {
      const distance = ((index + 0.34 + road * 0.16) * length) / count;
      return {
        route,
        length,
        road,
        distance,
        speed: 3.45 + road * 0.35,
        offset: 0,
        cleared: false,
        point: route.getPointAt(distance / length),
        direction: route.getTangentAt(distance / length),
        paint: colors[(index * 3 + road) % colors.length],
        tall: (index + road) % 3 === 1,
      };
    });
  });
}

type Car = ReturnType<typeof fleet>[number];

function advance(car: Car, cars: Car[], player: WorldPose, dt: number) {
  const { point, direction } = car;
  let speed = 3.45 + car.road * 0.35;
  let offset = 0;
  // Follow at a safe interval. Give through traffic priority at the two
  // crossings so cars from the shorter roads wait for a free gap.
  const junction =
    car.road === 1
      ? STREETS[1].points[3]
      : car.road === 2
        ? STREETS[2].points[2]
        : null;
  for (const other of cars) {
    if (other === car) continue;
    if (other.road === car.road) {
      const gap = (other.distance - car.distance + car.length) % car.length;
      speed = Math.min(speed, Math.max(0, (gap - 3.2) * 1.5));
    } else if (junction && other.road === 0) {
      const ahead =
        (junction[0] - point.x) * direction.x +
        (junction[1] - point.z) * direction.z;
      // Once inside the junction, commit to crossing both lanes.
      if (ahead < 4.25 || ahead > 11) continue;
      const x = junction[0] - other.point.x,
        z = junction[1] - other.point.z;
      const approaching = x * other.direction.x + z * other.direction.z;
      if (approaching > -4 && approaching < 14 && x * x + z * z < 205)
        speed = Math.min(speed, Math.max(0, (ahead - 5.4) * 1.6));
    }
  }
  // Forecast the driver's path. Wait for a pedestrian or stationary vehicle,
  // and ease toward the median when the player overtakes or drives at us.
  const dx = player.x - point.x,
    dz = player.z - point.z;
  if (!player.flight && dx * dx + dz * dz < 24 * 24) {
    const heading = player.yaw - (player.slip ?? 0);
    const vx = Math.sin(heading) * player.speed,
      vz = Math.cos(heading) * player.speed;
    const ahead = dx * direction.x + dz * direction.z;
    const closing = car.speed - vx * direction.x - vz * direction.z;
    const t = MathUtils.clamp(ahead / (closing || 0.001), 0, 1.05);
    const lateral =
      (dx + vx * t) * direction.z - (dz + vz * t) * direction.x + car.offset;
    if (Math.abs(lateral) < 1.7) {
      if (ahead >= 0 && ahead < 9)
        speed = Math.min(speed, Math.max(0, (ahead - 3) * 1.3));
      if (Math.abs(player.speed) > 1 && (Math.abs(ahead) < 4 || t > 0)) {
        offset = lateral < -0.6 ? 0.6 : -1.68;
      }
    }
  }
  const parked = player.parked;
  if (parked) {
    const x = parked.x - point.x,
      z = parked.z - point.z;
    const ahead = x * direction.x + z * direction.z;
    if (ahead > 0 && Math.abs(x * direction.z - z * direction.x) < 1.45)
      speed = Math.min(speed, Math.max(0, (ahead - 3) * 1.3));
  }
  car.speed = MathUtils.damp(car.speed, speed, speed < car.speed ? 9 : 3, dt);
  car.offset = MathUtils.damp(car.offset, offset, offset === 0 ? 2.5 : 6, dt);
  car.distance = (car.distance + dt * car.speed) % car.length;
  const progress = car.distance / car.length;
  car.route.getPointAt(progress, point);
  car.route.getTangentAt(progress, direction);
  point.x += direction.z * car.offset;
  point.z -= direction.x * car.offset;
}

// Project the player's footprint onto the traffic car's two axes. A clean
// side-by-side pass has much less separation than a nose-to-nose approach.
function overlaps(
  { point, direction }: Car,
  player: Pick<WorldPose, "x" | "z" | "yaw">,
  walking = false,
) {
  const x = player.x - point.x,
    z = player.z - point.z;
  if (x * x + z * z > 5.4) return false;
  const side = Math.abs(x * direction.z - z * direction.x);
  const along = Math.abs(x * direction.x + z * direction.z);
  if (walking) return side < 0.71 && along < 1.14;
  const a = player.yaw - Math.atan2(direction.x, direction.z);
  const sin = Math.abs(Math.sin(a)),
    cos = Math.abs(Math.cos(a));
  return side < 0.45 + 0.5 * cos + sin && along < 0.86 + cos + 0.5 * sin;
}

// Three batches for the whole fleet. Tint only the coachwork per instance,
// keeping the tyres, glazing and running lights independent of the paint.
function sedan() {
  const m = new VehicleMesh();
  const trim = "#14252d",
    white = "#ffffff";
  m.loft(
    [
      [-0.8, 0.28, 0.31, 0.116],
      [-0.74, 0.286, 0.37, 0.158],
      [-0.42, 0.305, 0.38, 0.164],
      [0.39, 0.286, 0.38, 0.15],
      [0.71, 0.273, 0.37, 0.13],
      [0.81, 0.24, 0.3, 0.089],
    ],
    white,
    0.42,
  );
  m.loft(
    [
      [-0.6, 0.423, 0.3, 0.02],
      [-0.34, 0.499, 0.322, 0.151],
      [0.137, 0.51, 0.317, 0.147],
      [0.423, 0.423, 0.311, 0.021],
    ],
    "#345364",
    0.42,
    "glass",
  );
  m.box([0.496, 0.036, 0.46], [0, 0.657, -0.095], white);
  m.box([0.57, 0.053, 0.055], [0, 0.204, 0.794], trim, [0, 0, 0], "glass");
  m.box([0.176, 0.069, 0.018], [0, 0.222, -0.8], "#d2dfde", [0, 0, 0], "glass");
  m.box([0.705, 0.009, 1.46], [0, 0.012, 0], "#22272b", [0, 0, 0], "glass");
  for (const s of [-1, 1]) {
    m.box([0.085, 0.052, 0.079], [s * 0.352, 0.48, 0.259], white);
    m.box(
      [0.022, 0.199, 0.039],
      [s * 0.311, 0.526, -0.12],
      trim,
      [0, 0, -s * 0.21],
      "glass",
    );
    for (const z of [-0.511, 0.511]) {
      m.rod(
        [s * 0.317, 0.146, z],
        [s * 0.395, 0.146, z],
        0.146,
        "#10171b",
        0.146,
        "glass",
        14,
      );
      m.rod(
        [s * 0.388, 0.146, z],
        [s * 0.398, 0.146, z],
        0.083,
        "#b6c5cc",
        0.083,
        "glass",
      );
      m.rod(
        [s * 0.399, 0.146, z],
        [s * 0.401, 0.146, z],
        0.038,
        trim,
        0.038,
        "glass",
      );
    }
    m.box(
      [0.165, 0.048, 0.05],
      [s * 0.24, 0.304, 0.794],
      "#fff5ca",
      [0, s * 0.26, 0],
      "lamp",
    );
    m.box(
      [0.194, 0.054, 0.033],
      [s * 0.237, 0.332, -0.8],
      "#ff3729",
      [0, -s * 0.13, 0],
      "lamp",
    );
  }
  return m.merge();
}

export function CityTraffic({
  pose,
  night,
}: {
  pose: RefObject<WorldPose>;
  night: boolean;
}) {
  const paint = useRef<InstancedMesh>(null);
  const trim = useRef<InstancedMesh>(null);
  const lights = useRef<InstancedMesh>(null);
  const model = useMemo(sedan, []);
  useEffect(
    () => () => {
      for (const part of Object.values(model)) part?.dispose();
    },
    [model],
  );
  const cars = useMemo(fleet, []);
  const scratch = useMemo(
    () => ({
      matrix: new Matrix4(),
      volume: new Frustum(),
      sphere: new Sphere(new Vector3(), 1.2),
      transform: new Object3D(),
    }),
    [],
  );
  useFrame(({ camera, invalidate }, delta) => {
    const body = paint.current,
      glass = trim.current,
      lamp = lights.current;
    if (!body || !glass || !lamp) return;
    const player = pose.current;
    const { matrix, volume, sphere, transform } = scratch;
    volume.setFromProjectionMatrix(
      matrix.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    const dt = player.paused ? 0 : Math.min(delta, 0.12);
    let count = 0,
      close = false;
    for (const car of cars) {
      if (dt) advance(car, cars, player, dt);
      const { point, direction } = car;
      const range = camera.position.distanceToSquared(point);
      const visible =
        range < (night ? 92 : 134) ** 2 &&
        volume.intersectsSphere(sphere.set(point, 1.2));
      // A teleport or sudden boost can leave no reaction distance. Suppress
      // that car until it leaves the camera, never popping back into view.
      const parked = player.parked;
      if (
        (!player.flight && overlaps(car, player, !!parked)) ||
        (parked && overlaps(car, parked))
      )
        car.cleared = true;
      else if (!visible) car.cleared = false;
      if (!visible || car.cleared) continue;
      if (range < 48 ** 2) close = true;
      transform.position.copy(point);
      transform.rotation.y = Math.atan2(direction.x, direction.z);
      transform.scale.set(1, car.tall ? 1.12 : 1, car.tall ? 0.96 : 1);
      transform.updateMatrix();
      body.setMatrixAt(count, transform.matrix);
      glass.setMatrixAt(count, transform.matrix);
      lamp.setMatrixAt(count, transform.matrix);
      body.setColorAt(count++, car.paint);
    }
    body.count = glass.count = lamp.count = count;
    if (!count) return;
    body.instanceMatrix.needsUpdate =
      glass.instanceMatrix.needsUpdate =
      lamp.instanceMatrix.needsUpdate =
        true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    if (close && !player.paused) invalidate();
  });
  return (
    <>
      <instancedMesh
        ref={paint}
        args={[model.body ?? undefined, undefined, cars.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial metalness={0.28} roughness={0.29} />
      </instancedMesh>
      <instancedMesh
        ref={trim}
        args={[model.glass ?? undefined, undefined, cars.length]}
        frustumCulled={false}
      >
        <meshPhongMaterial vertexColors specular="#8898aa" shininess={72} />
      </instancedMesh>
      <instancedMesh
        ref={lights}
        args={[model.lamp ?? undefined, undefined, cars.length]}
        frustumCulled={false}
      >
        <meshBasicMaterial
          vertexColors
          toneMapped={false}
          color={night ? "#ffffff" : "#ddd7ca"}
        />
      </instancedMesh>
    </>
  );
}
