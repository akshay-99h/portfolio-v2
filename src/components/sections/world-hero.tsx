"use client";

import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Camera,
  Flag,
  Focus,
  LocateFixed,
  Map as MapIcon,
  MapPinned,
  SlidersHorizontal,
  SunMoon,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Component,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import type {
  DeveloperWorldProps,
  WorldCameraView,
  WorldPose,
  WorldTelemetry,
} from "@/components/gl/scenes/developer-world";
import {
  isShortcut,
  useStudioSettings,
} from "@/components/providers/studio-settings-provider";
import { Kbd } from "@/components/ui/kbd";
import { ScrollArrowLink } from "@/components/ui/scroll-arrow";
import {
  clearRoverFromBuildings,
  groundFor,
  nearbyDock,
  nearbyWorldExhibit,
  nearbyWorldStop,
  stepWorldDrive,
  WINDWARD_COURSE,
  WORLD_DOCKS,
  WORLD_EXHIBITS,
  WORLD_FINDS,
  WORLD_KEYS,
  WORLD_PLACES,
  WORLD_START,
  WORLD_STOPS,
  WORLD_TOUR,
  WORLD_TOUR_PATH,
  type WorldDirection,
  type WorldPlaceId,
  type WorldStopId,
  type WorldVehicle,
} from "@/lib/data/developer-world";
import {
  DEFAULT_VEHICLE,
  type VehicleSpec,
  validVehicle,
} from "@/lib/data/garage";
import {
  ARCADE_ARRIVAL,
  EXIT,
  GROUND_ARCADE_START,
  type GroundTile,
  groundArcadeReducer,
  groundTileAt,
  isArcadeCourt,
  PATTERNS,
  PULSE_BEAT,
  RELAYS,
} from "@/lib/data/world-arcade";
import {
  boardAircraft,
  leaveAircraft,
  nearbyAircraft,
  onAirfield,
  routeToAircraft,
} from "@/lib/data/world-boarding";
import { GARAGE, GARAGE_ARRIVAL } from "@/lib/data/world-city";
import {
  type Arrival,
  RALLY_ARRIVAL,
  WORLD_DIRECTORY,
  type WorldDirectoryPlace,
} from "@/lib/data/world-directory";
import {
  type Aircraft,
  lineUp,
  manualTakeoff,
  returnFlight,
  startFlight,
  stepFlight,
} from "@/lib/data/world-flight";
import { finishGuide, planGuide } from "@/lib/data/world-guide";
import { queueJump, stepCar } from "@/lib/data/world-handling";
import {
  freshStunt,
  STRIP,
  startSprint,
  upshift,
} from "@/lib/data/world-motorsport";
import {
  BOARDING_END,
  boarding,
  storyProgress,
  storyReturnOffset,
  WORLD_END_START,
  WORLD_LAUNCH_PORTION,
  worldWindow,
} from "@/lib/data/world-opening";
import {
  closeToCar,
  type ParkedCar,
  parkCar,
  stepWalk,
} from "@/lib/data/world-walking";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import { DragHud } from "./drive-challenge";
import motors from "./drive-challenge.module.css";
import { ApronControls, FlightControls } from "./flight-controls";
import { GaragePicker } from "./garage-picker";
import { WorldCompanion } from "./world-companion";
import { WorldEnd } from "./world-end";
import { WorldArcade, WorldGame } from "./world-games";
import styles from "./world-hero.module.css";
import { WorldLaunch } from "./world-launch";
import { WorldMinimap } from "./world-minimap";
import { WorldPlaces } from "./world-places";

const DeveloperWorld = dynamic<DeveloperWorldProps>(
  () => import("@/components/gl/scenes/developer-world"),
  { ssr: false },
);

const DIRECTIONS = [
  { id: "forward", label: "Accelerate", Icon: ArrowUp },
  { id: "left", label: "Steer left", Icon: ArrowLeft },
  { id: "back", label: "Brake or reverse", Icon: ArrowDown },
  { id: "right", label: "Steer right", Icon: ArrowRight },
] as const;

const INITIAL_POSITION = {
  x: WORLD_START.x,
  z: WORLD_START.z,
  yaw: WORLD_START.yaw,
  speed: 0,
  dock: null,
};
const CAMERA_VIEWS = [
  { id: "isometric", label: "Isometric" },
  { id: "first", label: "First person" },
  { id: "third", label: "Third person" },
  { id: "far", label: "Third person (far)" },
] as const satisfies ReadonlyArray<{ id: WorldCameraView; label: string }>;

const STATIC_PLACES = WORLD_DIRECTORY.filter(
  ({ destination }) => destination.kind === "stop",
);
type Overlay = "places";

const PAINT_KEY = "akxost-vehicle-v1";
const PROGRESS_KEY = "axhost-world-discoveries-v1";
const BEST_TIME_KEY = "akxost-windward-best";
const raceTime = (milliseconds: number) =>
  `${(milliseconds / 1000).toFixed(1)}s`;

// Renderer setup is asynchronous, so React's error boundary cannot catch
// a browser refusing WebGL during initial context creation.
function supportsDrive() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      antialias: true,
      stencil: true,
      alpha: true,
    });
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

class WorldBoundary extends Component<
  { children: ReactNode; onUnavailable: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.error("World rendering failed", error);
    this.props.onUnavailable();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const MOTION_QUERY =
  "(prefers-reduced-motion: no-preference) and (min-height: 19rem)";
const MOBILE_DRIVE_QUERY =
  "(max-width: 45rem), (pointer: coarse), (max-height: 28rem) and (max-width: 64rem)";

const CHAPTERS = WORLD_TOUR.map((chapter) => ({
  ...chapter,
  place: WORLD_STOPS.find(({ id }) => id === chapter.id),
}));

function clearWorldHash() {
  if (location.hash)
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search,
    );
}

