"use client";

import gsap from "gsap";
import { type RefObject, useEffect, useRef } from "react";
import styles from "./studio.module.css";

/** One first customer, somewhere on the dark side of the planet. */
type Light = {
  /** Across the screen, from -1 to 1. */
  u: number;
  /** How far below the horizon, from 0 to 1. */
  depth: number;
  size: number;
  warm: boolean;
  /** When it came on, in seconds. */
  since: number;
};
type Spark = {
  from: [number, number];
  town: number;
  start: number;
  length: number;
  lift: number;
};

const TOWNS = 34;
const SPARK = "#ffb08a";

/** The same towns on every visit, so nothing jumps when the page reloads. */
function settle() {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: TOWNS }, (_, index) => {
    const u = ((index * 0.618034) % 1) * 1.9 - 0.95;
    const depth = 0.05 + 0.95 * random() ** 1.5;
    const spread = 0.03 + depth * 0.06;
    return Array.from(
      { length: 14 + Math.floor(random() * 16) },
      (__, n): Light => {
        const angle = random() * Math.PI * 2;
        const away = n === 0 ? 0 : spread * random() ** 0.7;
        return {
          u: u + Math.cos(angle) * away,
          depth: Math.max(0.03, depth + Math.sin(angle) * away * 0.9),
          size: n === 0 ? 1.7 : 0.6 + random() * 0.75,
          warm: random() < 0.78,
          since: Number.POSITIVE_INFINITY,
        };
      },
    );
  });
}

/**
 * Ideas leave the dot of the "i" in "idea" and land on the planet, where the
 * first customer's light comes on and the neighbours follow.
 */
