"use client";

import { useFrame } from "@react-three/fiber";
import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import {
  BufferGeometry,
  CylinderGeometry,
  EdgesGeometry,
  Float32BufferAttribute,
  GreaterDepth,
  type Group,
  KeepStencilOp,
  type LineSegments,
  Mesh,
  NotEqualStencilFunc,
  ReplaceStencilOp,
} from "three";
import { DEFAULT_VEHICLE, type VehicleSpec } from "@/lib/data/garage";

import { coupePanels, SportCoupe, WHEELS } from "./sport-coupe";

function RoverOutline({
  enabled,
  bodyType,
}: {
  enabled: RefObject<boolean>;
  bodyType: VehicleSpec["body"];
}) {
  const outline = useRef<LineSegments>(null);
  const sketch = useMemo(() => {
    const lines: number[] = [];
    function append(body: BufferGeometry) {
      const outline = new EdgesGeometry(body, 24);
      lines.push(...outline.getAttribute("position").array);
      body.dispose();
      outline.dispose();
    }
    for (const panel of Object.values(coupePanels(bodyType))) append(panel);
    for (const { x, z } of WHEELS) {
      append(
        new CylinderGeometry(0.215, 0.215, 0.185, 12)
          .rotateZ(Math.PI / 2)
          .translate(x, -0.195, z),
      );
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(lines, 3));
    return geometry;
  }, [bodyType]);
  useEffect(() => () => sketch.dispose(), [sketch]);
  useFrame(() => {
    if (outline.current) outline.current.visible = enabled.current;
  });

  // Draw just the edges that are behind world geometry and outside visible rover pixels.
  return (
    <lineSegments ref={outline} renderOrder={100}>
      <primitive object={sketch} attach="geometry" />
      <lineBasicMaterial
        color="#9dfff0"
        opacity={0.9}
        transparent
        fog={false}
        toneMapped={false}
        depthFunc={GreaterDepth}
        depthWrite={false}
        stencilWrite
        stencilRef={1}
        stencilFunc={NotEqualStencilFunc}
        stencilFail={KeepStencilOp}
        stencilZFail={KeepStencilOp}
        stencilZPass={KeepStencilOp}
      />
    </lineSegments>
  );
}

export function CubeRover({
  wheels,
  night,
  outline,
  vehicleSpec = DEFAULT_VEHICLE,
  door,
}: {
  outline: RefObject<boolean>;
  vehicleSpec?: VehicleSpec;
  door?: RefObject<number>;
  wheels: RefObject<Group | null>;
  night: boolean;
}) {
  const body = useRef<Group>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Newly mounted body panels need the stencil mask.
  useLayoutEffect(() => {
    body.current?.traverse((part) => {
      if (!(part instanceof Mesh) || Array.isArray(part.material)) return;
      part.renderOrder = 20;
      part.material.stencilWrite = true;
      part.material.stencilRef = 1;
      part.material.stencilZPass = ReplaceStencilOp;
    });
  }, [vehicleSpec.body]);

  return (
    <group>
      <group ref={body}>
        <SportCoupe
          wheels={wheels}
          night={night}
          body={vehicleSpec.body}
          paintColor={vehicleSpec.paint}
          door={door}
        />
      </group>
      <RoverOutline enabled={outline} bodyType={vehicleSpec.body} />
    </group>
  );
}
