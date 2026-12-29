import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  type Group,
  type InstancedMesh,
  type MeshBasicMaterial,
  Object3D,
  type ShaderMaterial,
} from "three";
import {
  FORMATION,
  flyby,
  SEA_BIRDS,
  SKY_ROUTE,
  seabird,
} from "@/lib/data/world-airspace";
import { type Point, VehicleMesh } from "./vehicle-mesh";

function gull() {
  const positions: number[] = [],
    colors: number[] = [];
  const tri = (a: Point, b: Point, c: Point, tint: string) => {
    positions.push(...a, ...b, ...c);
    const color = new Color(tint);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  };
  const nose: Point = [0, 0.025, 0.22],
    tail: Point = [0, 0.01, -0.23],
    chest: Point = [0, -0.046, 0.032];
  for (const side of [-1, 1]) {
    const shoulder: Point = [0.05 * side, 0.008, 0.09],
      hip: Point = [0.032 * side, 0, -0.094];
    const joint: Point = [0.235 * side, 0.085, 0.073],
      elbow: Point = [0.29 * side, 0.058, -0.066],
      tip: Point = [0.49 * side, 0.025, -0.156];
    tri(nose, chest, shoulder, "#fff8e7");
    tri(chest, shoulder, hip, "#e1ded6");
    tri(chest, hip, tail, "#8a999d");
    tri(shoulder, hip, joint, "#eeeae3");
    tri(hip, elbow, joint, "#c1c6c2");
    tri(elbow, joint, tip, "#3d5057");
    tri(hip, tail, [0.085 * side, 0.013, -0.235], "#d0d4cc");
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

function Flocks() {
  const ref = useRef<InstancedMesh>(null);
  const model = useMemo(gull, []);
  const transform = useMemo(() => new Object3D(), []);
  const wings = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ time: { value: 0 } }), []);
  useEffect(() => () => model.dispose(), [model]);
  useFrame(({ clock }) => {
    const birds = ref.current;
    if (!birds) return;
    const t = clock.elapsedTime;
    if (wings.current) wings.current.uniforms.time.value = t;
    let id = 0;
    for (const flock of SEA_BIRDS)
      for (let i = 0; i < FORMATION.length; i++) {
        const bird = seabird(t, flock, i);
        transform.position.set(bird.x, bird.y, bird.z);
        transform.rotation.set(0, bird.yaw, bird.bank, "YXZ");
        transform.scale.setScalar(0.77 + 0.12 * Math.sin(i));
        transform.updateMatrix();
        birds.setMatrixAt(id++, transform.matrix);
      }
    birds.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[model, undefined, SEA_BIRDS.length * FORMATION.length]}
      frustumCulled={false}
    >
      <shaderMaterial
        ref={wings}
        uniforms={uniforms}
        side={DoubleSide}
        transparent
        depthWrite={false}
        vertexColors
        vertexShader={`
      uniform float time;
      varying vec3 tint;
      varying float opacity;
      void main(){
        float phase=float(gl_InstanceID)*1.73;
        float stroke=time*10.+phase;
        float sweep=.11+smoothstep(.0,.65,sin(time*1.15+phase))*.65;
        vec3 p=position;
        float span=max(0.,abs(p.x)-.043);
        float flap=sin(stroke-span*1.4)*sweep;
        p.y+=span*flap;
        p.x-=sign(p.x)*span*.38*flap*flap;
        vec4 world=modelMatrix*instanceMatrix*vec4(p,1.);
        float distanceToEye=length(cameraPosition-world.xyz);
        opacity=smoothstep(1.4,5.,distanceToEye)*(1.-smoothstep(42.,89.,distanceToEye));
        tint=color*mix(.7,.19,smoothstep(5.,40.,distanceToEye));
        gl_Position=projectionMatrix*viewMatrix*world;
      }`}
        fragmentShader={`
      varying vec3 tint;
      varying float opacity;
      void main(){
        gl_FragColor=vec4(tint,opacity);
        #include <colorspace_fragment>
      }`}
      />
    </instancedMesh>
  );
}