export function FirstLights({
  dawn,
  idea,
}: {
  dawn: RefObject<number>;
  idea: RefObject<HTMLElement | null>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const surface = canvas.current;
    const pen = surface?.getContext("2d");
    const hero = idea.current?.closest("section");
    if (!surface || !pen || !hero) return;

    const towns = settle();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sparks: Spark[] = [];
    const landed: { town: number; at: number }[] = [];
    let width = 0;
    let height = 0;
    let now = 0;
    let next = 1.5;
    let clear = true;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      width = surface.clientWidth;
      height = surface.clientHeight;
      surface.width = Math.round(width * ratio);
      surface.height = Math.round(height * ratio);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (still) draw();
    };

    /** The same curve as the planet in sky.tsx. */
    const place = (u: number, depth: number): [number, number] => {
      const x = (u * width) / 2;
      const radius = 2.1 + (0.5 * width) / height;
      const top = 0.2 + 0.07 * dawn.current;
      const edge = top - radius + Math.sqrt(radius ** 2 - (x / height) ** 2);
      return [width / 2 + x, height * (1 - edge + 0.006 + depth * 0.17)];
    };

    const dot = (): [number, number] => {
      const letter = idea.current?.getBoundingClientRect();
      const box = surface.getBoundingClientRect();
      if (!letter) return [width / 2, height / 3];
      return [
        letter.left + letter.width / 2 - box.left,
        letter.top + letter.height * 0.21 - box.top,
      ];
    };

    const lit = (town: number) => towns[town][0].since < now;
    const launch = (at?: number) => {
      if (sparks.length > 8) return;
      const waiting = towns
        .map((_, town) => town)
        .filter(
          (town) => !lit(town) && !sparks.some((spark) => spark.town === town),
        );
      const pool = waiting.length > 0 ? waiting : towns.map((_, town) => town);
      const town =
        at === undefined
          ? pool[Math.floor(Math.random() * pool.length)]
          : pool.reduce((best, each) =>
              Math.abs(towns[each][0].u - at) < Math.abs(towns[best][0].u - at)
                ? each
                : best,
            );
      sparks.push({
        from: dot(),
        town,
        start: now,
        length: 1.35 + Math.random() * 0.5,
        lift: 0.05 + Math.random() * 0.07,
      });
    };

    const glow = (x: number, y: number, size: number, color: string) => {
      const light = pen.createRadialGradient(x, y, 0, x, y, size);
      light.addColorStop(0, color);
      light.addColorStop(1, "rgba(255, 135, 87, 0)");
      pen.fillStyle = light;
      pen.fillRect(x - size, y - size, size * 2, size * 2);
    };

    const flight = ({ from, town, lift }: Spark, t: number) => {
      const { u, depth } = towns[town][0];
      const [x, y] = place(u, depth);
      const bendX = from[0] + (x - from[0]) * 0.55;
      const bendY = from[1] - height * lift;
      const a = (1 - t) ** 2;
      const b = 2 * (1 - t) * t;
      return [
        a * from[0] + b * bendX + t * t * x,
        a * from[1] + b * bendY + t * t * y,
      ] as const;
    };

    function draw() {
      if (!pen) return;
      pen.clearRect(0, 0, width, height);
      const strength = Math.max(0, 1 - dawn.current / 0.16);
      clear = strength === 0;
      if (clear) return;
      pen.globalCompositeOperation = "lighter";

      for (const town of towns) {
        const [first] = town;
        const age = still ? 9 : now - first.since;
        if (age <= 0) continue;
        const [x, y] = place(first.u, first.depth);
        pen.globalAlpha = strength * Math.min(1, age) * 0.42;
        // Flattened, so the light lies on the ground.
        pen.save();
        pen.translate(x, y);
        pen.scale(1, 0.36);
        glow(0, 0, 34 + first.depth * 74, "rgba(255, 135, 87, 0.6)");
        pen.restore();
        for (const light of town) {
          const on = still ? 9 : now - light.since;
          if (on <= 0) continue;
          const [lx, ly] = place(light.u, light.depth);
          const flash = 1 + 1.6 * Math.exp(-on * 4);
          const twinkle = still
            ? 1
            : 0.86 + 0.14 * Math.sin(now * 1.7 + light.u * 90);
          pen.globalAlpha = strength * Math.min(1, on * 5) * twinkle;
          pen.fillStyle = light.warm ? "#ffd3b4" : "#c3cdff";
          pen.beginPath();
          pen.arc(
            lx,
            ly,
            light.size * (0.75 + light.depth * 0.75) * flash,
            0,
            Math.PI * 2,
          );
          pen.fill();
        }
      }

      for (const { town, at } of landed) {
        const age = now - at;
        const { u, depth } = towns[town][0];
        const [x, y] = place(u, depth);
        pen.globalAlpha = strength * (1 - age / 1.3) * 0.8;
        pen.strokeStyle = SPARK;
        pen.lineWidth = 1.3;
        pen.beginPath();
        const reach = (14 + depth * 60) * (1 - (1 - age / 1.3) ** 3);
        pen.ellipse(x, y, reach, reach * 0.26, 0, 0, Math.PI * 2);
        pen.stroke();
      }

      for (const spark of sparks) {
        const t = Math.min(1, (now - spark.start) / spark.length) ** 1.6;
        pen.lineCap = "round";
        for (let step = 0; step < 16; step++) {
          const head = Math.max(0, t - step * 0.011);
          const tail = Math.max(0, t - (step + 1) * 0.011);
          if (head === tail) break;
          const [ax, ay] = flight(spark, head);
          const [bx, by] = flight(spark, tail);
          pen.globalAlpha = strength * (1 - step / 16) ** 2;
          pen.strokeStyle = SPARK;
          pen.lineWidth = 3 * (1 - step / 18);
          pen.beginPath();
          pen.moveTo(ax, ay);
          pen.lineTo(bx, by);
          pen.stroke();
        }
        const [x, y] = flight(spark, t);
        pen.globalAlpha = strength;
        glow(x, y, 20, "rgba(255, 176, 138, 0.9)");
        pen.fillStyle = "#fff";
        pen.beginPath();
        pen.arc(x, y, 2.4, 0, Math.PI * 2);
        pen.fill();
      }
      pen.globalAlpha = 1;
      pen.globalCompositeOperation = "source-over";
    }

    const tick = (_: number, delta: number) => {
      if (dawn.current > 0.16) {
        if (!clear) draw();
        return;
      }
      now += Math.min(delta, 60) / 1000;
      if (now > next) {
        launch();
        const waiting = towns.some((_town, index) => !lit(index));
        next = now + (waiting ? 0.55 + Math.random() * 0.6 : 3.5);
      }
      for (let index = sparks.length - 1; index >= 0; index--) {
        const { start, length, town } = sparks[index];
        if (now - start < length) continue;
        sparks.splice(index, 1);
        landed.push({ town, at: now });
        // One customer tells the next.
        if (!lit(town))
          towns[town].forEach((light, n) => {
            light.since = now + (n === 0 ? 0 : 0.2 + n * 0.09);
          });
      }
      while (landed.length > 0 && now - landed[0].at > 1.3) landed.shift();
      draw();
    };

    const press = (event: PointerEvent) => {
      if ((event.target as Element).closest("a, button")) return;
      launch((event.clientX / window.innerWidth) * 2 - 1);
    };
    const invite = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      for (const at of [-0.45, 0, 0.45])
        launch(at + (Math.random() - 0.5) * 0.4);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    resize();
    const start = hero.querySelector("a");
    if (!still) {
      gsap.ticker.add(tick);
      hero.addEventListener("pointerdown", press);
      start?.addEventListener("pointerenter", invite);
    }
    return () => {
      observer.disconnect();
      gsap.ticker.remove(tick);
      hero.removeEventListener("pointerdown", press);
      start?.removeEventListener("pointerenter", invite);
    };
  }, [dawn, idea]);

  return (
    <div className={styles.skyTrack} aria-hidden="true">
      <div className={styles.lights}>
        <canvas ref={canvas} />
      </div>
    </div>
  );
}
