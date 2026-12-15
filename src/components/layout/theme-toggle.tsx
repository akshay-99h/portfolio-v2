"use client";

import { ArrowLeft, Check, Clock, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useStudioSettings } from "@/components/providers/studio-settings-provider";
import { Kbd } from "@/components/ui/kbd";
import { WORLD_THEMES } from "@/lib/data/world-themes";
import styles from "./header.module.css";

export function ThemeSelection() {
  const {
    themesOpen,
    themesHavePreviousPanel,
    closeThemes,
    worldTheme,
    worldThemeOverride,
    chooseWorldTheme,
    sound,
  } = useStudioSettings();
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    if (themesOpen) panel.current?.focus({ preventScroll: true });
  }, [themesOpen]);

  if (!themesOpen) return null;

  return (
    <section
      aria-labelledby="studio-themes-title"
      id="studio-themes"
      className={styles.settings}
      data-lenis-prevent
      ref={panel}
      tabIndex={-1}
    >
      <div className={styles.settingsHeader}>
        <h2 id="studio-themes-title">Themes</h2>
        <button
          type="button"
          className={themesHavePreviousPanel ? styles.settingsBack : undefined}
          aria-label={
            themesHavePreviousPanel ? "Back to navigation" : "Close themes"
          }
          onClick={() => closeThemes()}
        >
          {themesHavePreviousPanel ? (
            <>
              <ArrowLeft size={16} aria-hidden="true" /> Back
            </>
          ) : (
            <X size={18} aria-hidden="true" />
          )}
        </button>
      </div>
      <ul className={styles.themeChoices}>
        <li>
          <button
            type="button"
            aria-pressed={!worldThemeOverride}
            onClick={() => chooseWorldTheme(null)}
          >
            <Clock size={17} aria-hidden="true" /> Automatic
            {!worldThemeOverride && <span>{worldTheme.label}</span>}
          </button>
        </li>
        {WORLD_THEMES.map((preset) => (
          <li key={preset.id}>
            <button
              type="button"
              aria-pressed={worldThemeOverride?.id === preset.id}
              onClick={() => chooseWorldTheme(preset)}
            >
              <i aria-hidden="true" style={{ background: preset.ground }} />
              {preset.label}
              {worldThemeOverride?.id === preset.id && (
                <Check size={16} aria-hidden="true" />
              )}
            </button>
          </li>
        ))}
      </ul>
      <p className={styles.themeHint}>
        <Kbd aria-hidden="true">T</Kbd> Cycle through themes
      </p>
      <div className={styles.settingsShortcuts}>
        <button
          type="button"
          aria-pressed={sound.soundOn}
          aria-keyshortcuts="N"
          disabled={sound.unavailable}
          onClick={() => void sound.toggleSound()}
        >
          {sound.soundOn ? (
            <Volume2 size={16} aria-hidden="true" />
          ) : (
            <VolumeX size={16} aria-hidden="true" />
          )}
          Sound <Kbd aria-hidden="true">N</Kbd>
        </button>
        <Link
          href="/world#world-map"
          onClick={() => closeThemes(false)}
          aria-keyshortcuts="M"
        >
          World map <Kbd aria-hidden="true">M</Kbd>
        </Link>
        <Link
          href="/world#world-first-stop"
          onClick={() => closeThemes(false)}
          aria-keyshortcuts="B"
        >
          Tour <Kbd aria-hidden="true">B</Kbd>
        </Link>
      </div>
    </section>
  );
}
