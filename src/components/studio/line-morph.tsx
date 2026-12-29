"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { type Box, fit, type Line, morph, paint, shape } from "./line";
import type { ShapeName } from "./line-shapes";
import styles from "./studio.module.css";

/** One line that breaks and rejoins as each new shape it is given. */
export function LineMorph({ name }: { name: ShapeName }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wanted = useRef(name);
  const change = useRef<(next: ShapeName) => void>(undefined);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let context: CanvasRenderingContext2D | null = null;
    let box: Box = { x: 0, y: 0, size: 0 };
    let shown: Line;
    let tween: gsap.core.Tween | undefined;

    const draw = (line: Line) => {
      shown = line;
      if (context)
        paint(context, line, { width: Math.max(2.2, box.size * 0.008) });
    };
    const measure = () => {
      const sized = fit(surface);
      context = sized.context;
      const size = Math.min(sized.width, sized.height / 1.6) * 0.86;
      box = {
        x: (sized.width - size) / 2,
        y: (sized.height - size) / 2 + size * 0.04,
        size,
      };
      tween?.kill();
      draw(shape(wanted.current, box));
    };
    change.current = (next) => {
      if (next === wanted.current) return;
      wanted.current = next;
      tween?.kill();
      const from = shown;
      const to = shape(next, box);
      if (still.matches) return draw(to);
      const progress = { t: 0 };
      tween = gsap.to(progress, {
        t: 1,
        duration: 1.1,
        ease: "power1.inOut",
        onUpdate: () => draw(morph(from, to, progress.t, box.size * 0.5)),
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(surface);
    measure();
    return () => {
      tween?.kill();
      observer.disconnect();
    };
  }, []);

  useEffect(() => change.current?.(name), [name]);

  return (
    <div className={styles.lineArt} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
