"use client";

import { useEffect, useRef } from "react";
import type { PortfolioMode } from "./content";
import styles from "./portfolio.module.css";

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const palette = {
  studio: ["104, 224, 207", "125, 153, 248", "235, 247, 246"],
  security: ["180, 239, 133", "122, 166, 224", "238, 248, 231"],
};

function drawOrbit(
  canvas: HTMLCanvasElement,
  grain: HTMLCanvasElement,
  mode: PortfolioMode,
) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext("2d");
  if (!context) return;
  context.scale(ratio, ratio);

  const random = seededRandom(4813);
  const [warm, cool, white] = palette[mode];
  for (let index = 0; index < 165; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const size = random() > 0.975 ? 1.5 : 0.6;
    context.fillStyle = `rgba(${white}, ${0.1 + random() * 0.39})`;
    context.fillRect(x, y, size, size);
  }

  const center = width / 2;
  const crown = height * 0.59;
  const radius = Math.max(255, width * 0.53);
  for (let index = 0; index < 5600; index += 1) {
    const offset = (random() * 2 - 1) * 1.22;
    const spread = random() - random();
    const x = center + Math.sin(offset) * radius + spread * 20;
    const y =
      crown +
      (1 - Math.cos(offset)) * radius * 0.67 +
      spread * (10 + Math.abs(offset) * 49);
    const color = random() < 0.2 ? white : offset < 0 ? cool : warm;
    const nearCenter = 1 - Math.abs(offset) / 1.22;
    context.fillStyle = `rgba(${color}, ${(0.06 + random() * 0.42) * (0.35 + nearCenter * 0.65)})`;
    const size = 0.45 + random() * 1.35;
    context.fillRect(x, y, size, size);
  }

  const pattern = context.createPattern(grain, "repeat");
  if (pattern) {
    context.fillStyle = pattern;
    context.fillRect(0, 0, width, height);
  }
}

export function OrbitBackdrop({ mode }: { mode: PortfolioMode }) {
  const backdrop = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = backdrop.current;
    if (!canvas) return;
    const grain = document.createElement("canvas");
    grain.width = grain.height = 192;
    const noise = grain.getContext("2d");
    if (noise) {
      const pixels = noise.createImageData(grain.width, grain.height);
      const random = seededRandom(391);
      for (let index = 0; index < pixels.data.length; index += 4) {
        const brightness = random() > 0.48 ? 192 : 0;
        pixels.data[index] = brightness;
        pixels.data[index + 1] = brightness;
        pixels.data[index + 2] = brightness;
        pixels.data[index + 3] = Math.floor(random() * 18);
      }
      noise.putImageData(pixels, 0, 0);
    }
    const redraw = () => drawOrbit(canvas, grain, mode);
    redraw();
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [mode]);

  return (
    <div className={styles.orbit} aria-hidden="true" inert>
      <canvas ref={backdrop} />
    </div>
  );
}
