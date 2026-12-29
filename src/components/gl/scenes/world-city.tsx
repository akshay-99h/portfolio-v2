import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  Color,
  DoubleSide,
  FrontSide,
  type InstancedMesh,
  Object3D,
  SRGBColorSpace,
  type Texture,
} from "three";
import { QUAY_BUILDINGS } from "@/lib/data/developer-world";
import {
  type Building,
  CANALS,
  CITY,
  CITY_SCENE,
  LOBBY,
  STOREY,
  STREETS,
  type Street,
} from "@/lib/data/world-city";
import {
  developGardens,
  type CityPart as Part,
} from "@/lib/data/world-gardens";
import type { WorldTheme } from "@/lib/data/world-themes";
import { crown, palm, planterSlab } from "./city-planting";
import { SkyPark } from "./sky-park";
import { type SkyUniforms, skyMapping } from "./world-sky";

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
  // Pave each plot down to the curb. Baked contact shading still anchors
  // the walls on phones where real-time shadow maps are disabled.
  for (const block of CITY_SCENE.buildings) {
    ctx.save();
    ctx.translate(block.x, block.z);
    ctx.rotate(-block.yaw);
    const pad = (margin: number, color: string) => {
      const w = block.width / 2 + margin,
        d = block.depth / 2 + margin;
      ctx.fillStyle = color;
      ctx.fillRect(-w, -d, w * 2, d * 2);
    };
    pad(0.84, "#817e74");
    pad(0.77, block.style === 1 ? "#b8a89a" : "#a3a49d");
    ctx.fillStyle = "rgba(42,40,39,.2)";
    for (let x = -block.width / 2; x < block.width / 2 + 0.77; x += 0.84)
      ctx.fillRect(x, -block.depth / 2 - 0.77, 0.033, block.depth + 1.54);
    for (let z = -block.depth / 2; z < block.depth / 2 + 0.77; z += 0.84)
      ctx.fillRect(-block.width / 2 - 0.77, z, block.width + 1.54, 0.033);
    for (let t = 0.62; t > 0.05; t -= 0.08) pad(t, "rgba(19,26,31,.098)");
    ctx.restore();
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
  // Paint only the approaches to real junctions; keep mid-block lanes clear.
  for (const { points, width } of STREETS) {
    if (width < 3.9) continue;
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i];
      if (
        !STREETS.some(
          (other) =>
            other.points !== points &&
            other.points.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.36),
        )
      )
        continue;
      for (const other of [points[i - 1], points[i + 1]]) {
        if (!other || Math.hypot(other[0] - x, other[1] - z) < 11) continue;
        ctx.save();
        ctx.translate(x, z);
        ctx.rotate(Math.atan2(other[1] - z, other[0] - x));
        ctx.fillStyle = "#464c52";
        ctx.fillRect(4.32, -width / 2 + 0.21, 1.5, width - 0.42);
        ctx.fillStyle = "#d4d2c9";
        const n = Math.floor((width - 0.5) / 0.39);
        for (let j = 0; j < n; j++)
          ctx.fillRect(4.44, (j - n / 2) * 0.39 + 0.09, 1.08, 0.2);
        ctx.fillRect(6.01, 0.18, 0.12, width / 2 - 0.42);
        ctx.restore();
      }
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

const { lights } = CITY_SCENE;
const buildings: Building[] = [...CITY_SCENE.buildings, ...QUAY_BUILDINGS];
const facadeStyles = Float32Array.from(buildings, (building) => building.style);

