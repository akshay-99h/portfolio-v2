"use client";

import { type RefObject, useEffect, useState } from "react";
import type { WorldPose } from "@/components/gl/scenes/developer-world";
import { Kbd } from "@/components/ui/kbd";
import { SWEET_SPOT, startSprint } from "@/lib/data/world-motorsport";
import styles from "./drive-challenge.module.css";

const RECORD = "akxost-drag-best-v1";

export function DragHud({
  pose,
  shift,
  quit,
  replay,
  cue,
}: {
  pose: RefObject<WorldPose>;
  shift: () => void;
  quit: () => void;
  replay: () => void;
  cue: (key: "game" | "checkpoint") => void;
}) {
  const [race, setRace] = useState(startSprint);
  const [best, setBest] = useState<number | null>(null);
  useEffect(() => {
    let frame = 0;
    let last = -4;
    let previous = 0;
    function sync() {
      const current = pose.current.sprint;
      if (!current) return;
      if (current.clock !== last) {
        if (current.clock < last) previous = 0;
        if (current.clock < 0 && Math.ceil(-last) !== Math.ceil(-current.clock))
          cue("game");
        if (current.clock >= 0 && last < 0) cue("checkpoint");
        if (current.finish && !previous) {
          previous = current.finish;
          cue("checkpoint");
          try {
            const saved = Number(localStorage.getItem(RECORD));
            const fastest =
              saved > 0 ? Math.min(saved, current.finish) : current.finish;
            setBest(fastest);
            localStorage.setItem(RECORD, String(fastest));
          } catch {
            setBest((value) => Math.min(value ?? Infinity, previous));
          }
        }
        last = current.clock;
        setRace({ ...current });
      }
      frame = requestAnimationFrame(sync);
    }
    sync();
    return () => cancelAnimationFrame(frame);
  }, [pose, cue]);

  const countdown = race.clock < 0;
  const ready = race.revs >= SWEET_SPOT && race.revs < 1;
  return (
    <>
      <section className={styles.panel} aria-label="Drag race">
        <div className={styles.summary}>
          <strong aria-live="polite">
            {race.finish
              ? race.won
                ? "You won"
                : "Rival won"
              : countdown
                ? `Launch in ${Math.ceil(-race.clock)}`
                : `Gear ${race.gear} / 4`}
          </strong>
          <span>{Math.max(0, race.finish ?? race.clock).toFixed(2)}s</span>
          <button type="button" onClick={quit}>
            Free drive
          </button>
        </div>
        {race.finish ? (
          <p>Personal best {best?.toFixed(2)}s</p>
        ) : (
          <>
            <div
              className={styles.meter}
              style={{
                background:
                  "linear-gradient(to right,#526270 " +
                  SWEET_SPOT * 100 +
                  "%,#68e8c4 " +
                  SWEET_SPOT * 100 +
                  "% 98%,#ff774c 98%)",
              }}
            >
              <i style={{ left: `${race.revs * 100}%` }} />
            </div>
            <p>
              {countdown
                ? "Auto launch. Shift in the green zone."
                : race.gear === 4
                  ? "Full throttle"
                  : ready
                    ? "Shift now"
                    : race.revs === 1
                      ? "Shift up"
                      : race.feedback || "Wait for green"}
            </p>
          </>
        )}
      </section>
      <button
        type="button"
        className={styles.action}
        data-ready={ready || !!race.finish}
        disabled={!race.finish && (countdown || race.gear === 4)}
        onClick={race.finish ? replay : shift}
      >
        {race.finish ? "Race again" : "Shift"}{" "}
        {!race.finish && <Kbd>Space</Kbd>}
      </button>
    </>
  );
}
