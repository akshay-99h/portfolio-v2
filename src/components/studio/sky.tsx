"use client";

import gsap from "gsap";
import { type RefObject, useEffect, useRef } from "react";
import styles from "./studio.module.css";

const VERTEX = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

/** The edge of a planet at night. `u_dawn` brings the sun over it. */
const FRAGMENT = `
precision highp float;
uniform vec2 u_size;
uniform float u_dawn;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  vec2 uv=gl_FragCoord.xy/u_size;
  float aspect=u_size.x/u_size.y;
  vec2 p=vec2((uv.x-.5)*aspect,uv.y);
  float d=u_dawn;
  float radius=2.1+.5*aspect;
  float top=mix(.2,.27,d);
  float alt=length(p-vec2(0.,top-radius))-radius;
  float side=exp(-p.x*p.x*mix(3.2,.9,d));

  vec3 night=vec3(.031,.051,.141);
  vec3 cobalt=vec3(.17,.25,.86);
  vec3 ember=vec3(1.,.50,.31);
  vec3 peach=vec3(1.,.80,.66);
  vec3 day=vec3(.953,.965,1.);

  vec3 sky=mix(night,vec3(.10,.15,.46),d*.85);
  float a=max(alt,0.);
  sky=mix(sky,cobalt,exp(-a*mix(5.2,2.1,d))*side*mix(.72,.95,d));
  sky=mix(sky,ember,exp(-a*mix(17.,8.,d))*side*mix(.72,.94,d));
  sky=mix(sky,peach,exp(-a*mix(70.,20.,d))*side*mix(.9,1.,d));

  float ray=max(0.,1.-abs(p.x)*mix(3.4,1.7,d)/(.12+a*1.5));
  sky+=cobalt*ray*.16*(1.-a)*(1.-d*.6);

  vec3 ground=mix(night*.72,day,smoothstep(.87,.985,d));
  // Only below the horizon. Above it this grows huge, and some phones
  // then lose the sky colour when the two are blended.
  ground+=ember*exp(min(alt,0.)*42.)*side*.3*(1.-smoothstep(.87,.985,d));
  vec3 color=mix(ground,sky,smoothstep(-.0025,.0025,alt));

  float grain=hash(gl_FragCoord.xy)-.5;
  float light=dot(color,vec3(.3,.5,.2));
  color+=grain*mix(.05,.15,smoothstep(.04,.4,light))*(1.-smoothstep(.75,.95,light));
  gl_FragColor=vec4(clamp(color,0.,1.),1.);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/** Draws only when the scroll position or size changes. */
export function Sky({ dawn }: { dawn: RefObject<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const surface = canvas.current;
    // The gradient behind the canvas stays in place without WebGL.
    const gl = surface?.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!surface || !gl) return;

    let size: WebGLUniformLocation | null = null;
    let light: WebGLUniformLocation | null = null;
    let drawn = -1;

    const setup = () => {
      const program = gl.createProgram();
      const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
      const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
      if (!program || !vertex || !fragment) return false;
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      // biome-ignore lint/correctness/useHookAtTopLevel: This is a WebGL call, not a React hook.
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW,
      );
      const position = gl.getAttribLocation(program, "p");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      size = gl.getUniformLocation(program, "u_size");
      light = gl.getUniformLocation(program, "u_dawn");
      return true;
    };

    const draw = () => {
      if (Math.abs(dawn.current - drawn) < 0.0008) return;
      drawn = dawn.current;
      gl.uniform2f(size, surface.width, surface.height);
      gl.uniform1f(light, drawn);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      surface.dataset.ready = "true";
    };
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 1.25);
      surface.width = Math.max(1, Math.round(surface.clientWidth * ratio));
      surface.height = Math.max(1, Math.round(surface.clientHeight * ratio));
      gl.viewport(0, 0, surface.width, surface.height);
      drawn = -1;
    };
    const lost = (event: Event) => {
      event.preventDefault();
      gsap.ticker.remove(draw);
      delete surface.dataset.ready;
    };
    const start = () => {
      if (!setup()) return;
      resize();
      gsap.ticker.add(draw);
    };

    start();
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    surface.addEventListener("webglcontextlost", lost);
    surface.addEventListener("webglcontextrestored", start);
    return () => {
      observer.disconnect();
      gsap.ticker.remove(draw);
      surface.removeEventListener("webglcontextlost", lost);
      surface.removeEventListener("webglcontextrestored", start);
    };
  }, [dawn]);

  return (
    <div className={styles.skyTrack} aria-hidden="true">
      <div className={styles.sky}>
        <canvas ref={canvas} />
      </div>
    </div>
  );
}
