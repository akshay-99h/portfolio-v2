import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RedFormat,
  RepeatWrapping,
  type Texture,
  Vector2,
} from "three";

// A seamless noise tile amortizes cloud detail across the sky, the water
// and every glass facade. No per-pixel noise loops or additional downloads.
function cloudTexture() {
  const size = 256;
  const density = new Float32Array(size * size);
  let seed = 227;
  for (let grid = 4; grid <= 128; grid *= 2) {
    const field = Float32Array.from({ length: grid * grid }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296 - 0.5;
    });
    const amplitude = (4 / grid) ** 0.74;
    const fade = (t: number) => t * t * (3 - 2 * t);
    for (let y = 0; y < size; y++) {
      const v = (y * grid) / size,
        row = Math.floor(v),
        next = (row + 1) % grid;
      const fy = fade(v - row);
      for (let x = 0; x < size; x++) {
        const u = (x * grid) / size,
          left = Math.floor(u),
          right = (left + 1) % grid;
        const fx = fade(u - left);
        const a =
          field[row * grid + left] * (1 - fx) + field[row * grid + right] * fx;
        const b =
          field[next * grid + left] * (1 - fx) +
          field[next * grid + right] * fx;
        density[y * size + x] += amplitude * (a * (1 - fy) + b * fy);
      }
    }
  }
  const bytes = Uint8Array.from(density, (v) =>
    Math.min(255, Math.max(0, 128 + v * 156)),
  );
  const texture = new DataTexture(bytes, size, size, RedFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.generateMipmaps = true;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function useSkyUniforms(panorama: Texture, night: boolean) {
  const clouds = useMemo(cloudTexture, []);
  useEffect(() => () => clouds.dispose(), [clouds]);
  const sky = useMemo(
    () => ({
      panorama: { value: panorama },
      skylineScale: { value: night ? 2.6 : 1.65 },
      clouds: { value: clouds },
      // R3F shallow-copies uniforms, so the time-bearing vector must remain shared.
      skyClock: { value: new Vector2(0, night ? 1 : 0) },
    }),
    [panorama, night, clouds],
  );
  useFrame(({ clock }) => {
    sky.skyClock.value.x = clock.elapsedTime;
  });
  return sky;
}
export type SkyUniforms = ReturnType<typeof useSkyUniforms>;

// Keep the skyline in the distance, including its mirrored view in the lake.
export const skyMapping = `
  uniform sampler2D panorama;
  uniform float skylineScale;
  uniform sampler2D clouds;
  uniform vec2 skyClock;
  vec3 skyColor(vec3 direction) {
    vec3 ray = normalize(vec3(direction.x, direction.y * skylineScale, direction.z));
    float u = atan(ray.z,ray.x) / 3.141593 + .75;
    float v = asin(clamp(ray.y,-1.,1.)) / 3.141593 + .5;
    // Due west, atan wraps by two repeats. Ignore that jump when selecting
    // the mip level so the sky and its reflection keep the same sharpness.
    vec2 uv = vec2(u, v);
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x + .5);
    dy.x -= floor(dy.x + .5);
    vec3 color=textureGrad(panorama, uv, dx, dy).rgb;
    vec3 d=normalize(direction);
    float skyTime=skyClock.x;
    vec2 wind=skyTime*vec2(.0021,-.00073);
    vec2 p=(cameraPosition.xz+d.xz*(180.-cameraPosition.y)/max(.08,d.y))/1410.;
    float mass=texture2D(clouds,p+wind).r;
    float detail=texture2D(clouds,p*3.8+wind*3.2).r;
    float cover=smoothstep(.565,.765,mass*.77+detail*.23)*smoothstep(.04,.23,d.y);
    vec3 vapor=mix(vec3(.68,.79,.85),vec3(1.15,1.04,.91),detail);
    if(skyClock.y>.5) {
      // The moon and stars are fixed to directions, independent of head turns.
      float dist=length(d-normalize(vec3(-.36,.235,-1.)));
      float disc=1.-smoothstep(.027,.029,dist);
      vec2 coord=uv*vec2(460.,320.);
      float seed=fract(sin(dot(floor(coord),vec2(127.1,311.7)))*43758.3);
      float star=step(.966,seed)*(1.-smoothstep(.015,.17,length(fract(coord)-.5)));
      color+=vec3(.78,.92,1.)*(disc+.18*exp(-dist*17.)+
        star*(.62+.18*sin(seed*374.+skyTime*1.3))*smoothstep(.1,.28,d.y));
      vapor*=vec3(.038,.070,.088)+.14*exp(-dist*9.);
    }
    return mix(color,vapor,cover*.72);
  }
`;
