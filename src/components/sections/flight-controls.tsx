import {
  ArrowDown,
  ArrowUp,
  Helicopter,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
} from "lucide-react";
import type { PointerEvent } from "react";
import type { WorldTelemetry } from "@/components/gl/scenes/developer-world";
import { Kbd } from "@/components/ui/kbd";
import { nearbyAircraft } from "@/lib/data/world-boarding";
import type { Aircraft, FlightPhase } from "@/lib/data/world-flight";
import styles from "./flight-controls.module.css";

const aircraft = {
  jet: { name: "Airplane", Icon: Plane },
  helicopter: { name: "Helicopter", Icon: Helicopter },
};
const phases: Record<FlightPhase, string> = {
  parked: "Parked",
  takeoff: "Taking off",
  flying: "In flight",
  returning: "Returning to airport",
  landing: "Landing",
};

export function ApronControls({
  position,
  onApproach,
}: {
  position: WorldTelemetry;
  onApproach: (kind: Aircraft) => void;
}) {
  const next = nearbyAircraft(position);
  return (
    <div className={styles.apron}>
      {(["helicopter", "jet"] as const).map((kind) => {
        const { Icon, name } = aircraft[kind];
        const ready = kind === next;
        const walking = position.walkingTo === kind;
        const action = ready ? "Board" : walking ? "Walking to" : "Walk to";
        return (
          <button
            key={kind}
            type="button"
            data-primary={ready}
            aria-keyshortcuts={ready ? "G" : undefined}
            onClick={() => onApproach(kind)}
          >
            <Icon aria-hidden="true" size={18} />
            <span>
              {action} {name.toLowerCase()}
            </span>{" "}
            {ready && <Kbd>G</Kbd>}
          </button>
        );
      })}
    </div>
  );
}

export function FlightControls({
  kind,
  position,
  launch,
  leave,
  land,
  hold,
  release,
  tap,
}: {
  kind: Aircraft;
  position: WorldTelemetry;
  launch: () => void;
  leave: () => void;
  land: () => void;
  hold: (
    event: PointerEvent<HTMLButtonElement>,
    action: "brake" | "boost",
  ) => void;
  release: (event: PointerEvent<HTMLButtonElement>) => void;
  tap: (action: "brake" | "boost") => void;
}) {
  const { Icon, name } = aircraft[kind];
  const phase = position.phase ?? "parked";
  return (
    <>
      <div className={styles.gauges} data-flight={phase}>
        <div aria-live="polite">
          <Icon aria-hidden="true" size={17} />
          <strong>{name}</strong>
          <span>{phases[phase]}</span>
        </div>
        <div className={styles.readout}>
          <span>
            Alt <b>{Math.round(position.altitude ?? 0)}</b> m
          </span>
          <span>
            Speed <b>{Math.round(Math.abs(position.speed) * 3.6)}</b> km/h
          </span>
        </div>
        <div className={styles.help}>
          <Kbd>W</Kbd>
          <Kbd>S</Kbd> {kind === "jet" ? "Throttle" : "Move"} <Kbd>A</Kbd>
          <Kbd>D</Kbd> Turn
        </div>
      </div>
      {phase === "parked" && (
        <div className={styles.pilot}>
          <button
            data-primary="true"
            type="button"
            onClick={launch}
            aria-keyshortcuts="Space"
          >
            <PlaneTakeoff size={17} aria-hidden="true" />
            Take off <Kbd>Space</Kbd>
          </button>
          <button type="button" onClick={leave} aria-keyshortcuts="G">
            Get out <Kbd>G</Kbd>
          </button>
        </div>
      )}
      {phase === "flying" && (
        <div className={styles.pilot}>
          {(["boost", "brake"] as const).map((action) => {
            const up = action === "boost",
              key = up ? "Shift" : "F",
              Arrow = up ? ArrowUp : ArrowDown;
            return (
              <button
                key={action}
                type="button"
                aria-keyshortcuts={key}
                onPointerDown={(event) => hold(event, action)}
                onLostPointerCapture={release}
                onClick={(event) => {
                  if (event.detail === 0) tap(action);
                }}
              >
                <Arrow size={15} aria-hidden="true" />
                {up ? "Climb" : "Descend"} <Kbd>{key}</Kbd>
              </button>
            );
          })}
          <button
            type="button"
            className={styles.home}
            onClick={land}
            aria-keyshortcuts="L"
          >
            <PlaneLanding size={17} aria-hidden="true" />
            Return &amp; land <Kbd>L</Kbd>
          </button>
        </div>
      )}
    </>
  );
}
