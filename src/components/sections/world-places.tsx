"use client";

import { ArrowRight, MapPin, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { WorldTelemetry } from "@/components/gl/scenes/developer-world";
import { Kbd } from "@/components/ui/kbd";
import type { WorldPlaceId, WorldVehicle } from "@/lib/data/developer-world";
import type { WorldDirectoryPlace } from "@/lib/data/world-directory";
import type { WorldTheme } from "@/lib/data/world-themes";
import styles from "./world-hero.module.css";
import { ATLAS_BOUNDS, type AtlasView, WorldMinimap } from "./world-minimap";

export function WorldPlaces({
  places,
  position,
  roaming,
  checkpoint,
  theme,
  visited,
  vehicle,
  live,
  onTravel,
  onClose,
}: {
  places: WorldDirectoryPlace[];
  position: WorldTelemetry;
  roaming: boolean;
  checkpoint: number | null;
  theme: WorldTheme;
  visited: ReadonlySet<WorldPlaceId>;
  vehicle: WorldVehicle;
  live: boolean;
  onTravel: (place: WorldDirectoryPlace) => void;
  onClose: () => void;
}) {
  const [view, setView] = useState<AtlasView>("islands");
  const [selected, setSelected] = useState<WorldDirectoryPlace>();
  const close = useRef<HTMLButtonElement>(null);
  const campus = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    close.current?.focus({ preventScroll: true });
  }, []);

  function changeView(next: AtlasView) {
    setView(next);
    setSelected(undefined);
  }

  const bounds = ATLAS_BOUNDS[view];
  function placePin(x: number, z: number) {
    return {
      left: `${((x - bounds.x) / bounds.width) * 100}%`,
      top: `${((z - bounds.z) / bounds.height) * 100}%`,
    };
  }

  return (
    <aside
      className={styles.atlas}
      id="world-places"
      aria-labelledby="world-places-title"
      data-lenis-prevent
    >
      <header className={styles.atlasHeader}>
        <h2 id="world-places-title">World map</h2>
        <fieldset className={styles.atlasViews} aria-label="Map view">
          <button
            type="button"
            aria-pressed={view === "islands"}
            onClick={() => changeView("islands")}
          >
            Islands
          </button>
          <button
            ref={campus}
            type="button"
            aria-pressed={view === "campus"}
            onClick={() => changeView("campus")}
          >
            Campus
          </button>
        </fieldset>
        <button
          ref={close}
          className={styles.panelClose}
          type="button"
          aria-label="Close map"
          onClick={onClose}
        >
          <Kbd className={styles.keyboardInstructions} aria-hidden="true">
            Esc
          </Kbd>
          <X aria-hidden="true" size={19} />
        </button>
      </header>
      <WorldMinimap
        position={position}
        checkpoint={checkpoint}
        theme={theme}
        visited={visited}
        vehicle={vehicle}
        atlas={{
          view,
          showPlayer: roaming,
          pins: (
            <>
              {view === "islands" && (
                <button
                  className={styles.atlasCluster}
                  style={placePin(0, 0)}
                  type="button"
                  onClick={() => {
                    changeView("campus");
                    campus.current?.focus({ preventScroll: true });
                  }}
                >
                  Campus
                </button>
              )}
              {places
                .filter((place) => place.map === view)
                .map((place) => (
                  <button
                    className={styles.atlasPin}
                    style={placePin(place.x, place.z)}
                    type="button"
                    key={place.id}
                    aria-label={place.name}
                    aria-pressed={selected?.id === place.id}
                    onClick={() => setSelected(place)}
                  >
                    <MapPin aria-hidden="true" size={15} />
                  </button>
                ))}
            </>
          ),
        }}
      />
      <div className={styles.atlasDetails}>
        <div aria-live="polite">
          <h3>
            {selected?.name ?? (view === "islands" ? "The islands" : "Campus")}
          </h3>
          <p>{selected?.description ?? "Select a pin to see what’s there."}</p>
        </div>
        {selected && (
          <button
            type="button"
            onClick={() => onTravel(selected)}
            className={styles.placeTravel}
          >
            {live ? "Travel here" : "Open place"}
            <ArrowRight aria-hidden="true" size={17} />
          </button>
        )}
      </div>
    </aside>
  );
}