// Separate the quay and downtown so the city foliage can be culled entirely
// when the player is on the southern islands.
const downtown = developGardens(CITY_SCENE.buildings, CITY_SCENE.trees);
// Frustum culling happens once per batch, so keep the expensive leaf meshes
// in compact blocks. A street-level camera usually sees one or two blocks.
const districts = Array.from({ length: 6 }, (_, id) => {
  const inDistrict = ([x, , z]: Part) =>
    (x < CITY.x - 40 ? 0 : x > CITY.x + 40 ? 2 : 1) + (z < CITY.z ? 3 : 0) ===
    id;
  return {
    id,
    foliage: downtown.foliage.filter(inDistrict),
    decks: downtown.decks.filter(inDistrict),
    palms: downtown.palms.filter(inDistrict),
  };
});
const quay = developGardens(QUAY_BUILDINGS, []);
const trim: Part[] = [];
const bulbs: Part[] = [];
// Work in each building’s local frame so shop doors face the street on
// both sides of each block. All box trim and lighting share two draw calls.
for (const {
  x,
  z,
  width,
  depth,
  height,
  yaw,
  style,
  front,
  skyPark,
} of buildings) {
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  const part = (
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    tint: string,
    lit = false,
  ) => {
    (lit ? bulbs : trim).push([
      x + u * cos + v * front * sin,
      y,
      z - u * sin + v * front * cos,
      w,
      h,
      d,
      yaw,
      tint,
    ]);
  };
  const roof = height + 0.16,
    face = depth / 2;
  const stone = ["#c9d9d5", "#ecd6b2", "#efece0", "#e4dfd5"][style];
  const fascia = ["#295456", "#a25338", "#2b665e", "#855735"][style];
  const metal = "#465057";
  const side = Math.sin(x * 6) < 0 ? -1 : 1;
  part(0, 0.205, 0, width + 0.46, 0.09, depth + 0.46, "#9e9c97");
  if (!skyPark) {
    part(0, roof, 0, width + 0.16, 0.14, depth + 0.16, stone);
    part(0, roof + 0.08, 0, width - 0.15, 0.034, depth - 0.15, "#7d8280");
    part(
      -side * width * 0.21,
      roof + 0.33,
      -depth * 0.18,
      width * 0.3,
      0.53,
      depth * 0.35,
      "#717779",
    );
    part(
      -side * width * 0.21,
      roof + 0.63,
      -depth * 0.18,
      width * 0.31,
      0.076,
      depth * 0.37,
      stone,
    );
    if (width > 5.6) {
      for (const offset of [-0.48, 0.48]) {
        part(
          side * width * 0.21,
          roof + 0.23,
          offset,
          1.12,
          0.3,
          0.72,
          "#a6abaa",
        );
        part(side * width * 0.21, roof + 0.39, offset, 0.86, 0.04, 0.53, metal);
      }
    }
    if (height > 10 && style === 0) {
      part(0, roof + 0.7, 0, 0.04, 1.3, 0.04, metal);
      part(0, roof + 1.35, 0, 0.08, 0.1, 0.08, "#f85842", true);
    }
  }
  // A pair of full-height smoked glass doors recessed between piers.
  const center = width > 5.6 ? side * width * 0.16 : 0;
  const canopy = Math.min(width * 0.64, 3.7);
  part(center, 0.78, face + 0.03, 1.24, 1.09, 0.076, "#21343e");
  part(center, 0.82, face + 0.073, 1.08, 0.91, 0.032, "#486370");
  part(center, 0.78, face + 0.105, 0.036, 1.05, 0.036, metal);
  part(center, 1.47, face + 0.21, canopy, 0.17, 0.56, fascia);
  part(center, 1.377, face + 0.35, canopy - 0.14, 0.023, 0.08, "#ffe2a9", true);
  part(0, LOBBY + 0.16, 0, width + 0.13, 0.13, depth + 0.13, stone);
  for (const sign of [-1, 1]) {
    part(center + sign * 0.68, 0.83, face + 0.04, 0.11, 1.2, 0.17, stone);
    part(
      center + sign * 0.065,
      0.71,
      face + 0.113,
      0.023,
      0.23,
      0.04,
      "#ccd3c9",
    );
  }
  if (skyPark) continue;
  if (style === 0 || style === 2) {
    for (const lane of [-0.48, -0.24, 0.24, 0.48]) {
      part(
        width * lane,
        (height + LOBBY) / 2 + 0.16,
        face + 0.057,
        style === 2 ? 0.19 : 0.082,
        height - LOBBY,
        0.23,
        style === 0 ? "#b8986d" : stone,
      );
    }
  } else {
    for (let y = LOBBY + 0.16; y < roof - 0.1; y += STOREY) {
      if (style === 1 && height >= 8) {
        const wing = width * 0.22 * side;
        part(wing, y, face + 0.14, width * 0.43, 0.095, 0.41, stone);
        part(wing, y + 0.24, face + 0.31, width * 0.43, 0.38, 0.048, "#427f78");
      } else {
        part(0, y + 0.058, 0, width + 0.23, 0.11, depth + 0.23, stone);
      }
    }
  }
}
trim.push(...quay.trim, ...downtown.trim);
bulbs.push(...quay.bulbs, ...downtown.bulbs);
for (const { x, z, yaw } of lights) {
  trim.push(
    [x, 1.8, z, 0.059, 3.25, 0.059, yaw, "#34444a"],
    [x, 0.4, z, 0.14, 0.54, 0.14, yaw, "#505757"],
    [x, 3.44, z, 0.13, 0.09, 1.03, yaw, "#38404b"],
  );
  bulbs.push([x, 3.387, z, 0.11, 0.04, 0.96, yaw, "#ffebbc"]);
}

