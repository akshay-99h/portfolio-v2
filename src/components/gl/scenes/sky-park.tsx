import { Shape } from "three";
import { SKY_PARK } from "@/lib/data/world-city";

// Continuous rounded bow and stern. The bronze belly tapers back to the
// concrete columns while the upper lip cantilevers over the water.
const halfWidth = SKY_PARK.width / 2;
const halfDepth = SKY_PARK.depth / 2;
const deck = new Shape();
deck.moveTo(-halfWidth, -0.16);
deck.bezierCurveTo(-halfWidth, -halfDepth, -8, -halfDepth, -6, -halfDepth);
deck.lineTo(6, -halfDepth);
deck.bezierCurveTo(9, -halfDepth, halfWidth, -1.2, halfWidth, 0.05);
deck.bezierCurveTo(10.5, 1.4, 9, halfDepth, 6, halfDepth);
deck.lineTo(-7, halfDepth);
deck.bezierCurveTo(-9, halfDepth, -halfWidth, 1.13, -halfWidth, -0.16);

const layers = [
  { bottom: -0.13, span: 0.92, depth: 0.72, height: 0.26, color: "#75513d" },
  { bottom: 0.13, span: 0.96, depth: 0.86, height: 0.13, color: "#b17c48" },
  { bottom: 0.26, span: 0.985, depth: 0.94, height: 0.045, color: "#ffd18d" },
  { bottom: 0.305, span: 1, depth: 1, height: 0.17, color: "#f0e9db" },
  { bottom: 0.475, span: 0.985, depth: 0.94, height: 0.05, color: "#ae8767" },
];

export function SkyPark({ night }: { night: boolean }) {
  const { x, z, height, yaw } = SKY_PARK;
  return (
    <group position={[x, height + 0.16, z]} rotation={[0, yaw, 0]}>
      {layers.map((layer) => (
        <mesh
          key={layer.bottom}
          position={[0, layer.bottom, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[layer.span, layer.depth, layer.height]}
          castShadow
          receiveShadow
        >
          <extrudeGeometry
            args={[deck, { depth: 1, bevelEnabled: false, curveSegments: 8 }]}
          />
          <meshStandardMaterial
            color={layer.color}
            metalness={0.28}
            roughness={0.42}
            emissive={layer.color}
            emissiveIntensity={night && layer.bottom === 0.26 ? 1.6 : 0}
          />
        </mesh>
      ))}
    </group>
  );
}
