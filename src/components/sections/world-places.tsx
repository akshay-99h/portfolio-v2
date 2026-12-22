"use client";

import {
  Anchor,
  ArrowRight,
  Building2,
  type LucideIcon,
  MapPin,
  Mountain,
  Plane,
  Trees,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { WorldTelemetry } from "@/components/gl/scenes/developer-world";
import { Kbd } from "@/components/ui/kbd";
import type { WorldPlaceId, WorldVehicle } from "@/lib/data/developer-world";
import type { WorldDirectoryPlace } from "@/lib/data/world-directory";
import type { WorldTheme } from "@/lib/data/world-themes";
import styles from "./world-hero.module.css";
import mapStyles from "./world-map.module.css";
import {
  ATLAS_BOUNDS,
  type AtlasView,
  atlasAt,
  WorldMinimap,
} from "./world-minimap";

const cityPins: Record<string, LucideIcon> = {
  garage: Wrench,
  airport: Plane,
  junction: Building2,
  cape: Mountain,
  "city-dock": Anchor,
  "sky-park": Trees,
};

const headings = { islands: "The islands", city: "City", campus: "Campus" };

export function WorldPlaces({
  places,
  position,
  parked,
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
  parked?: { x: number; z: number } | null;
  roaming: boolean;
  checkpoint: number | null;
  theme: WorldTheme;
  visited: ReadonlySet<WorldPlaceId>;
  vehicle: WorldVehicle;
  live: boolean;
  onTravel: (place: WorldDirectoryPlace) => void;
  onClose: () => void;
}) {
  const [view, setView] = useState<AtlasView>(() =>
    live ? atlasAt(position) : "campus",
  );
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
      className={`${styles.atlas} ${mapStyles.atlas}`}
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
          {live && (
            <button
              type="button"
              aria-pressed={view === "city"}
              onClick={() => changeView("city")}
            >
              City
            </button>
          )}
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
        parked={parked}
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
                .map((place) => {
                  const Icon = cityPins[place.id] ?? MapPin;
                  return (
                    <button
                      className={`${styles.atlasPin} ${view === "city" ? mapStyles.cityPin : ""}`}
                      style={placePin(place.x, place.z)}
                      type="button"
                      key={place.id}
                      data-place={place.id}
                      aria-label={place.name}
                      aria-pressed={selected?.id === place.id}
                      onClick={() => setSelected(place)}
                    >
                      <Icon aria-hidden="true" size={15} />
                      {view === "city" && <span>{place.name}</span>}
                    </button>
                  );
                })}
            </>
          ),
        }}
      />
      <div className={styles.atlasDetails}>
        <div aria-live="polite">
          <h3>{selected?.name ?? headings[view]}</h3>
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