function Fixtures({
  parts,
  lit = false,
  kind = "box",
  tint = "#ffffff",
}: {
  parts: Part[];
  lit?: boolean;
  kind?: "box" | "palm" | "crown" | "slab";
  tint?: string;
}) {
  const shape = useMemo(() => {
    if (kind === "palm") return palm();
    if (kind === "crown") return crown();
    if (kind === "slab") return planterSlab();
  }, [kind]);
  useEffect(() => () => shape?.dispose(), [shape]);
  const plant = kind === "palm" || kind === "crown";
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
      args={[shape, undefined, parts.length]}
      receiveShadow={!lit}
    >
      {!shape && <boxGeometry />}
      {plant ? (
        <meshLambertMaterial
          vertexColors
          color={tint}
          side={kind === "palm" ? DoubleSide : FrontSide}
        />
      ) : lit ? (
        <meshBasicMaterial toneMapped={false} />
      ) : (
        <meshStandardMaterial roughness={0.68} />
      )}
    </instancedMesh>
  );
}

function GardenPlanting({
  theme,
  plots,
}: {
  theme: WorldTheme;
  plots: Pick<typeof downtown, "decks" | "foliage" | "palms">;
}) {
  const tint = theme.snow
    ? "#d5e7de"
    : theme.id === "autumn"
      ? "#ffbe72"
      : "#ffffff";
  return (
    <>
      <Fixtures parts={plots.decks} kind="slab" />
      <Fixtures parts={plots.foliage} kind="crown" tint={tint} />
      <Fixtures parts={plots.palms} kind="palm" tint={tint} />
    </>
  );
}

