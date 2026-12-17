import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  Color,
  DoubleSide,
  type InstancedMesh,
  Object3D,
  SRGBColorSpace,
  type Texture,
} from "three";
import {
  CANALS,
  CITY,
  CITY_SCENE,
  STREETS,
  type Street,
} from "@/lib/data/world-city";
import type { WorldTheme } from "@/lib/data/world-themes";
import { skyMapping } from "./world-sky";

// Draw the network in passes. Road surfaces at junctions cover all the curbs below.
function streetsTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 4096;
  canvas.height = 2048;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to draw the city streets");
  const ctx = context;
  ctx.scale(canvas.width / CITY.width, canvas.height / CITY.depth);
  ctx.translate(CITY.width / 2 - CITY.x, CITY.depth / 2 - CITY.z);
  ctx.lineJoin = ctx.lineCap = "round";
  function stroke({ points, width }: Street, color: string, offset: number) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width + offset;
    ctx.beginPath();
    for (const [x, z] of points) ctx.lineTo(x, z);
    ctx.stroke();
  }
  for (const line of CANALS) {
    stroke(line, "#718780", 1.05);
    stroke(line, "#aec6bd", 0.32);
    stroke(line, "#36acb8", 0);
    stroke(line, "#247c91", -0.5);
  }
  for (const [offset, color] of [
    [1.04, "#777e79"],
    [0.93, "#b4b4ac"],
    [0.14, "#ecdfc5"],
    [0, "#343b41"],
    [-0.25, "#e0e1da"],
    [-0.38, "#464c52"],
  ] as const)
    for (const road of STREETS) stroke(road, color, offset);

  for (const { points, width } of STREETS) {
    if (width < 3.2) continue;
    const line = { points, width: 0.09 };
    ctx.setLineDash(width >= 5 ? [0.95, 0.82] : [0.65, 1.16]);
    stroke(line, "#eee5d9", 0);
    ctx.setLineDash([]);
    if (width < 5) continue;
    stroke(line, "#ffca68", 0.17);
    stroke(line, "#45484d", 0);
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [x1, z1] = points[i];
      ctx.save();
      ctx.translate(x, z);
      ctx.rotate(Math.atan2(z1 - z, x1 - x));
      ctx.fillStyle = "#dedcd7";
      for (let t = 0.7; t < Math.hypot(x1 - x, z1 - z) - 0.9; t += 1.54) {
        for (const sign of [-1, 1])
          ctx.fillRect(t, sign * width * 0.24, 0.74, 0.074);
      }
      ctx.restore();
    }
  }
  for (const [x, z] of [
    [0, -113.31],
    [-49.69, -99.88],
    [57.5, -90.5],
  ]) {
    ctx.fillStyle = "#464c52";
    ctx.beginPath();
    ctx.arc(x, z, 4.05, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = "#e6e4dc";
    ctx.lineWidth = 0.09;
    ctx.setLineDash([0.55, 0.68]);
    ctx.beginPath();
    ctx.arc(x, z, 2.4, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

const { buildings, lights, trees } = CITY_SCENE;
type Part = [number, number, number, number, number, number, number, string];
const trim: Part[] = [];
const bulbs: Part[] = [];
for (const { x, z, width, depth, height, yaw, style } of buildings) {
  const roof = height + 0.16;
  const stone = style === 1 ? "#d4aa88" : "#d4d4d1";
  trim.push(
    [x, roof, z, width + 0.15, 0.14, depth + 0.15, yaw, stone],
    [x, roof + 0.22, z, width * 0.4, 0.38, depth * 0.53, yaw, "#6c787e"],
    [x, roof + 0.43, z, width * 0.42, 0.06, depth * 0.55, yaw, "#aeb6bc"],
    [x, 1.04, z, width + 0.23, 0.13, depth + 0.25, yaw, "#475363"],
    [x, 0.21, z, width + 0.56, 0.15, depth + 0.56, yaw, "#a7a69c"],
  );
  if (height > 5) {
    trim.push([x, roof + 0.86, z, 0.04, 1.5, 0.04, yaw, "#465660"]);
    bulbs.push([x, roof + 1.61, z, 0.084, 0.1, 0.084, 0, "#ff7155"]);
  }
  bulbs.push([
    x,
    0.965,
    z,
    width + 0.08,
    0.044,
    depth + 0.08,
    yaw,
    ["#5ef8de", "#ffd786", "#ff6157", "#e9f9ff"][style],
  ]);
  if (style === 3)
    for (let y = 2.3; y < height; y += 1.42)
      trim.push([x, y, z, width + 0.22, 0.092, depth + 0.22, yaw, stone]);
}
for (const { x, z, yaw } of lights) {
  trim.push(
    [x, 1.37, z, 0.059, 2.44, 0.059, yaw, "#34444a"],
    [x, 2.6, z, 0.11, 0.09, 1.03, yaw, "#38404b"],
  );
  bulbs.push([x, 2.547, z, 0.1, 0.04, 0.96, yaw, "#ffebbc"]);
}

function Fixtures({ parts, lit }: { parts: Part[]; lit: boolean }) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const batch = mesh.current;
    if (!batch) return;
    const transform = new Object3D();
    const tint = new Color();
    parts.forEach(([x, y, z, w, h, d, yaw, color], index) => {
      transform.position.set(x, y, z);
      transform.scale.set(w, h, d);
      transform.rotation.y = yaw;
      transform.updateMatrix();
      batch.setMatrixAt(index, transform.matrix);
      batch.setColorAt(index, tint.set(color));
    });
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    batch.computeBoundingSphere();
  }, [parts]);
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, parts.length]}
      receiveShadow={!lit}
    >
      <boxGeometry />
      {lit ? (
        <meshBasicMaterial toneMapped={false} />
      ) : (
        <meshStandardMaterial roughness={0.68} />
      )}
    </instancedMesh>
  );
}

