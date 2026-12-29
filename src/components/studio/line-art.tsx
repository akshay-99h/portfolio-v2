"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { fit, gather, type Line, morph, paint, shape } from "./line";
import type { ShapeName } from "./line-shapes";
import styles from "./studio.module.css";

/** A line drawing that joins up as `joined` goes from 0 to 1. */
export function LineArt({
  name,
  then,
  joined = 1,
  finished = false,
}: {
  name: ShapeName;
  then?: ShapeName;
  joined?: number;
  finished?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ joined: 0, finished: 0 });
  const redraw = useRef<() => void>(undefined);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    let context: CanvasRenderingContext2D | null = null;
    let first: Line;
    let last: Line;
    let size = 0;
    const draw = () => {
      if (!context) return;
      const now = state.current;
      paint(
        context,
        now.finished > 0
          ? morph(first, last, now.finished, size * 0.5)
          : gather(first, now.joined, size * 0.42),
        { width: Math.max(2.2, size * 0.008) },
      );
    };
    const measure = () => {
      const sized = fit(surface);
      context = sized.context;
      size = Math.min(sized.width, sized.height / 1.6) * 0.92;
      const box = {
        x: (sized.width - size) / 2,
        y: (sized.height - size) / 2,
        size,
      };
      first = shape(name, box);
      last = shape(then ?? name, box);
      draw();
    };
    redraw.current = draw;
    const observer = new ResizeObserver(measure);
    observer.observe(surface);
    measure();
    return () => observer.disconnect();
  }, [name, then]);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tween = gsap.to(state.current, {
      joined,
      finished: finished ? 1 : 0,
      duration: still ? 0 : 1.5,
      ease: "power2.inOut",
      onUpdate: () => redraw.current?.(),
      onComplete: () => redraw.current?.(),
    });
    return () => {
      tween.kill();
    };
  }, [joined, finished]);

  return (
    <div className={styles.lineArt} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
