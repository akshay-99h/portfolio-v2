import type { CSSProperties } from "react";
import { WORLD_MODULES } from "@/lib/data/world-opening";
import styles from "./world-hero.module.css";

const TECHNOLOGIES = [
  { name: "TypeScript", x: "31%", y: "15%", delay: "-1.6s" },
  { name: "React", x: "72%", y: "20%", delay: "-0.8s" },
  { name: "Next.js", x: "9%", y: "44%", delay: "-2.7s" },
  { name: "Node.js", x: "88%", y: "45%", delay: "-3.7s" },
  { name: "PostgreSQL", x: "26%", y: "76%", delay: "-0.3s" },
  { name: "AWS", x: "76%", y: "74%", delay: "-4.2s" },
] as const;

const FACES = ["front", "back", "left", "right", "top", "bottom"] as const;

export function WorldLaunch() {
  return (
    <div className={styles.launch}>
      <div className={styles.launchBackdrop} aria-hidden="true" />
      <div className={styles.launchShadow} aria-hidden="true" />
      <div className={styles.launchMotion} aria-hidden="true">
        <div className={styles.launchRing} />
        <div className={styles.launchCube}>
          {WORLD_MODULES.map(({ x, y, z, signal }) => (
            <div
              className={styles.launchModule}
              key={`${x}:${y}:${z}`}
              data-signal={signal}
              style={{ "--x": x, "--y": y, "--z": z } as CSSProperties}
            >
              {FACES.map((face) => (
                <span
                  className={styles.launchFace}
                  data-face={face}
                  key={face}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <ul className={styles.launchTech} aria-label="Technologies">
        {TECHNOLOGIES.map(({ name, x, y, delay }) => (
          <li
            key={name}
            style={
              {
                "--orb-x": x,
                "--orb-y": y,
                "--orb-delay": delay,
              } as CSSProperties
            }
          >
            <i aria-hidden="true" />
            <span>{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