function Skyline({
  theme,
  panorama,
}: {
  theme: WorldTheme;
  panorama: Texture;
}) {
  const ref = useRef<InstancedMesh>(null);
  const uniforms = useMemo(
    () => ({
      panorama: { value: panorama },
      skylineScale: { value: 2.6 },
      night: { value: theme.id === "night" ? 1 : 0 },
      haze: { value: new Color(theme.fog) },
    }),
    [theme, panorama],
  );
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const transform = new Object3D();
    buildings.forEach(({ x, z, yaw, width, height, depth }, i) => {
      transform.position.set(x, 0.16 + height * 0.5, z);
      transform.rotation.y = yaw;
      transform.scale.set(width, height, depth);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, buildings.length]}
      castShadow
    >
      <boxGeometry />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
      varying vec3 wall,world;
      varying vec2 grid;
      varying float seed;
      void main(){
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        world=p.xyz;
        wall=normalize(mat3(instanceMatrix)*normal);
        seed=instanceMatrix[3].x;
        float span=length(abs(normal.x)>.5?instanceMatrix[2].xyz:instanceMatrix[0].xyz);
        grid=uv*floor(vec2(span/.29,instanceMatrix[1].y/.48));
        gl_Position=projectionMatrix*viewMatrix*p;
      }`}
        fragmentShader={`
        ${skyMapping}
        uniform float night;
        uniform vec3 haze;
        varying vec3 wall,world;
        varying vec2 grid;
        varying float seed;
        float hash(vec2 p){return fract(sin(dot(p,vec2(11.71,27.37)))*3953.25);}
        void main(){
          vec3 view=normalize(world-cameraPosition);
          vec3 ray=reflect(view,wall);
          vec3 sky=skyColor(ray);
          vec2 cell=floor(grid);
          vec2 uv=fract(grid);
          vec2 border=min(uv,1.-uv);
          vec2 aa=max(.5*fwidth(grid),vec2(.001));
          float style=fract(seed*1.23);
          float bay=hash(vec2(floor(cell.x/3.),cell.y)+seed);
          float room=hash(cell+seed);
          float wide=step(.44,style);
          vec2 frame=mix(vec2(.125,.18),vec2(.036,.073),wide);
          if(world.y<.95)frame=vec2(.037,.066);
          vec2 mask=smoothstep(frame-aa,frame+aa,border);
          float sun=max(0.,dot(wall,normalize(vec3(-.7,.55,-.64))));
          vec3 stone=mix(vec3(.76,.61,.47),vec3(.7,.75,.75),style);
          stone*=mix(1.,.42,wide)*(.51+sun*.6)*(1.-.92*night);
          vec3 glass=mix(vec3(.044,.12,.16),vec3(.015,.035,.071),night)
                    +sky*(.12+.27*pow(1.-abs(dot(view,wall)),2.));
          glass*=.48+.32*uv.y+.26*room;
          vec3 warm=bay>.73?vec3(1.,.66,.31):vec3(.37,.79,1.);
          float lamp=smoothstep(.53,.7,bay)*(.16+.84*room*room);
          glass+=warm*lamp*(.07+night)*(.49+.51*uv.y);
          vec3 color=mix(stone,glass,mask.x*mask.y);
          color*=mix(.63,1.,smoothstep(.16,2.5,world.y));
          float high=smoothstep(12.,26.,cameraPosition.y);
          float fog=smoothstep(20.+high*50.,mix(132.,90.,night)+high*152.,length(world-cameraPosition));
          gl_FragColor=vec4(mix(color,haze,fog),1.);
          #include <colorspace_fragment>
      }`}
      />
    </instancedMesh>
  );
}

export function WorldCity({
  theme,
  panorama,
  fir,
  ground,
}: {
  theme: WorldTheme;
  panorama: Texture;
  fir: Texture;
  ground: Texture;
}) {
  const map = useMemo(streetsTexture, []);
  useEffect(() => () => map.dispose(), [map]);
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const transform = new Object3D();
    trees.forEach(({ x, z, size }, i) => {
      transform.position.set(x, 0.12 + size * 0.5, z);
      transform.scale.set(size * 0.64, size, 1);
      for (let side = 0; side < 2; side++) {
        transform.rotation.y = i * 1.17 + (side * Math.PI) / 2;
        transform.updateMatrix();
        mesh.setMatrixAt(i * 2 + side, transform.matrix);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  return (
    <>
      <mesh
        position={[CITY.x, 0.18, CITY.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[CITY.width, CITY.depth]} />
        <meshStandardMaterial
          map={map}
          alphaTest={0.44}
          roughness={0.79}
          bumpMap={ground}
          bumpScale={0.016}
          onBeforeCompile={(shader) => {
            shader.vertexShader = shader.vertexShader.replace(
              "#include <uv_vertex>",
              "#include <uv_vertex>\n vBumpMapUv=uv*vec2(58.,30.);",
            );
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <map_fragment>",
              "#include <map_fragment>\n diffuseColor.rgb*=.82+.48*texture2D(bumpMap,vBumpMapUv).r;",
            );
          }}
        />
      </mesh>
      <Skyline theme={theme} panorama={panorama} />
      <Fixtures parts={trim} lit={false} />
      <Fixtures parts={bulbs} lit={theme.id === "night"} />
      <instancedMesh
        ref={ref}
        args={[undefined, undefined, trees.length * 2]}
        castShadow
      >
        <planeGeometry />
        <meshLambertMaterial
          map={fir}
          color={theme.id === "autumn" ? "#ffaf70" : "#fcfff8"}
          emissive={theme.snow ? "#26343d" : "#081213"}
          side={DoubleSide}
          alphaTest={0.43}
          alphaToCoverage
        />
      </instancedMesh>
    </>
  );
}
