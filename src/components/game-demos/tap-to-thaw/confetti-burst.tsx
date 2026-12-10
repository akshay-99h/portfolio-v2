"use client";

import { useEffect, useRef, useState } from "react";

type ConfettiBurstProps = {
  trigger: number;
  className?: string;
  durationMs?: number;
  particleCount?: number;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  rotation: number;
  rotationSpeed: number;
  color: string;
};

const DEFAULT_COLORS = ["#ffffff", "#e4e4e7", "#a1a1aa", "#f5f5f5"];

export function ConfettiBurst({
  trigger,
  className,
  durationMs = 2600,
  particleCount = 120,
}: ConfettiBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (trigger <= 0) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    let rafId = 0;
    let stopRequested = false;
    setActive(true);

    const particles: Particle[] = [];
    const start = performance.now();

    const setCanvasSize = () => {
      const parent = canvas.parentElement;
      const width = Math.max(1, parent?.clientWidth ?? window.innerWidth);
      const height = Math.max(1, parent?.clientHeight ?? window.innerHeight);
      const ratio = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    setCanvasSize();

    const emitFrom = (originX: number, originY: number, direction: 1 | -1) => {
      for (let index = 0; index < particleCount / 2; index += 1) {
        const spread = Math.random() * 0.9 + 0.35;
        const speed = 4 + Math.random() * 3.6;
        particles.push({
          x: originX + (Math.random() - 0.5) * 24,
          y: originY + (Math.random() - 0.5) * 20,
          vx: direction * speed * spread,
          vy: -(5 + Math.random() * 6.8),
          size: 4 + Math.random() * 4.8,
          life: 0.82 + Math.random() * 0.4,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.34,
          color:
            DEFAULT_COLORS[Math.floor(Math.random() * DEFAULT_COLORS.length)] ??
            "#ffffff",
        });
      }
    };

    emitFrom(70, canvas.clientHeight - 40, 1);
    emitFrom(canvas.clientWidth - 70, canvas.clientHeight - 40, -1);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && canvas.parentElement) {
      resizeObserver = new ResizeObserver(() => {
        setCanvasSize();
      });
      resizeObserver.observe(canvas.parentElement);
    } else {
      window.addEventListener("resize", setCanvasSize);
    }

    const drawFrame = (now: number) => {
      const elapsed = now - start;
      context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index] as Particle;
        particle.vy += 0.16;
        particle.vx *= 0.992;
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.rotation += particle.rotationSpeed;
        particle.life -= 0.008;

        if (particle.life <= 0 || particle.y > canvas.clientHeight + 20) {
          particles.splice(index, 1);
          continue;
        }

        context.save();
        context.translate(particle.x, particle.y);
        context.rotate(particle.rotation);
        context.fillStyle = particle.color;
        context.globalAlpha = Math.max(0, particle.life);
        context.fillRect(
          -particle.size / 2,
          -particle.size / 2,
          particle.size,
          particle.size * 0.64,
        );
        context.restore();
      }

      if (stopRequested || elapsed > durationMs) {
        context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
        setActive(false);
        return;
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      stopRequested = true;
      window.cancelAnimationFrame(rafId);
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener("resize", setCanvasSize);
      }
      setActive(false);
    };
  }, [durationMs, particleCount, trigger]);

  return (
    <div
      className={className}
      style={{ opacity: active ? 1 : 0, transition: "opacity 160ms ease" }}
      aria-hidden
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
