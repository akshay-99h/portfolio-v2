"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useEffectEvent,
  useState,
} from "react";
import { useWorldAudio } from "@/components/sections/world-audio";
import {
  DEFAULT_WORLD_THEME,
  scheduledWorldTheme,
  WORLD_THEMES,
  type WorldTheme,
} from "@/lib/data/world-themes";

const WORLD_THEME_KEY = "akxost-world-theme";

type StudioSettings = {
  themesOpen: boolean;
  themesHavePreviousPanel: boolean;
  openThemes: (trigger: HTMLElement, restorePanel?: () => void) => void;
  closeThemes: (restoreFocus?: boolean) => void;
  worldTheme: WorldTheme;
  worldThemeOverride: WorldTheme | null;
  chooseWorldTheme: (theme: WorldTheme | null) => void;
  sound: ReturnType<typeof useWorldAudio>;
};

const SettingsContext = createContext<StudioSettings | null>(null);

export function isShortcut(event: KeyboardEvent) {
  return (
    !(
      event.target instanceof Element && event.target.closest("dialog[open]")
    ) &&
    !event.defaultPrevented &&
    !event.repeat &&
    !event.isComposing &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !(
      event.target instanceof Element &&
      event.target.closest(
        "input, textarea, select, [contenteditable]:not([contenteditable='false'])",
      )
    )
  );
}

export function StudioSettingsProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme: scheme, setTheme } = useTheme();
  const [ready, setReady] = useState(false);
  const [themesPanel, setThemesPanel] = useState<{
    route: string;
    trigger: HTMLElement;
    restorePanel?: () => void;
  } | null>(null);
  const [scheduled, setScheduled] = useState<WorldTheme>(DEFAULT_WORLD_THEME);
  const [worldThemeOverride, setWorldThemeOverride] =
    useState<WorldTheme | null>(null);
  const themesOpen = themesPanel?.route === pathname;
  const worldTheme = worldThemeOverride ?? scheduled;
  const sound = useWorldAudio(worldTheme.id);

  // biome-ignore lint/correctness/useExhaustiveDependencies: A route change dismisses the previous route's panel.
  useEffect(() => setThemesPanel(null), [pathname]);

  useEffect(() => {
    function readTheme(event?: StorageEvent) {
      if (event?.key && event.key !== WORLD_THEME_KEY) return;
      try {
        const saved = localStorage.getItem(WORLD_THEME_KEY);
        setWorldThemeOverride(
          WORLD_THEMES.find(({ id }) => id === saved) ?? null,
        );
      } catch {
        // The current tab can still change the scene.
      }
    }
    readTheme();
    setScheduled(scheduledWorldTheme(new Date()));
    setReady(true);
    window.addEventListener("storage", readTheme);
    return () => window.removeEventListener("storage", readTheme);
  }, []);

  useEffect(() => {
    function update() {
      setScheduled(scheduledWorldTheme(new Date()));
    }
    const timer = window.setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.studioTheme = worldTheme.id;
    if (scheme !== worldTheme.scheme) setTheme(worldTheme.scheme);
  }, [ready, scheme, setTheme, worldTheme]);

  function closeThemes(restoreFocus = true) {
    setThemesPanel(null);
    if (!restoreFocus || !themesPanel) return;
    themesPanel.restorePanel?.();
    requestAnimationFrame(() => {
      themesPanel.trigger.focus({ preventScroll: true });
    });
  }

  function openThemes(trigger: HTMLElement, restorePanel?: () => void) {
    if (themesOpen) {
      closeThemes();
      return;
    }
    setThemesPanel({ route: pathname, trigger, restorePanel });
  }

  function chooseWorldTheme(next: WorldTheme | null) {
    setWorldThemeOverride(next);
    sound.cue("theme", (next ?? scheduled).id);
    try {
      localStorage.setItem(WORLD_THEME_KEY, next?.id ?? "auto");
    } catch {
      // Keep the choice in memory if storage is disabled.
    }
  }

  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (
      pathname === "/" ||
      pathname === "/contact" ||
      pathname.startsWith("/security") ||
      pathname.startsWith("/demos/games/") ||
      !isShortcut(event)
    )
      return;
    const key = event.key.toLowerCase();
    if (key === "t") {
      event.preventDefault();
      const index = WORLD_THEMES.indexOf(worldTheme);
      chooseWorldTheme(WORLD_THEMES[(index + 1) % WORLD_THEMES.length]);
    } else if (key === "n" && !sound.unavailable) {
      event.preventDefault();
      void sound.toggleSound();
    } else if (key === "escape" && themesOpen) {
      event.preventDefault();
      closeThemes();
    } else if (pathname !== "/world" && (key === "m" || key === "b")) {
      event.preventDefault();
      closeThemes(false);
      router.push(key === "m" ? "/world#world-map" : "/world#world-first-stop");
    }
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: Effect events read the active route and settings.
  useEffect(() => {
    const listen = (event: KeyboardEvent) => handleShortcut(event);
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        themesOpen,
        themesHavePreviousPanel: Boolean(themesPanel?.restorePanel),
        openThemes,
        closeThemes,
        worldTheme,
        worldThemeOverride,
        chooseWorldTheme,
        sound,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useStudioSettings() {
  const settings = useContext(SettingsContext);
  if (!settings) throw new Error("StudioSettingsProvider is missing");
  return settings;
}