export function WorldHero({ drive = false }: { drive?: boolean }) {
  const router = useRouter();
  const [arcade, arcadeInput] = useReducer(
    groundArcadeReducer,
    GROUND_ARCADE_START,
  );
  const lastArcadeTile = useRef<string | null>(null);
  const lastArcadeSound = useRef(GROUND_ARCADE_START);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [active, setActive] = useState<WorldPlaceId | null>(null);
  const [nearby, setNearby] = useState<WorldPlaceId | null>(null);
  const [visited, setVisited] = useState<ReadonlySet<WorldPlaceId>>(
    () => new Set(),
  );
  const [roaming, setRoaming] = useState(false);
  const [hasDriven, setHasDriven] = useState(false);
  const [starting, setStarting] = useState(drive);
  const [framedExhibit, setFramedExhibit] = useState<WorldStopId | null>(null);
  const {
    worldTheme: theme,
    sound,
    themesOpen,
    openThemes,
    closeThemes,
  } = useStudioSettings();
  const [sprinting, setSprinting] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [vehicleSpec, setVehicleSpec] = useState(DEFAULT_VEHICLE);
  const savedVehicle = useRef<VehicleSpec>(DEFAULT_VEHICLE);
  const [parked, setParked] = useState<ParkedCar | null>(null);
  const [boost, setBoost] = useState(100);
  useEffect(() => {
    try {
      const spec: unknown = JSON.parse(
        localStorage.getItem(PAINT_KEY) ?? "null",
      );
      if (validVehicle(spec)) {
        savedVehicle.current = spec;
        setVehicleSpec(spec);
      }
    } catch {
      /* Use the default if storage is unavailable. */
    }
  }, []);
  const [trickLabel, setTrickLabel] = useState("");
  const [points, setPoints] = useState(0);
  const [checkpoint, setCheckpoint] = useState<number | null>(null);
  const [bestTime, setBestTime] = useState<number | null>(null);
  const [lastTime, setLastTime] = useState<number | null>(null);
  const run = useRef<{ checkpoint: number; start: number } | null>(null);
  const best = useRef<number | null>(null);
  const [vehicle, setVehicle] = useState<WorldVehicle>("rover");
  const [position, setPosition] = useState<WorldTelemetry>(INITIAL_POSITION);
  const [zoom, setZoom] = useState(100);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [cameraView, setCameraView] = useState<WorldCameraView>("third");
  const [enabled, setEnabled] = useState(false);
  const [motionOptIn, setMotionOptIn] = useState(false);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [chapterIndex, setChapterIndex] = useState(-1);
  const [finishVisible, setFinishVisible] = useState(false);
  const [approachingCar, setApproachingCar] = useState(true);
  const pose = useRef<WorldPose>({
    ...WORLD_START,
    stunt: freshStunt(),
    sprint: null,
    paused: false,
    parked: null,
    flight: null,
    walkRoute: null,
    guideRoute: null,
    mode: "tour",
    tourProgress: 0,
    introProgress: 0,
    closingProgress: 0,
    cameraView: "third",
    speed: 0,
    steering: 0,
    vehicle: "rover",
    orbit: 0,
    zoom: 100,
    keys: new Map(),
    analog: { throttle: 0, steering: 0 },
  });
  const refresh = useRef<(() => void) | null>(null);
  const hero = useRef<HTMLElement>(null);
  const updateMotor = sound.updateMotor;
  const stage = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLElement>(null);
  const endExplore = useRef<HTMLButtonElement>(null);
  const storyHeading = useRef<HTMLHeadingElement>(null);
  const placesTrigger = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const joystick = useRef<HTMLDivElement>(null);

  const joystickPointer = useRef<number | null>(null);
  const chosenCamera = useRef(false);
  const tourBookmark = useRef<number | null>(null);
  const lastTourWheel = useRef(0);

  const releaseJoystick = useCallback(() => {
    const surface = joystick.current;
    const pointer = joystickPointer.current;
    joystickPointer.current = null;
    pose.current.analog.throttle = 0;
    pose.current.analog.steering = 0;
    if (surface) {
      surface.style.removeProperty("--stick-x");
      surface.style.removeProperty("--stick-y");
      delete surface.dataset.engaged;
      if (pointer !== null && surface.hasPointerCapture(pointer))
        surface.releasePointerCapture(pointer);
    }
  }, []);

  const stopMotion = useCallback(() => {
    finishGuide(pose.current);
    pose.current.keys.clear();

    // Pausing to look at the atlas should not stall an airplane mid-turn.
    if (!pose.current.flight) {
      pose.current.speed = 0;
      pose.current.steering = 0;
    }
    pose.current.walkRoute = null;
    pose.current.slip = 0;
    drag.current = null;
    releaseJoystick();
    updateMotor(0);
  }, [releaseJoystick, updateMotor]);

  useEffect(() => {
    if (!roaming) return;
    const current = pose.current;
    const night = theme.id === "night";
    clearRoverFromBuildings(current, night);
    if (
      current.parked &&
      !groundFor(current)(current.parked.x, current.parked.z, night)
    ) {
      const car = { ...current, ...current.parked, vehicle: "rover" as const };
      clearRoverFromBuildings(car, night);
      current.parked = { x: car.x, z: car.z, yaw: car.yaw };
      setParked(current.parked);
    }
    const pointerEnded = (event: globalThis.PointerEvent) => {
      pose.current.keys.delete(`action:${event.pointerId}`);
      if (joystickPointer.current === event.pointerId) releaseJoystick();
    };
    const releaseKey = (event: globalThis.KeyboardEvent) =>
      current.keys.delete(event.key.toLowerCase());
    window.addEventListener("keyup", releaseKey);
    window.addEventListener("pointerup", pointerEnded, true);
    window.addEventListener("pointercancel", pointerEnded, true);
    return () => {
      window.removeEventListener("keyup", releaseKey);
      window.removeEventListener("pointerup", pointerEnded, true);
      window.removeEventListener("pointercancel", pointerEnded, true);
    };
  }, [releaseJoystick, roaming, theme.id]);

  const onUnavailable = useCallback(() => {
    setStarting(false);
    setUnavailable(true);
    setGarageOpen(false);
    setRoaming(false);
    pose.current.mode = "tour";
    stopMotion();
  }, [stopMotion]);

  useEffect(() => {
    const media = matchMedia(MOTION_QUERY);
    let checked = false;
    const update = () => {
      const animated = drive || motionOptIn || media.matches;
      if (!checked && animated) {
        checked = true;
        if (!supportsDrive()) {
          onUnavailable();
          return;
        }
      }
      setEnabled(animated);
      if (!animated) {
        setGarageOpen(false);
        pose.current.mode = "tour";
        stopMotion();
        setRoaming(false);
        setChapterIndex(-1);
      }
    };
    update();
    media.addEventListener("change", update);
    window.addEventListener("blur", stopMotion);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("blur", stopMotion);
    };
  }, [drive, motionOptIn, onUnavailable, stopMotion]);

  useEffect(() => {
    try {
      const fastest = Number(localStorage.getItem(BEST_TIME_KEY));
      if (Number.isFinite(fastest) && fastest > 0) {
        best.current = fastest;
        setBestTime(fastest);
      }
      const saved: unknown = JSON.parse(
        localStorage.getItem(PROGRESS_KEY) ?? "[]",
      );
      if (Array.isArray(saved)) {
        setVisited(
          new Set(
            WORLD_FINDS.filter(({ id }) => saved.includes(id)).map(
              ({ id }) => id,
            ),
          ),
        );
      }
    } catch {
      // The map still works when browser storage is disabled.
    }
  }, []);

  const changeZoom = useCallback((value: number) => {
    const next = Math.min(150, Math.max(55, Math.round(value)));
    pose.current.zoom = next;
    setZoom(next);
    refresh.current?.();
  }, []);

  useEffect(() => {
    const surface = map.current;
    if (!roaming || !surface) return;

    function zoomOnWheel(event: WheelEvent) {
      if (event.ctrlKey || event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      // The trailing wheel events from an inertial scroll are still part of
      // the tour gesture. Only a fresh gesture should zoom the game camera.
      if (
        lastTourWheel.current &&
        performance.now() - lastTourWheel.current < 140
      ) {
        lastTourWheel.current = performance.now();
        return;
      }
      lastTourWheel.current = 0;
      const pixels =
        event.deltaY *
        (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 90 : 1);
      changeZoom(
        pose.current.zoom - Math.max(-14, Math.min(14, pixels * 0.13)),
      );
    }

    surface.addEventListener("wheel", zoomOnWheel, { passive: false });
    return () => surface.removeEventListener("wheel", zoomOnWheel);
  }, [changeZoom, roaming]);

  const cancelRace = useCallback(() => {
    setSprinting(false);
    pose.current.sprint = null;
    pose.current.stunt = freshStunt();
    setPoints(0);
    setBoost(100);
    setTrickLabel("");
    run.current = null;
    setCheckpoint(null);
    setLastTime(null);
  }, []);

  useEffect(() => {
    if (!roaming) return;

    function leaveForSection(event: MouseEvent) {
      if (
        !matchMedia(MOBILE_DRIVE_QUERY).matches ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      )
        return;
      const link = event.target.closest<HTMLAnchorElement>(
        'a[href^="#"], a[href^="/#"]',
      );
      if (!link || link.target) return;
      stopMotion();
      cancelRace();
      pose.current.mode = "tour";
      setFramedExhibit(null);
      setZoomOpen(false);
      setOverlay(null);
      setActive(null);
      setRoaming(false);
    }

    document.addEventListener("click", leaveForSection, true);
    return () => document.removeEventListener("click", leaveForSection, true);
  }, [cancelRace, roaming, stopMotion]);

  const playCue = sound.cue;
  const chooseArcadeTile = useCallback((tile: GroundTile) => {
    arcadeInput({ type: "tile", tile, at: performance.now() });
  }, []);

  useEffect(() => {
    const { phase, round, since } = arcade.pulse;
    if (phase !== "show") return;
    const duration =
      PATTERNS[round].length * PULSE_BEAT + since - performance.now();
    const timer = window.setTimeout(
      () => arcadeInput({ type: "pulse-ready", since }),
      Math.max(0, duration),
    );
    return () => window.clearTimeout(timer);
  }, [arcade.pulse]);

  useEffect(() => {
    if (lastArcadeSound.current === arcade) return;
    lastArcadeSound.current = arcade;
    if (arcade.active) playCue("game");
  }, [arcade, playCue]);

  const recordPosition = useCallback(
    (next: WorldTelemetry) => {
      const current = pose.current;
      setParked(current.parked);
      if (
        !current.paused &&
        !current.parked &&
        !current.sprint &&
        current.vehicle === "rover" &&
        !current.stunt.duration &&
        Math.abs(next.x - GARAGE.x) < 1.45 &&
        Math.abs(next.z - GARAGE.z) < 1.65
      ) {
        finishGuide(current, "We’re at the garage.");
        stopMotion();
        cancelRace();
        Object.assign(current, { ...GARAGE, yaw: 0, orbit: 0, paused: true });
        setGarageOpen(true);
        playCue("enter");
        refresh.current?.();
        return;
      }
      if (
        current.flight &&
        !current.paused &&
        current.flight.phase !== "parked"
      )
        updateMotor(next.speed, current.flight.kind);
      else updateMotor(current.paused || current.parked ? 0 : next.speed);
      setBoost(Math.round(current.stunt.boost));
      const stunt = pose.current.stunt;
      setPoints(stunt.points);
      setTrickLabel(
        stunt.message ||
          (stunt.drift > 0.3 ? "Drifting" : stunt.duration ? stunt.trick : ""),
      );
      if (Math.abs(next.speed) > 0.5) setHasDriven(true);
      const tile =
        pose.current.vehicle === "rover"
          ? groundTileAt(next.x, next.z)
          : undefined;
      const tileKey = tile ? `${tile.game}:${tile.index}` : null;
      if (tile && lastArcadeTile.current !== tileKey) chooseArcadeTile(tile);
      lastArcadeTile.current = tileKey;
      const race = run.current;
      if (race) {
        const [x, z] = WINDWARD_COURSE.checkpoints[race.checkpoint];
        if (Math.hypot(next.x - x, next.z - z) < 1.62) {
          race.checkpoint++;
          playCue("checkpoint");
          if (race.checkpoint === WINDWARD_COURSE.checkpoints.length) {
            const time = performance.now() - race.start;
            run.current = null;
            setCheckpoint(null);
            setLastTime(time);
            if (best.current === null || time < best.current) {
              best.current = time;
              setBestTime(time);
              try {
                localStorage.setItem(BEST_TIME_KEY, String(time));
              } catch {
                // Keep the best time for this session when browser storage is unavailable.
              }
            }
          } else setCheckpoint(race.checkpoint);
        }
      }
      setPosition((last) => {
        const difference =
          Math.abs(last.x - next.x) + Math.abs(last.z - next.z);
        if (
          difference < 0.035 &&
          Math.abs(last.yaw - next.yaw) < 0.016 &&
          Math.abs(last.speed - next.speed) < 0.05 &&
          last.dock === next.dock &&
          last.phase === next.phase &&
          last.helicopter === next.helicopter &&
          last.site === next.site &&
          last.blocked === next.blocked &&
          last.walkingTo === next.walkingTo &&
          Math.round((last.altitude ?? 0) * 10) ===
            Math.round((next.altitude ?? 0) * 10)
        )
          return last;
        return next;
      });
    },
    [chooseArcadeTile, playCue, updateMotor, stopMotion, cancelRace],
  );

  const showScene = enabled && !unavailable;
  const live = showScene && ready;
  const touring = live && !roaming;
  const selected = WORLD_PLACES.find((place) => place.id === active);
  const closest = WORLD_PLACES.find((place) => place.id === nearby);
  const dock = WORLD_DOCKS.find(({ id }) => id === position.dock);
  const selectedExhibit = WORLD_EXHIBITS.find(
    ({ stop }) => selected?.id === stop.id,
  );
  const monitor = framedExhibit
    ? WORLD_EXHIBITS.find(({ stop }) => stop.id === framedExhibit)
    : vehicle === "rover"
      ? nearbyWorldExhibit(position.x, position.z)
      : undefined;
  const ending = touring && finishVisible;
  const browsing = overlay === "places";
  // The scene only receives a tab stop once React commits free drive.
  // Focusing it earlier can leave the first driving keys on document.body.
  useEffect(() => {
    if (roaming && !browsing && !active && !themesOpen && !garageOpen)
      map.current?.focus({ preventScroll: true });
  }, [roaming, browsing, active, themesOpen, garageOpen]);

  useEffect(() => {
    pose.current.paused = Boolean(
      browsing || active || themesOpen || framedExhibit || garageOpen,
    );
  }, [browsing, active, themesOpen, framedExhibit, garageOpen]);

  const directory = live ? WORLD_DIRECTORY : STATIC_PLACES;
  const chapter = touring && !ending ? CHAPTERS[chapterIndex] : undefined;
  const piloting = vehicle === "jet" || vehicle === "helicopter";
  const showMovement =
    !sprinting &&
    !framedExhibit &&
    (!piloting ||
      position.phase === "flying" ||
      position.phase === "runway" ||
      position.phase === "final" ||
      position.phase === "rollout");
  const atAirport = roaming && vehicle === "rover" && onAirfield(position);
  const fieldPilot =
    vehicle === "rover" && !!parked && !!position.helicopter && !atAirport;
  const returnTo = fieldPilot ? position.helicopter : parked;
  const inArcade =
    roaming && vehicle === "rover" && isArcadeCourt(position.x, position.z);
  const relays = RELAYS.filter((relay) => arcade.trail.includes(relay)).length;
  const arcadeStatus =
    arcade.active === "circuit"
      ? arcade.trail.at(-1) === EXIT
        ? "Circuit restored."
        : `${relays} of 3 relays connected.`
      : arcade.active === "pulse"
        ? arcade.pulse.phase === "won"
          ? "All three signals decoded."
          : arcade.pulse.phase === "retry"
            ? "Try again at Show lights."
            : arcade.pulse.phase === "show"
              ? "Watch the lights."
              : "Repeat the sequence."
        : "Drive onto a start tile or tap it.";

  const onTourComplete = useEffectEvent(() => {
    if (browsing || themesOpen || active || roaming) return;
    lastTourWheel.current = performance.now();
    takeWheel();
  });

  // Commit the viewport change before the first gameplay frame. Stopping
  // Lenis also cancels any tween that still targets the old, long document.
  useLayoutEffect(() => {
    if (!roaming) return;
    lockScroll();
    window.scrollTo({ top: 0, behavior: "instant" });
    return unlockScroll;
  }, [roaming]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: onTourComplete reads the latest navigation state.
  useLayoutEffect(() => {
    const section = hero.current;
    const screen = stage.current;
    if (!touring || !section || !screen) return;

    if (tourBookmark.current !== null) {
      const top = storyReturnOffset(
        tourBookmark.current,
        section.offsetHeight,
        window.innerHeight,
      );
      tourBookmark.current = null;
      window.scrollTo({ top, behavior: "instant" });
    }
    let frame = 0;
    let previous = 1;
    const update = () => {
      frame = 0;
      const progress = storyProgress(
        section.getBoundingClientRect().top,
        section.offsetHeight,
        window.innerHeight,
      );
      const opening = worldWindow(progress, 0, WORLD_LAUNCH_PORTION);
      const tour = worldWindow(progress, WORLD_LAUNCH_PORTION, WORLD_END_START);
      const closing = worldWindow(progress, WORLD_END_START, 1);
      const copy = 1 - worldWindow(opening, 0.02, 0.24);
      const lastOpening = pose.current.introProgress;
      if (lastOpening > 0 && lastOpening < 0.2 && opening >= 0.2)
        playCue("assemble");
      if (
        lastOpening > 0 &&
        lastOpening < BOARDING_END &&
        opening >= BOARDING_END
      )
        playCue("enter");
      pose.current.introProgress = opening;
      pose.current.tourProgress = tour;
      pose.current.closingProgress = closing;
      screen.style.setProperty("--launch-copy", String(copy));
      screen.style.setProperty(
        "--launch-copy-visibility",
        copy > 0 ? "visible" : "hidden",
      );
      screen.style.setProperty(
        "--end-cloud",
        String(worldWindow(closing, 0.04, 0.66)),
      );
      screen.style.setProperty("--end-cloud-rise", `${(1 - closing) * 13}%`);
      screen.style.setProperty("--end-mist", `${(1 - closing) * 15}%`);
      setFinishVisible(closing >= 0.55);
      setApproachingCar(
        opening < BOARDING_END && boarding(opening / BOARDING_END).seated < 0.2,
      );
      if (progress === 1 && previous < 1) onTourComplete();
      previous = progress;
      screen.style.setProperty("--journey", String(progress));
      setChapterIndex(CHAPTERS.findLastIndex(({ at }) => tour >= at));
      refresh.current?.();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [playCue, touring]);

  const connect = useCallback((invalidate: () => void) => {
    refresh.current = invalidate;
    setReady(true);
    invalidate();
    return () => {
      refresh.current = null;
      setReady(false);
    };
  }, []);

  function startExploring(id?: WorldStopId, arrival?: Arrival) {
    if (id !== "arcade" && location.hash === "#arcade") clearWorldHash();
    if (!live) {
      openWorldOverlay("places");
      return;
    }
    setFramedExhibit(null);
    if (pose.current.flight) {
      pose.current.flight = null;
      pose.current.vehicle = "rover";
      setVehicle("rover");
      stopMotion();
    }
    pose.current.walkRoute = null;
    pose.current.helicopter = undefined;
    pose.current.parked = null;
    setParked(null);
    if (!roaming) {
      playCue("enter");
      const section = hero.current;
      tourBookmark.current = section
        ? storyProgress(
            section.getBoundingClientRect().top,
            section.offsetHeight,
            window.innerHeight,
          )
        : 0;
      if (location.hash === "#world-first-stop") clearWorldHash();
      pose.current.mode = "roam";
      pose.current.vehicle = "rover";
      pose.current.orbit = 0;
      if (!chosenCamera.current) {
        const view =
          !drive &&
          arrival?.pitch === undefined &&
          (arrival?.z ?? 0) > -50 &&
          matchMedia(MOBILE_DRIVE_QUERY).matches
            ? "isometric"
            : "third";
        pose.current.cameraView = view;
        setCameraView(view);
      }
      setVehicle("rover");
      setActive(null);
    }
    if (
      arrival &&
      (arrival.z < -50 || arrival.pitch !== undefined) &&
      !chosenCamera.current
    ) {
      pose.current.cameraView = "third";
      setCameraView("third");
    }
    if (arrival) {
      cancelRace();
      stopMotion();
      Object.assign(pose.current, {
        x: arrival.x,
        z: arrival.z,
        yaw: arrival.yaw,
        vehicle: "rover",
        orbit: 0,
        pitch: arrival.pitch ?? WORLD_START.pitch,
      });
      setVehicle("rover");
      setActive(null);
      setNearby(null);
    }
    if (id === "arcade") {
      pose.current.cameraView = "isometric";
      pose.current.orbit = -1.13;
      setCameraView("isometric");
      changeZoom(73);
    } else if (id) {
      cancelRace();
      const stop = WORLD_STOPS.find((entry) => entry.id === id);
      if (stop) {
        pose.current.vehicle = "rover";
        pose.current.x = stop.position[0];
        pose.current.z = stop.position[2] + 1.24;
        pose.current.yaw = Math.PI;
        setVehicle("rover");
      }
      select(id);
    }
    setOverlay(null);
    setRoaming(true);
    const current = pose.current;
    setPosition({
      x: current.x,
      z: current.z,
      yaw: current.yaw,
      speed: current.speed,
      dock: nearbyDock(current)?.id ?? null,
    });
    refresh.current?.();
    requestAnimationFrame(() => {
      if (id && id !== "arcade")
        storyHeading.current?.focus({ preventScroll: true });
      else map.current?.focus({ preventScroll: true });
    });
  }

  function takeWheel() {
    // Stay on the last stretch of the tour. Return just above the automatic handoff.
    const last = WORLD_TOUR_PATH[WORLD_TOUR_PATH.length - 1];
    startExploring(undefined, { x: last[0], z: last[1], yaw: Math.PI / 2 });
    if (!chosenCamera.current) {
      pose.current.cameraView = "third";
      setCameraView("third");
    }
  }

  const enterDrive = useEffectEvent(() => {
    setStarting(false);
    startExploring(undefined, RALLY_ARRIVAL);
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: Effect events always read the latest driving controls.
  useEffect(() => {
    if (starting && live) enterDrive();
  }, [starting, live]);

  function startDrag() {
    startExploring(undefined, { x: STRIP.lane, z: STRIP.start, yaw: Math.PI });
    pose.current.sprint = startSprint();
    pose.current.cameraView = "third";
    setCameraView("third");
    changeZoom(100);
    setZoomOpen(false);
    setSprinting(true);
    setHasDriven(true);
    refresh.current?.();
  }

  function shift() {
    const race = pose.current.sprint;
    if (!race || pose.current.paused) return;
    const previous = race.gear;
    upshift(race);
    if (previous !== race.gear) playCue("game");
    map.current?.focus({ preventScroll: true });
    refresh.current?.();
  }

  function startRace() {
    startExploring(undefined, RALLY_ARRIVAL);
    run.current = { checkpoint: 0, start: performance.now() };
    setCheckpoint(0);
    refresh.current?.();
  }

  function cycleCamera() {
    const index = CAMERA_VIEWS.findIndex(
      ({ id }) => id === pose.current.cameraView,
    );
    const next = CAMERA_VIEWS[(index + 1) % CAMERA_VIEWS.length];
    playCue("camera");
    chosenCamera.current = true;
    pose.current.cameraView = next.id;
    pose.current.orbit =
      next.id === "isometric" &&
      !pose.current.flight &&
      isArcadeCourt(pose.current.x, pose.current.z)
        ? -1.13
        : 0;
    pose.current.pitch = WORLD_START.pitch;
    setCameraView(next.id);
    setFramedExhibit(null);
    map.current?.focus({ preventScroll: true });
    refresh.current?.();
  }

  function select(id: WorldPlaceId) {
    setFramedExhibit(null);
    stopMotion();
    setActive(id);
    if (!WORLD_FINDS.some((find) => find.id === id) || visited.has(id)) return;
    playCue("discovery");
    const next = new Set([...visited, id]);
    setVisited(next);
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify([...next]));
    } catch {
      // Keep session progress when browser storage is unavailable.
    }
  }

  function openNearby(id: WorldPlaceId) {
    if (id === "arcade" && live) {
      startExploring(id, ARCADE_ARRIVAL);
      return;
    }
    select(id);
    requestAnimationFrame(() =>
      storyHeading.current?.focus({ preventScroll: true }),
    );
  }

  function goTo(id: WorldStopId) {
    if (live) {
      startExploring(id, id === "arcade" ? ARCADE_ARRIVAL : undefined);
      return;
    }
    setOverlay(null);
    openNearby(id);
  }

  function openWorldOverlay(next: Overlay) {
    if (themesOpen) closeThemes(false);
    if (overlay === next) {
      closeWorldOverlay();
      return;
    }
    stopMotion();
    setOverlay(next);
  }

  function closeWorldOverlay() {
    setOverlay(null);
    requestAnimationFrame(() => {
      if (ending) endExplore.current?.focus({ preventScroll: true });
      else if (roaming) map.current?.focus({ preventScroll: true });
      else placesTrigger.current?.focus({ preventScroll: true });
    });
  }

  function travelToPlace({ destination }: WorldDirectoryPlace) {
    if (destination.kind === "stop") goTo(destination.stop);
    else if (destination.kind === "rally") startRace();
    else if (destination.kind === "drag") startDrag();
    else startExploring(undefined, destination.position);
  }

  useEffect(() => {
    if (themesOpen) {
      stopMotion();
      setOverlay(null);
    }
  }, [stopMotion, themesOpen]);

  useEffect(() => () => updateMotor(0), [updateMotor]);

  useEffect(() => {
    if (theme.id !== "night")
      setActive((id) =>
        WORLD_FINDS.some((find) => find.id === id && "nightOnly" in find)
          ? null
          : id,
      );
  }, [theme.id]);

  useEffect(() => {
    function openMapFromHash() {
      if (location.hash !== "#world-map") return;
      clearWorldHash();
      stopMotion();
      setOverlay("places");
    }
    openMapFromHash();
    window.addEventListener("hashchange", openMapFromHash);
    return () => window.removeEventListener("hashchange", openMapFromHash);
  }, [stopMotion]);

  const openArcadeFromHash = useEffectEvent(() => {
    if (
      location.hash === "#arcade" &&
      (live || unavailable || !matchMedia(MOTION_QUERY).matches)
    )
      goTo("arcade");
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: Effect events read the latest world state.
  useEffect(() => {
    const open = () => openArcadeFromHash();
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [live, unavailable]);

  function backToTop() {
    clearWorldHash();
    document.getElementById("landing-title")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function frameExhibit(id: WorldStopId | null) {
    stopMotion();
    setActive(null);
    setFramedExhibit(id);
    map.current?.focus({ preventScroll: true });
    refresh.current?.();
  }

  function exit() {
    if (location.hash === "#arcade") clearWorldHash();
    cancelRace();
    setFramedExhibit(null);
    setZoomOpen(false);
    setOverlay(null);
    stopMotion();
    setActive(null);
    pose.current.mode = "tour";
    pose.current.helicopter = undefined;
    pose.current.flight = null;
    pose.current.vehicle = "rover";
    setVehicle("rover");
    pose.current.parked = null;
    setParked(null);
    setRoaming(false);
    refresh.current?.();
    requestAnimationFrame(() => {
      (endExplore.current ?? document.getElementById("landing-title"))?.focus({
        preventScroll: true,
      });
    });
  }

  function resume() {
    if (location.hash === "#arcade") clearWorldHash();
    setActive(null);
    map.current?.focus({ preventScroll: true });
  }

  function changeVehicleAtDock() {
    const current = pose.current;
    const pier = nearbyDock(current);
    if (!pier) return;

    cancelRace();
    setFramedExhibit(null);
    stopMotion();
    playCue("dock");
    current.parked = null;
    setParked(null);
    const nextVehicle = current.vehicle === "rover" ? "ship" : "rover";
    const [x, z] = nextVehicle === "ship" ? pier.water : pier.land;
    Object.assign(current, {
      vehicle: nextVehicle,
      x,
      z,
      yaw: nextVehicle === "ship" ? pier.yaw : pier.yaw + Math.PI,
      orbit: 0,
    });
    setVehicle(nextVehicle);
    setNearby(null);
    setActive(null);
    setPosition({ x, z, yaw: current.yaw, speed: 0, dock: pier.id });
    map.current?.focus({ preventScroll: true });
    refresh.current?.();
  }

  function leaveGarage(save: boolean) {
    if (save) {
      savedVehicle.current = vehicleSpec;
      try {
        localStorage.setItem(PAINT_KEY, JSON.stringify(vehicleSpec));
      } catch {
        /* Session-only save. */
      }
      playCue("checkpoint");
    } else setVehicleSpec(savedVehicle.current);
    Object.assign(pose.current, {
      x: GARAGE.x,
      z: GARAGE.z + 7.5,
      yaw: 0,
      orbit: 0,
      paused: false,
    });
    setGarageOpen(false);
    refresh.current?.();
  }

  function syncPilot() {
    const current = pose.current;
    current.orbit = 0;
    current.pitch = WORLD_START.pitch;
    setVehicle(current.vehicle);
    setPosition({
      x: current.x,
      z: current.z,
      yaw: current.yaw,
      speed: current.speed,
      dock: null,
      helicopter: current.helicopter,
      phase: current.flight?.phase,
      site: current.flight?.site,
      blocked: current.flight?.blocked,
      altitude: current.flight?.altitude,
      walkingTo: current.walkRoute?.kind,
    });
    map.current?.focus({ preventScroll: true });
    refresh.current?.();
  }

  function askDriver(input: string, finish: (message: string) => void) {
    const current = pose.current;
    if (
      current.paused ||
      current.sprint ||
      run.current ||
      current.stunt.duration ||
      current.vehicle !== "rover"
    )
      return { message: "Let’s get back on the ground first." };

    // In the opening, continue from the animated driver's feet and leave
    // the car where the tour parked it. After boarding, start in the car.
    const start = { ...current };
    if (!roaming && current.introProgress < BOARDING_END) {
      const frame = boarding(current.introProgress / BOARDING_END);
      if (frame.seated < 0.2) {
        start.parked = { x: current.x, z: current.z, yaw: current.yaw };
        start.x += frame.x;
        start.z += frame.z;
        start.yaw = frame.yaw;
      }
    }
    const plan = planGuide(start, input, theme.id === "night");
    if (plan.kind === "reply") return { message: plan.message };
    if (plan.kind === "stop") {
      if (!roaming) return { message: "The tour only moves when you scroll." };
      current.guideRoute = null;
      stopMotion();
      syncPilot();
      return { message: plan.message, moving: false };
    }
    if (!roaming) startExploring();
    current.guideRoute = null;
    stopMotion();
    Object.assign(current, plan.pose);
    current.stunt = {
      ...freshStunt(),
      boost: current.stunt.boost,
      points: current.stunt.points,
    };
    current.guideRoute = plan.route ? { ...plan.route, finish } : null;
    setParked(current.parked);
    setZoomOpen(false);
    if (roaming) playCue("checkpoint");
    syncPilot();
    return { message: plan.message, moving: !!plan.route };
  }

  function approachAircraft(kind: Aircraft) {
    const current = pose.current;
    if (current.paused || !current.parked || current.flight) return;
    stopMotion();
    if (boardAircraft(current, kind)) {
      cancelRace();
      setNearby(null);
      setZoomOpen(false);
      playCue("enter");
    } else {
      current.walkRoute = routeToAircraft(current, kind, theme.id === "night");
    }
    syncPilot();
  }

  function disembark() {
    const current = pose.current;
    if (current.paused || !leaveAircraft(current)) return;
    stopMotion();
    playCue("dock");
    syncPilot();
  }

  function takeOff() {
    const { flight, paused } = pose.current;
    if (paused || flight?.phase !== "parked") return;
    stopMotion();
    startFlight(flight);
    playCue("enter");
    syncPilot();
  }

  function flyManually() {
    const { flight, paused } = pose.current;
    if (!flight || paused) return;
    if (flight.phase === "parked") manualTakeoff(flight);
    else if (flight.phase === "flying" && flight.kind === "jet") lineUp(flight);
    else return;
    playCue("enter");
    syncPilot();
  }

  function land() {
    const { flight, paused } = pose.current;
    if (
      paused ||
      !flight ||
      !["flying", "final", "lineup"].includes(flight.phase)
    )
      return;
    stopMotion();
    returnFlight(flight);
    playCue("checkpoint");
    syncPilot();
  }

  function holdAction(
    event: PointerEvent<HTMLButtonElement>,
    action: "brake" | "boost",
  ) {
    if (event.button !== 0) return;
    event.preventDefault();
    map.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (
      action === "boost" &&
      pose.current.vehicle === "helicopter" &&
      pose.current.flight?.phase === "parked"
    )
      flyManually();
    pose.current.keys.set(`action:${event.pointerId}`, action);
    refresh.current?.();
  }

  function releaseAction(event: PointerEvent<HTMLButtonElement>) {
    pose.current.keys.delete(`action:${event.pointerId}`);
  }

  function toggleWalking() {
    const current = pose.current;
    if (
      current.sprint ||
      run.current ||
      current.paused ||
      current.vehicle !== "rover" ||
      current.stunt.duration
    )
      return;
    if (current.parked) {
      if (!closeToCar(current, current.parked)) return;
      Object.assign(current, current.parked);
      clearRoverFromBuildings(current, theme.id === "night");
      current.parked = null;
    } else {
      const parked = parkCar(current, theme.id === "night", groundFor(current));
      if (!parked) return;
      current.parked = parked;
    }
    stopMotion();
    current.stunt = {
      ...freshStunt(),
      boost: current.stunt.boost,
      points: current.stunt.points,
    };
    current.orbit = 0;
    setParked(current.parked);
    playCue("enter");
    map.current?.focus({ preventScroll: true });
    refresh.current?.();
  }

  function jump() {
    const current = pose.current;
    if (current.parked || current.paused || current.vehicle !== "rover") return;
    finishGuide(current);
    queueJump(current.stunt);
    refresh.current?.();
  }

  function tapDirection(direction: WorldDirection) {
    setFramedExhibit(null);
    const input = new Set([direction]);
    const current = pose.current;
    finishGuide(current);
    current.walkRoute = null;
    if (current.flight) {
      if (
        direction === "boost" &&
        current.vehicle === "helicopter" &&
        current.flight.phase === "parked"
      )
        flyManually();
      for (let i = 0; i < 6; i++)
        stepFlight(current, current.flight, input, 0.036, current.analog);
    } else if (
      !current.parked &&
      (direction === "left" || direction === "right")
    ) {
      current.orbit += direction === "left" ? 0.12 : -0.12;
    } else {
      for (let step = 0; step < 6; step++) {
        if (current.parked)
          stepWalk(
            current,
            input,
            0.036,
            current.analog,
            theme.id === "night",
            groundFor(current),
            current.parked,
          );
        else if (current.vehicle === "rover")
          stepCar(
            current,
            input,
            0.036,
            current.analog,
            theme.id === "night",
            groundFor(current),
          );
        else
          stepWorldDrive(
            current,
            input,
            0.036,
            undefined,
            theme.id === "night",
          );
      }
    }
    refresh.current?.();
  }

  function moveJoystick(event: PointerEvent<HTMLDivElement>) {
    if (joystickPointer.current !== event.pointerId) return;
    if (
      event.type === "pointermove" &&
      event.pointerType === "mouse" &&
      !(event.buttons & 1)
    ) {
      releaseJoystick();
      return;
    }
    const surface = event.currentTarget;
    const bounds = surface.getBoundingClientRect();
    const radius = bounds.width * 0.29;
    const dx = (event.clientX - bounds.left - bounds.width / 2) / radius;
    const dy = (event.clientY - bounds.top - bounds.height / 2) / radius;
    const distance = Math.hypot(dx, dy);
    const limit = Math.max(1, distance);
    const pressure = Math.max(0, (Math.min(1, distance) - 0.14) / 0.86);
    const strength = distance ? pressure / distance : 0;
    pose.current.analog.steering = -dx * strength;
    pose.current.analog.throttle = -dy * strength;
    surface.style.setProperty("--stick-x", `${(dx * radius) / limit}px`);
    surface.style.setProperty("--stick-y", `${(dy * radius) / limit}px`);
    refresh.current?.();
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (
      !roaming ||
      overlay !== null ||
      themesOpen ||
      event.target !== event.currentTarget ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey
    )
      return;
    const key = event.key.toLowerCase();
    if (pose.current.sprint) {
      if (key === " ") {
        event.preventDefault();
        if (!event.repeat) shift();
      }
      return;
    }
    if (pose.current.vehicle === "jet" && key === "r") {
      event.preventDefault();
      if (!event.repeat) flyManually();
      return;
    }
    if (
      key === "shift" &&
      !event.repeat &&
      pose.current.vehicle === "helicopter" &&
      pose.current.flight?.phase === "parked"
    )
      flyManually();
    if (pose.current.flight && (key === " " || key === "g" || key === "l")) {
      event.preventDefault();
      if (!event.repeat) {
        if (key === " ") takeOff();
        if (key === "g") disembark();
        if (key === "l") land();
      }
      return;
    }
    if (
      pose.current.parked &&
      !pose.current.flight &&
      (key === "g" || key === "e" || key === "enter")
    ) {
      const kind = nearbyAircraft(pose.current);
      if (kind) {
        event.preventDefault();
        if (!event.repeat) approachAircraft(kind);
        return;
      }
    }
    if ((key === " " || key === "g") && pose.current.vehicle === "rover") {
      event.preventDefault();
      if (!event.repeat) {
        if (key === "g") toggleWalking();
        else jump();
      }
      return;
    }
    const direction = WORLD_KEYS[key];
    if (direction) {
      event.preventDefault();
      finishGuide(pose.current);
      setFramedExhibit(null);

      pose.current.keys.set(key, direction);
      refresh.current?.();
      return;
    }
    if ((key === "e" || key === "enter") && !event.repeat) {
      if (framedExhibit && monitor) {
        event.preventDefault();
        router.push(monitor.stop.href);
      } else if (nearbyDock(pose.current)) {
        event.preventDefault();
        changeVehicleAtDock();
      } else if (pose.current.vehicle === "rover") {
        const exhibit = nearbyWorldExhibit(pose.current.x, pose.current.z);
        if (exhibit) {
          event.preventDefault();
          frameExhibit(exhibit.stop.id);
          return;
        }
        const id = nearbyWorldStop(
          pose.current.x,
          pose.current.z,
          theme.id === "night",
        );
        if (id) {
          event.preventDefault();
          openNearby(id);
        }
      }
    }
  }

  const onWorldShortcut = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (garageOpen || !isShortcut(event)) return;
    const key = event.key.toLowerCase();
    if (
      ending &&
      !overlay &&
      !themesOpen &&
      ["w", "a", "s", "d", "arrowdown", "arrowleft", "arrowright"].includes(key)
    ) {
      event.preventDefault();
      takeWheel();
      pose.current.keys.set(key, WORLD_KEYS[key]);
    } else if (key === "b" && (roaming || overlay)) {
      event.preventDefault();
      if (roaming) exit();
      else closeWorldOverlay();
    } else if (key === "m") {
      event.preventDefault();
      openWorldOverlay("places");
    } else if (key === "c" && roaming && !overlay && !active) {
      event.preventDefault();
      cycleCamera();
    } else if (key === "escape" && !themesOpen && (overlay || roaming)) {
      event.preventDefault();
      if (overlay) closeWorldOverlay();
      else if (active) resume();
      else if (framedExhibit) frameExhibit(null);
      else exit();
    }
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: The effect event reads the current tour, sound and overlay state.
  useEffect(() => {
    const listen = (event: globalThis.KeyboardEvent) => onWorldShortcut(event);
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, []);

  return (
    <section
      aria-labelledby="landing-title"
      className={styles.hero}
      data-touring={touring}
      data-ending={ending && !browsing}
      data-browsing={browsing}
      data-roaming={roaming}
      data-starting={starting}
      data-world-theme={theme.id}
      id="world"
      ref={hero}
    >
      <div
        className={styles.stage}
        data-phase={ending ? "End cloud" : (chapter?.label ?? "Intro")}
        ref={stage}
      >
        {unavailable && <WorldLaunch />}
        {starting && (
          <output className={styles.loadingDrive}>Loading the drive…</output>
        )}
        {garageOpen && (
          <GaragePicker
            vehicleSpec={vehicleSpec}
            onChange={setVehicleSpec}
            onSave={() => leaveGarage(true)}
            onCancel={() => leaveGarage(false)}
          />
        )}
        <div
          className={styles.copy}
          data-compact={Boolean(chapter || selected || roaming || ending)}
        >
          {!(chapter || selected || roaming || ending) && (
            <p className={styles.byline}>Software developer</p>
          )}
          <h1
            id="landing-title"
            className={
              chapter || selected || roaming || ending ? "sr-only" : undefined
            }
            tabIndex={-1}
          >
            akxost
          </h1>
          {!chapter && !selected && !roaming && !ending && (
            <>
              <p className={styles.lede}>
                {unavailable ? (
                  <output>
                    3D driving is unavailable on this device. You can still
                    explore the stops on the map.
                  </output>
                ) : (
                  "A drive through how I build apps for web, desktop and mobile."
                )}
              </p>
              <div className={styles.actions}>
                {unavailable ? (
                  <button
                    type="button"
                    className={styles.primary}
                    onClick={() => openWorldOverlay("places")}
                  >
                    Open map <MapIcon aria-hidden="true" size={16} />
                  </button>
                ) : enabled ? (
                  <ScrollArrowLink
                    className={styles.primary}
                    href="#world-first-stop"
                  >
                    Scroll to get in
                  </ScrollArrowLink>
                ) : (
                  <button
                    type="button"
                    className={styles.primary}
                    onClick={() => setMotionOptIn(true)}
                  >
                    Enable the 3D tour
                  </button>
                )}
                {live && (
                  <button
                    type="button"
                    className={styles.freeDrive}
                    onClick={() => startExploring(undefined, GARAGE_ARRIVAL)}
                  >
                    Free drive
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {chapter && (
          <div className={styles.chapter} key={chapter.id}>
            <p className={styles.stageLabel}>How I build</p>
            <h2>{chapter.label}</h2>
            <p className={styles.stageDescription}>{chapter.line}</p>
            {chapter.id === "scope" && (
              <div className={styles.handoff}>
                <button
                  type="button"
                  className={styles.driveButton}
                  onClick={() => startExploring()}
                >
                  Drive the car
                </button>
                <span className={styles.keyboardInstructions}>
                  <Kbd>W</Kbd> <Kbd>A</Kbd> <Kbd>S</Kbd> <Kbd>D</Kbd> or arrow
                  keys to drive.
                </span>
                <span className={styles.touchInstructions}>
                  Drag the joystick to drive.
                </span>
              </div>
            )}
            {chapter.place && (
              <Link className={styles.proof} href={chapter.place.href}>
                {chapter.place.proof}{" "}
                <ArrowUpRight aria-hidden="true" size={16} />
                {"preview" in chapter && (
                  <span className="sr-only">. {chapter.preview.alt}</span>
                )}
              </Link>
            )}
          </div>
        )}

        {selected && !browsing && (
          <div className={styles.story} data-lenis-prevent>
            {selected.id === "arcade" ? (
              <div className={styles.arcadeToolbar}>
                <p className={styles.stageLabel}>Arcade</p>
                <button
                  className={styles.clearPlace}
                  type="button"
                  onClick={resume}
                >
                  <X aria-hidden="true" size={14} />{" "}
                  {roaming ? "Back to driving" : "Close"}
                </button>
              </div>
            ) : (
              <p className={styles.stageLabel}>{selected.name}</p>
            )}
            <h2 ref={storyHeading} tabIndex={-1}>
              {selected.title}
            </h2>
            {selected.id !== "arcade" && (
              <p className={styles.stageDescription}>{selected.description}</p>
            )}
            {selected.id === "arcade" ? (
              <WorldArcade />
            ) : "game" in selected ? (
              <WorldGame game={selected.game} />
            ) : (
              <Link className={styles.proof} href={selected.href}>
                {selected.id === "contact"
                  ? selected.proof
                  : `See ${selected.proof}`}
                <ArrowUpRight aria-hidden="true" size={17} />
              </Link>
            )}
            {roaming && selectedExhibit && (
              <button
                className={styles.clearPlace}
                type="button"
                onClick={() => frameExhibit(selectedExhibit.stop.id)}
              >
                View monitor
              </button>
            )}
            {selected.id !== "arcade" && (
              <button
                className={styles.clearPlace}
                onClick={resume}
                type="button"
              >
                {roaming ? "Back to exploring" : "Close"}
              </button>
            )}
          </div>
        )}

        <section
          aria-label="Interactive software development world"
          aria-describedby={
            roaming && !selected && !browsing ? "world-instructions" : undefined
          }
          data-lenis-prevent={roaming ? "" : undefined}
          className={styles.map}
          data-ready={live}
          inert={browsing || garageOpen}
          ref={map}
          tabIndex={roaming && !browsing ? 0 : undefined}
          onKeyDown={onKeyDown}
          onBlur={(event) => {
            if (
              event.relatedTarget instanceof Element &&
              event.relatedTarget.closest("[data-world-companion]")
            ) {
              pose.current.keys.clear();
              releaseJoystick();
              return;
            }
            if (!event.currentTarget.contains(event.relatedTarget))
              stopMotion();
          }}
        >
          <div className={styles.poster} aria-hidden="true" />
          {showScene && (
            <div
              className={styles.scene}
              data-world-cursor={
                roaming && !browsing && !framedExhibit ? "orbit" : undefined
              }
              onPointerDown={(event) => {
                if (
                  !roaming ||
                  browsing ||
                  drag.current !== null ||
                  event.button !== 0
                )
                  return;
                map.current?.focus({ preventScroll: true });
                if (framedExhibit) return;
                drag.current = {
                  id: event.pointerId,
                  x: event.clientX,
                  y: event.clientY,
                };
              }}
              onPointerMove={(event) => {
                const gesture = drag.current;
                if (!roaming || !gesture || gesture.id !== event.pointerId)
                  return;
                const x = event.clientX - gesture.x;
                const y = event.clientY - gesture.y;
                if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
                  if (Math.hypot(x, y) < 4) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                }
                pose.current.orbit -= x * 0.009;
                pose.current.pitch = Math.min(
                  1.19,
                  Math.max(0.085, pose.current.pitch + y * 0.007),
                );
                gesture.x = event.clientX;
                gesture.y = event.clientY;
                refresh.current?.();
              }}
              onPointerUp={() => {
                drag.current = null;
              }}
              onPointerCancel={() => {
                drag.current = null;
              }}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
              onPointerLeave={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId))
                  drag.current = null;
              }}
            >
              <WorldBoundary onUnavailable={onUnavailable}>
                <DeveloperWorld
                  vehicleSpec={vehicleSpec}
                  roaming={roaming}
                  garageOpen={garageOpen}
                  connect={connect}
                  arcade={arcade}
                  onArcadeTile={chooseArcadeTile}
                  theme={theme}
                  checkpoint={checkpoint}
                  sprintActive={sprinting}
                  activeExhibit={roaming ? monitor?.stop.id : chapter?.id}
                  framedExhibit={roaming ? framedExhibit : null}
                  onNearby={setNearby}
                  onPosition={recordPosition}
                  onUnavailable={onUnavailable}
                  onSelect={openNearby}
                  onProject={router.push}
                  pose={pose}
                />
              </WorldBoundary>
            </div>
          )}
          {roaming && !selected && !browsing && !garageOpen && (
            <>
              <div
                className={styles.mapTools}
                data-arcade={inArcade}
                data-framed={Boolean(framedExhibit)}
                data-zoom-open={zoomOpen}
              >
                <WorldMinimap
                  parked={piloting ? null : parked}
                  position={position}
                  checkpoint={checkpoint}
                  theme={theme}
                  visited={visited}
                  vehicle={vehicle}
                  onExpand={() => openWorldOverlay("places")}
                />
                <label className={styles.zoomControl} id="world-camera-zoom">
                  <span>
                    Zoom <output>{zoom}%</output>
                  </span>
                  <input
                    aria-label="Camera zoom"
                    aria-valuetext={`${zoom}%`}
                    min={55}
                    max={150}
                    step={1}
                    type="range"
                    value={zoom}
                    onChange={(event) =>
                      changeZoom(Number(event.currentTarget.value))
                    }
                  />
                </label>
                <button
                  aria-keyshortcuts="C"
                  aria-label={`Change camera. Current view: ${CAMERA_VIEWS.find(({ id }) => id === cameraView)?.label}`}
                  className={styles.cameraControl}
                  onClick={cycleCamera}
                  type="button"
                >
                  <Camera aria-hidden="true" size={15} />
                  <span>
                    {CAMERA_VIEWS.find(({ id }) => id === cameraView)?.label}
                  </span>
                  <Kbd className={styles.keyboardInstructions}>C</Kbd>
                </button>
                <button
                  aria-controls="world-camera-zoom"
                  aria-expanded={zoomOpen}
                  className={styles.zoomToggle}
                  onClick={() => setZoomOpen((open) => !open)}
                  type="button"
                >
                  <SlidersHorizontal aria-hidden="true" size={15} /> Zoom
                </button>
              </div>
              <p
                className={
                  hasDriven ||
                  sprinting ||
                  atAirport ||
                  fieldPilot ||
                  piloting ||
                  checkpoint !== null
                    ? "sr-only"
                    : styles.instructions
                }
                id="world-instructions"
              >
                {piloting ? (
                  "Hold Shift to lift off in the helicopter. For the airplane, press R to taxi, then hold W and Shift to take off. Use W and S to change speed, A and D to turn, Shift to climb and F to descend. Hover over clear land or line up with the runway and hold F to land. G to get out. Space for assisted takeoff or L to return to the airport."
                ) : fieldPilot ? (
                  "Walk with WASD or the joystick. Follow the arrow back to your helicopter and press G or tap Board."
                ) : atAirport ? (
                  parked ? (
                    "Use the joystick or WASD to walk up to either aircraft, then press G or tap Board."
                  ) : (
                    "Press G or tap Get out to fly, then walk up to an aircraft."
                  )
                ) : (
                  <>
                    <span className={styles.keyboardInstructions}>
                      <Kbd>W</Kbd> <Kbd>A</Kbd> <Kbd>S</Kbd> <Kbd>D</Kbd> or
                      arrow keys to drive. Drag to look around. <Kbd>C</Kbd>{" "}
                      changes camera. Jump again while steering to flip. Hold{" "}
                      <Kbd>S</Kbd> and boost in the air to climb.
                    </span>
                    <span className={styles.touchInstructions}>
                      Drag the joystick to drive. Swipe the scene to look
                      around.
                    </span>
                  </>
                )}
              </p>
              {!framedExhibit && (checkpoint !== null || lastTime !== null) && (
                <div className={styles.raceHud}>
                  <span aria-live="polite">
                    {checkpoint === null
                      ? `Finished in ${raceTime(lastTime ?? 0)}`
                      : `Windward rally · ${checkpoint}/${WINDWARD_COURSE.checkpoints.length}`}
                    {bestTime !== null && (
                      <small>Best {raceTime(bestTime)}</small>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (checkpoint === null) startRace();
                      else {
                        cancelRace();
                        map.current?.focus({ preventScroll: true });
                      }
                    }}
                  >
                    {checkpoint === null ? "Run again" : "End rally"}
                  </button>
                </div>
              )}
              {inArcade && !framedExhibit && (
                <output className={styles.arcadeStatus}>
                  <strong>
                    {arcade.active === "circuit"
                      ? "Circuit Run"
                      : arcade.active === "pulse"
                        ? "Pulse Sequence"
                        : "Arcade"}
                  </strong>
                  <span>{arcadeStatus}</span>
                </output>
              )}
              {atAirport && parked && !framedExhibit && (
                <ApronControls
                  position={position}
                  onApproach={approachAircraft}
                />
              )}
              {piloting && (
                <FlightControls
                  kind={vehicle}
                  position={position}
                  launch={takeOff}
                  manual={flyManually}
                  land={land}
                  leave={disembark}
                  hold={holdAction}
                  release={releaseAction}
                  tap={tapDirection}
                />
              )}
              {sprinting ? (
                <DragHud
                  pose={pose}
                  shift={shift}
                  replay={startDrag}
                  quit={() => startExploring(undefined, RALLY_ARRIVAL)}
                  cue={playCue}
                />
              ) : (
                !framedExhibit &&
                vehicle === "rover" &&
                (!inArcade || fieldPilot) && (
                  <>
                    {trickLabel && checkpoint === null && (
                      <output className={motors.points}>
                        {trickLabel} · {points} pts
                      </output>
                    )}
                    {!parked &&
                      Math.abs(position.speed) < 0.4 &&
                      Math.hypot(position.x, position.z - STRIP.start) < 1.8 &&
                      checkpoint === null && (
                        <button
                          className={motors.start}
                          type="button"
                          onClick={startDrag}
                        >
                          <Flag size={15} aria-hidden="true" /> Drag race
                        </button>
                      )}
                    <div className={motors.inputs} data-walking={!!parked}>
                      {!parked && (
                        <button
                          type="button"
                          aria-keyshortcuts="Space"
                          onPointerDown={(event) => {
                            event.preventDefault();
                            jump();
                            map.current?.focus({ preventScroll: true });
                          }}
                          onClick={(event) => {
                            if (event.detail === 0) jump();
                          }}
                        >
                          Jump <Kbd>Space</Kbd>
                        </button>
                      )}
                      {(["brake", "boost"] as const).map((action) =>
                        parked && action === "brake" ? null : (
                          <button
                            key={action}
                            type="button"
                            aria-keyshortcuts={
                              action === "brake" ? "F" : "Shift"
                            }
                            onPointerDown={(event) => holdAction(event, action)}
                            onLostPointerCapture={releaseAction}
                            onClick={(event) => {
                              if (event.detail === 0) tapDirection(action);
                            }}
                          >
                            {action === "brake"
                              ? "Drift"
                              : parked
                                ? "Run"
                                : "Boost"}
                            <Kbd>{action === "brake" ? "F" : "Shift"}</Kbd>
                            {action === "boost" && !parked && (
                              <span
                                className={motors.gauge}
                                style={{ width: `${boost}%` }}
                              />
                            )}
                          </button>
                        ),
                      )}
                      {checkpoint === null &&
                        (!parked || closeToCar(position, parked)) && (
                          <button
                            type="button"
                            onClick={toggleWalking}
                            aria-keyshortcuts={
                              parked && nearbyAircraft(position)
                                ? undefined
                                : "G"
                            }
                          >
                            {parked
                              ? atAirport
                                ? "Get in car"
                                : "Get in"
                              : atAirport
                                ? "Get out to fly"
                                : "Get out"}{" "}
                            {(!parked || !nearbyAircraft(position)) && (
                              <Kbd>G</Kbd>
                            )}
                          </button>
                        )}
                      {fieldPilot &&
                      nearbyAircraft(position) === "helicopter" ? (
                        <button
                          type="button"
                          aria-keyshortcuts="G"
                          onClick={() => approachAircraft("helicopter")}
                        >
                          Board helicopter <Kbd>G</Kbd>
                        </button>
                      ) : (
                        returnTo &&
                        !closeToCar(position, parked) && (
                          <span>
                            <ArrowUp
                              aria-label={
                                fieldPilot
                                  ? "Direction to parked helicopter"
                                  : "Direction to parked car"
                              }
                              size={14}
                              style={{
                                transform: `rotate(${position.yaw - Math.atan2(returnTo.x - position.x, returnTo.z - position.z)}rad)`,
                              }}
                            />
                            {fieldPilot ? "Heli" : "Car"} ·{" "}
                            {Math.ceil(
                              Math.hypot(
                                position.x - returnTo.x,
                                position.z - returnTo.z,
                              ),
                            )}{" "}
                            m
                          </span>
                        )
                      )}
                    </div>
                  </>
                )
              )}
              <div
                className={styles.nearby}
                data-actions={
                  !framedExhibit && vehicle === "rover" && !inArcade
                }
                hidden={sprinting || piloting}
              >
                <p aria-live="polite" className="sr-only">
                  {dock && !framedExhibit
                    ? `Near ${dock.name}`
                    : monitor
                      ? `Near the ${monitor.stop.proof} monitor`
                      : closest
                        ? `Near ${closest.name}`
                        : ""}
                </p>
                {dock && !framedExhibit ? (
                  <button
                    className={styles.nearbyButton}
                    type="button"
                    onClick={changeVehicleAtDock}
                  >
                    <Anchor aria-hidden="true" size={16} />
                    {vehicle === "ship" ? "Dock and drive" : "Board ship"}
                  </button>
                ) : monitor ? (
                  <div className={styles.monitorActions}>
                    <button
                      className={styles.nearbyButton}
                      type="button"
                      onClick={() =>
                        frameExhibit(framedExhibit ? null : monitor.stop.id)
                      }
                    >
                      <Focus aria-hidden="true" size={16} />
                      {framedExhibit
                        ? "Back to driving"
                        : `View ${monitor.stop.proof}`}
                    </button>
                    {framedExhibit && (
                      <Link
                        className={styles.monitorLink}
                        href={monitor.stop.href}
                      >
                        Open project
                      </Link>
                    )}
                  </div>
                ) : (
                  closest && (
                    <button
                      className={styles.nearbyButton}
                      data-find={!("map" in closest)}
                      onClick={() => openNearby(closest.id)}
                      type="button"
                    >
                      <LocateFixed aria-hidden="true" size={16} />
                      {closest.id === "arcade"
                        ? "Go to the"
                        : "nightOnly" in closest
                          ? "Discover"
                          : "game" in closest
                            ? "Play"
                            : "map" in closest
                              ? "Open"
                              : "Read"}{" "}
                      {closest.name}
                    </button>
                  )
                )}
              </div>
              {showMovement && (
                <div
                  aria-hidden="true"
                  className={styles.joystick}
                  ref={joystick}
                  onPointerDown={(event) => {
                    if (event.button !== 0 || joystickPointer.current !== null)
                      return;
                    event.preventDefault();
                    map.current?.focus({ preventScroll: true });
                    joystickPointer.current = event.pointerId;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    event.currentTarget.dataset.engaged = "true";
                    moveJoystick(event);
                  }}
                  onPointerMove={moveJoystick}
                  onLostPointerCapture={(event) => {
                    if (joystickPointer.current === event.pointerId)
                      releaseJoystick();
                  }}
                >
                  <ArrowUp className={styles.stickForward} size={14} />
                  <span className={styles.stickKnob} />
                </div>
              )}
              <fieldset className={styles.directionPad} hidden={!showMovement}>
                <legend className="sr-only">
                  {piloting
                    ? "Fly"
                    : parked
                      ? "Walk"
                      : vehicle === "rover"
                        ? "Drive the car"
                        : "Steer the ship"}
                </legend>
                {DIRECTIONS.map(({ id, label, Icon }) => (
                  <button
                    aria-label={parked ? `Walk ${id}` : label}
                    className={styles.direction}
                    data-direction={id}
                    key={id}
                    type="button"
                    onPointerDown={(event) => {
                      if (event.button !== 0) return;
                      setFramedExhibit(null);
                      event.preventDefault();
                      map.current?.focus({ preventScroll: true });
                      event.currentTarget.setPointerCapture(event.pointerId);
                      pose.current.keys.set(`pad:${event.pointerId}`, id);
                      refresh.current?.();
                    }}
                    onPointerUp={(event) =>
                      pose.current.keys.delete(`pad:${event.pointerId}`)
                    }
                    onPointerCancel={(event) =>
                      pose.current.keys.delete(`pad:${event.pointerId}`)
                    }
                    onLostPointerCapture={(event) =>
                      pose.current.keys.delete(`pad:${event.pointerId}`)
                    }
                    onClick={(event) => {
                      if (event.detail === 0) tapDirection(id);
                    }}
                  >
                    <Icon aria-hidden="true" size={19} />
                  </button>
                ))}
              </fieldset>
            </>
          )}
        </section>

        <WorldCompanion
          visible={
            live &&
            !starting &&
            !ending &&
            !selected &&
            !browsing &&
            !garageOpen &&
            !themesOpen &&
            !framedExhibit &&
            !sprinting &&
            checkpoint === null &&
            vehicle === "rover"
          }
          onFoot={!!parked || (touring && approachingCar)}
          roaming={roaming}
          onCommand={askDriver}
          returnToGame={() => map.current?.focus({ preventScroll: true })}
        />

        {touring && !browsing && (
          <WorldEnd
            active={ending}
            back={backToTop}
            explore={takeWheel}
            openMap={() => openWorldOverlay("places")}
            exploreButton={endExplore}
            sound={sound}
          />
        )}

        {browsing && (
          <WorldPlaces
            parked={piloting ? null : parked}
            places={directory}
            position={position}
            roaming={roaming}
            checkpoint={checkpoint}
            theme={theme}
            visited={visited}
            vehicle={vehicle}
            live={live}
            onTravel={travelToPlace}
            onClose={closeWorldOverlay}
          />
        )}

        <div
          className={styles.controls}
          hidden={garageOpen || (ending && !browsing)}
        >
          {touring && (
            <span className={styles.track} aria-hidden="true">
              <i />
            </span>
          )}
          <div className={styles.tourActions}>
            {roaming && (
              <button
                className={styles.exploreControl}
                aria-keyshortcuts="B"
                onClick={exit}
                type="button"
              >
                <MapPinned aria-hidden="true" size={16} /> Tour
                <Kbd className={styles.keyboardInstructions} aria-hidden="true">
                  B
                </Kbd>
              </button>
            )}
            <button
              className={styles.soundControl}
              type="button"
              aria-keyshortcuts="N"
              aria-label={
                sound.soundOn ? "Mute sound and music" : "Play sound and music"
              }
              title={
                sound.unavailable
                  ? "Sound unavailable"
                  : sound.soundOn
                    ? "Mute sound and music"
                    : "Play sound and music"
              }
              aria-pressed={sound.soundOn}
              disabled={sound.unavailable}
              onClick={() => void sound.toggleSound()}
            >
              {sound.soundOn ? (
                <Volume2 aria-hidden="true" size={18} />
              ) : (
                <VolumeX aria-hidden="true" size={18} />
              )}
              <span>Sound</span>
              <Kbd className={styles.keyboardInstructions} aria-hidden="true">
                N
              </Kbd>
            </button>
            <button
              className={styles.worldControl}
              type="button"
              aria-expanded={themesOpen}
              aria-controls="studio-themes"
              onClick={(event) => openThemes(event.currentTarget)}
            >
              <SunMoon aria-hidden="true" size={16} /> Themes
              <Kbd
                className={styles.keyboardInstructions}
                aria-hidden="true"
                title="T cycles through themes"
              >
                T
              </Kbd>
            </button>
            <button
              ref={placesTrigger}
              className={styles.worldControl}
              type="button"
              aria-keyshortcuts="M"
              aria-expanded={browsing}
              aria-controls="world-places"
              onClick={() => openWorldOverlay("places")}
            >
              <MapIcon aria-hidden="true" size={16} /> Map
              <Kbd className={styles.keyboardInstructions} aria-hidden="true">
                M
              </Kbd>
            </button>
          </div>
        </div>
      </div>
      <span id="arcade" className={styles.arcadeAnchor} aria-hidden="true" />
      {touring && (
        <span
          id="world-first-stop"
          className={styles.jumpAnchor}
          aria-hidden="true"
        />
      )}
    </section>
  );
}