function airliner() {
  const m = new VehicleMesh();
  m.loft(
    [
      [-8, 1.1, 0.07, 0.13],
      [-6, 0.67, 0.49, 0.55],
      [-3.3, 0.15, 0.91, 0.94],
      [4, 0.15, 0.91, 0.94],
      [6, 0.12, 0.85, 0.84],
      [7.1, -0.04, 0.59, 0.55],
      [7.9, -0.15, 0.12, 0.12],
    ],
    "#f2f0e7",
  );
  m.box([0.21, 2.9, 2.1], [0, 1.94, -6.4], "#1c796b", [-0.45, 0, 0]);
  for (const side of [-1, 1]) {
    m.box([8.4, 0.24, 1.76], [3.8 * side, 0, -0.66], "#d6e1de", [
      0,
      0.36 * side,
      0.077 * side,
    ]);
    m.box([0.18, 0.86, 0.81], [7.7 * side, 0.51, -2.11], "#1c796b", [
      0,
      0,
      -0.22 * side,
    ]);
    m.box([3.25, 0.13, 1.13], [1.49 * side, 0.79, -6.49], "#d6e1de", [
      0,
      0.29 * side,
      0,
    ]);
    m.rod(
      [2.87 * side, -0.69, -1.12],
      [2.87 * side, -0.69, 1.42],
      0.46,
      "#1c796b",
      0.59,
    );
  }
  return m.merge().body;
}

// Vertex opacity disperses the two trails over the last four seconds of arc.
function contrails() {
  const positions: number[] = [],
    color: number[] = [],
    index: number[] = [];
  for (const side of [-1, 1])
    for (let i = 0; i <= 24; i++) {
      const t = i / 24,
        angle = t * SKY_ROUTE.speed * 4;
      const start = positions.length / 3;
      for (const edge of [-1, 1]) {
        const width = 0.14 + 1.45 * t;
        positions.push(
          SKY_ROUTE.radius * (Math.cos(angle) - 1) + 2.87 * side + edge * width,
          -0.69 + t * 0.24,
          -1.2 - SKY_ROUTE.radius * Math.sin(angle),
        );
        color.push(1, 1, 1, 0.48 * (1 - t) ** 2);
      }
      if (i)
        index.push(start - 2, start - 1, start, start, start - 1, start + 1);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(color, 4));
  geometry.setIndex(index);
  return geometry;
}

export function SkyTraffic({ night }: { night: boolean }) {
  const plane = useRef<Group>(null);
  const strobe = useRef<MeshBasicMaterial>(null);
  const body = useMemo(airliner, []);
  const trail = useMemo(contrails, []);
  useEffect(
    () => () => {
      body?.dispose();
      trail.dispose();
    },
    [body, trail],
  );
  useFrame(({ clock, camera }) => {
    if (!plane.current) return;
    const t = clock.elapsedTime;
    const { x, y, z, yaw } = flyby(t);
    plane.current.position.set(x, y, z);
    plane.current.rotation.y = yaw;
    plane.current.visible = camera.type === "PerspectiveCamera";
    if (strobe.current) strobe.current.opacity = t % 1.35 < 0.17 ? 1 : 0.24;
  });
  return (
    <>
      {!night && <Flocks />}
      <group ref={plane}>
        {body && (
          <mesh geometry={body}>
            <meshLambertMaterial
              fog={false}
              vertexColors
              color={night ? "#849ea1" : "#ffffff"}
            />
          </mesh>
        )}
        {!night && (
          <mesh geometry={trail} renderOrder={-1}>
            <meshBasicMaterial
              vertexColors
              transparent
              depthWrite={false}
              side={DoubleSide}
              fog={false}
            />
          </mesh>
        )}
        <mesh position={[0, 3.45, -6.7]}>
          <sphereGeometry args={[0.46, 8, 6]} />
          <meshBasicMaterial
            ref={strobe}
            color="#ff7954"
            transparent
            toneMapped={false}
            fog={false}
          />
        </mesh>
      </group>
    </>
  );
}
