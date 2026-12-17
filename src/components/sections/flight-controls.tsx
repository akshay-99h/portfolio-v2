import {
  AlignCenter,
  ArrowDown,
  ArrowUp,
  Helicopter,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
} from "lucide-react";
import { type PointerEvent, useRef } from "react";
import type { WorldTelemetry } from "@/components/gl/scenes/developer-world";
import { Kbd } from "@/components/ui/kbd";
import { nearbyAircraft, onAirfield } from "@/lib/data/world-boarding";
import {
  type Aircraft,
  type FlightPhase,
  ROTATE_SPEED,
} from "@/lib/data/world-flight";
import styles from "./flight-controls.module.css";

const aircraft = {
  jet: { name: "Airplane", Icon: Plane },
  helicopter: { name: "Helicopter", Icon: Helicopter },
};
const phases: Record<FlightPhase, string> = {
  parked: "Parked",
  taxi: "Taxi to runway",
  runway: "On runway",
  lineup: "Lining up",
  final: "Final approach",
  rollout: "Slowing down",
  parking: "Taxi to stand",
  takeoff: "Taking off",
  flying: "In flight",
  returning: "Returning to airport",
  landing: "Landing",
};

function guidance(kind: Aircraft, position: WorldTelemetry) {
  const phase = position.phase;
  if (kind === "jet") {
    if (phase === "runway")
      return position.speed >= ROTATE_SPEED
        ? "Lift off now"
        : "Accelerate and hold Lift off";
    if (phase === "lineup") return "Get ready to descend";
    if (phase === "final") return "Hold Descend to land";
    if (phase === "rollout") return "Brake to slow down";
    if (phase === "flying") return "Line up for a runway landing";
    return;
  }
  if (phase === "parked") return "Hold Lift off to climb";
  if (phase !== "flying") return;
  if (position.blocked) return "Climb to clear obstacles";
  switch (position.site) {
    case "clear":
      return "Hold Descend to land";
    case "water":
      return "Move over land";
    case "edge":
      return "Move away from shore";
    case "blocked":
      return "Find open ground";
    case "runway":
      return "Keep runway clear";
    case "slow":
      return "Hover to check landing";
  }
}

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
        if (
          kind === "helicopter" &&
          position.helicopter &&
          !onAirfield(position.helicopter) &&
          next !== kind
        )
          return null;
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
  manual,
  leave,
  land,
  hold,
  release,
  tap,
}: {
  kind: Aircraft;
  position: WorldTelemetry;
  launch: () => void;
  manual: () => void;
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
  const jet = kind === "jet";
  const parked = phase === "parked";
  const flying = phase === "flying" || phase === "final";
  const hint = guidance(kind, position);
  const altitude = position.altitude ?? 0;
  const lift = parked || phase === "runway";
  const inputs = flying || lift || phase === "rollout";
  // The touchdown swaps Descend for Auto takeoff under the same finger.
  // Ignore the compatibility click if it started on a different control.
  const pressed = useRef<EventTarget | null>(null);
  const actionButton = (action: "brake" | "boost") => {
    const up = action === "boost";
    const key = up ? "Shift" : "F";
    const Arrow = up ? ArrowUp : ArrowDown;
    const label = up
      ? lift
        ? "Lift off"
        : "Climb"
      : phase === "rollout" || phase === "runway"
        ? "Brake"
        : "Descend";
    return (
      <button
        key={action}
        type="button"
        aria-keyshortcuts={key}
        data-primary={
          up ? lift : phase === "final" || position.site === "clear"
        }
        onPointerDown={(event) => hold(event, action)}
        onLostPointerCapture={release}
        onClick={(event) => {
          if (event.detail === 0) tap(action);
        }}
      >
        <Arrow size={15} aria-hidden="true" />
        {label} <Kbd>{key}</Kbd>
      </button>
    );
  };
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
            Alt{" "}
            <b>
              {altitude > 0 && altitude < 5
                ? altitude.toFixed(1)
                : Math.round(altitude)}
            </b>{" "}
            m
          </span>
          <span>
            Speed <b>{Math.round(Math.abs(position.speed) * 3.6)}</b> km/h
          </span>
        </div>
        {hint && (
          <span
            className={styles.hint}
            aria-live="polite"
            data-clear={position.site === "clear" || phase === "final"}
          >
            {hint}
          </span>
        )}
        <div className={styles.help}>
          <Kbd>W</Kbd>
          <Kbd>S</Kbd> {kind === "jet" ? "Throttle" : "Move"} <Kbd>A</Kbd>
          <Kbd>D</Kbd> Turn
        </div>
      </div>
      {inputs && (
        <div
          className={styles.pilot}
          onPointerDownCapture={(event) => {
            pressed.current = (event.target as Element).closest("button");
          }}
          onClickCapture={(event) => {
            if (
              event.detail > 0 &&
              pressed.current !== (event.target as Element).closest("button")
            )
              event.stopPropagation();
            pressed.current = null;
          }}
        >
          {jet && parked ? (
            <button
              type="button"
              data-primary="true"
              onClick={manual}
              aria-keyshortcuts="R"
            >
              <PlaneTakeoff size={17} aria-hidden="true" /> Manual takeoff{" "}
              <Kbd>R</Kbd>
            </button>
          ) : (
            phase !== "rollout" && actionButton("boost")
          )}
          {parked ? (
            <>
              <button type="button" onClick={launch} aria-keyshortcuts="Space">
                Auto takeoff <Kbd>Space</Kbd>
              </button>
              <button
                type="button"
                className={styles.home}
                onClick={leave}
                aria-keyshortcuts="G"
              >
                Get out <Kbd>G</Kbd>
              </button>
            </>
          ) : (
            actionButton("brake")
          )}
          {jet && phase === "flying" && (
            <button type="button" onClick={manual} aria-keyshortcuts="R">
              <AlignCenter size={16} aria-hidden="true" /> Line up <Kbd>R</Kbd>
            </button>
          )}
          {flying && (
            <button
              type="button"
              className={
                jet && phase === "flying" ? styles.return : styles.home
              }
              onClick={land}
              aria-keyshortcuts="L"
            >
              <PlaneLanding size={17} aria-hidden="true" />
              Return &amp; land <Kbd>L</Kbd>
            </button>
          )}
        </div>
      )}
    </>
  );
}