function Skyline({ theme, sky }: { theme: WorldTheme; sky: SkyUniforms }) {
  const ref = useRef<InstancedMesh>(null);
  const uniforms = useMemo(
    () => ({
      ...sky,
      night: { value: theme.id === "night" ? 1 : 0 },
      haze: { value: new Color(theme.fog) },
    }),
    [theme, sky],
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
      <boxGeometry>
        <instancedBufferAttribute
          attach="attributes-facadeStyle"
          args={[facadeStyles, 1]}
        />
      </boxGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
      attribute float facadeStyle;
      varying vec3 wall,world;
      varying vec2 grid;
      varying float seed,style;
      void main(){
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        world=p.xyz;
        wall=normalize(mat3(instanceMatrix)*normal);
        seed=instanceMatrix[3].x;
        style=facadeStyle;
        float span=length(abs(normal.x)>.5?instanceMatrix[2].xyz:instanceMatrix[0].xyz);
        grid=vec2(uv.x*max(3.,floor(span/(style<.5?.82:1.02))),uv.y*instanceMatrix[1].y);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`}
        fragmentShader={`
        ${skyMapping}
        uniform float night;
        uniform vec3 haze;
        varying vec3 wall,world;
        varying vec2 grid;
        varying float seed,style;
        float hash(vec2 p){return fract(sin(dot(p,vec2(11.71,27.37)))*3953.25);}
        void main(){
          vec3 view=normalize(world-cameraPosition);
          float incidence=clamp(abs(dot(view,wall)),0.,1.);
          vec3 sky=skyColor(reflect(view,wall));
          float lobby=${LOBBY};
          float storey=${STOREY};
          vec2 bay=vec2(grid.x,min(grid.y,lobby)/lobby+max(0.,grid.y-lobby)/storey);
          vec2 cell=floor(bay), pane=fract(bay);
          vec2 edge=min(pane,1.-pane);
          vec2 aa=max(fwidth(bay)*.55,vec2(.001));
          float floorNoise=hash(vec2(seed,cell.y));
          float suite=hash(vec2(floor(cell.x/2.),cell.y)+seed);
          float room=hash(cell+seed);
          bool shop=cell.y<.5;
          bool curtain=style<.5 || shop;
          vec2 frame=curtain ? vec2(.029,.085) :
            (style<1.5 ? vec2(.137,.182) : vec2(.057,.136));
          vec2 mask=smoothstep(frame-aa,frame+aa,edge);
          float sun=max(0.,dot(wall,normalize(vec3(-.7,.55,-.64))));
          vec3 stone=style<.5 ? vec3(.125,.165,.19) :
                     style<1.5 ? vec3(.81,.53,.30) :
                     style<2.5 ? vec3(.80,.83,.75) : vec3(.88,.83,.69);
          stone*=mix(.78,1.03,fract(seed*1.23))*(.48+sun*.72)*(1.-.87*night);
          stone*=.84+.16*smoothstep(.0,.06,1.-pane.y);
          // Reveal the shaded side and ceiling of a room as the camera passes.
          vec2 slope=vec2(dot(view,vec3(wall.z,0.,-wall.x)),view.y)/max(.19,incidence);
          vec2 rear=pane+slope*.27;
          vec2 back=smoothstep(-aa,aa,min(rear,1.-rear));
          float interior=back.x*back.y;
          float blind=smoothstep(.58+room*.55-aa.y,.58+room*.55+aa.y,pane.y);
          float strip=(1.-smoothstep(.014,.014+aa.y,abs(rear.y-.83)))*interior;
          vec3 hue=style<.5 ? vec3(.035,.193,.215) : (style<2.5 ? vec3(.049,.121,.119) : vec3(.103,.18,.167));
          vec3 tint=mix(hue,vec3(.013,.026,.044),night);
          vec3 daylight=tint*(.58+.53*room+.27*pane.y)+sky*((curtain ? .20 : .10)+.38*pow(1.-incidence,2.));
          daylight*=.73+.27*smoothstep(0.,12.,world.y);
          vec3 warm=mix(vec3(1.,.54,.24),vec3(.72,.89,1.),smoothstep(.44,.98,floorNoise));
          float light=shop ? .82 : smoothstep(.34,.72,suite)*(.36+.64*room);
          vec3 glass=daylight*(.78+.22*interior)+warm*light*(.08+night)*(.105+.35*interior+.68*strip);
          glass=mix(glass,vec3(.35,.37,.36)*(.6-.45*night)+warm*light*.16*night,blind*.84);
          vec2 seal=smoothstep(frame+.017-aa,frame+.017+aa,edge);
          glass*=.28+.72*seal.x*seal.y;
          float mullion=min(abs(pane.y-.715),abs(pane.x-.5));
          if(!curtain) mullion=abs(pane.y-.715);
          glass*=mix(.23,1.,smoothstep(.007,.022+aa.y,mullion));
          vec3 color=mix(stone,glass,mask.x*mask.y);
          // The ceiling of each projecting balcony shades the glass beneath it.
          float sunshade=style>1.5 ? .34 : .18;
          color*=1.-sunshade*smoothstep(.72,1.,pane.y)*(1.-night);
          color*=mix(.61,1.,smoothstep(.16,2.3,world.y));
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
  sky,
  ground,
}: {
  theme: WorldTheme;
  sky: SkyUniforms;
  ground: Texture;
}) {
  const map = useMemo(streetsTexture, []);
  useEffect(() => () => map.dispose(), [map]);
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
              "#include <map_fragment>\n diffuseColor.rgb*=.71+.43*texture2D(bumpMap,vBumpMapUv).r+.17*texture2D(bumpMap, vBumpMapUv*.18).r;",
            );
          }}
        />
      </mesh>
      <Skyline theme={theme} sky={sky} />
      <Fixtures parts={trim} lit={false} />
      <Fixtures parts={bulbs} lit={theme.id === "night"} />
      <SkyPark night={theme.id === "night"} />
      <GardenPlanting plots={quay} theme={theme} />
      {districts.map((district) => (
        <GardenPlanting key={district.id} plots={district} theme={theme} />
      ))}
    </>
  );
}
