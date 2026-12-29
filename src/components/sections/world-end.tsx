import {
  ArrowUp,
  ArrowUpRight,
  Compass,
  Map as MapIcon,
  SunMoon,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import type { RefObject } from "react";
import { useStudioSettings } from "@/components/providers/studio-settings-provider";
import { Kbd } from "@/components/ui/kbd";
import styles from "./world-hero.module.css";

export function WorldEnd({
  active,
  explore,
  back,
  openMap,
  exploreButton,
  sound,
}: {
  active: boolean;
  explore: () => void;
  back: () => void;
  openMap: () => void;
  exploreButton: RefObject<HTMLButtonElement | null>;
  sound: {
    soundOn: boolean;
    unavailable: boolean;
    toggleSound: () => Promise<void>;
  };
}) {
  const { openThemes, themesOpen } = useStudioSettings();

  return (
    <div className={styles.finish}>
      <div className={styles.finishCloud} aria-hidden="true" />
      {active && (
        <section
          className={styles.finishActions}
          aria-label="End of the world tour"
        >
          <div className={styles.finishCenter}>
            <p className={styles.finishHint}>
              Keep scrolling to take the wheel
            </p>
            <button
              ref={exploreButton}
              className={styles.finishExplore}
              type="button"
              onClick={explore}
            >
              <Compass aria-hidden="true" size={21} />
              Explore freely
            </button>
            <nav className={styles.finishLinks} aria-label="Work and contact">
              <Link href="/projects">
                View work <ArrowUpRight aria-hidden="true" size={15} />
              </Link>
              <Link
                href="/contact"
                aria-label="Have a project in mind? Contact me"
              >
                Have a project in mind?{" "}
                <ArrowUpRight aria-hidden="true" size={15} />
              </Link>
            </nav>
          </div>
          <button className={styles.finishBack} type="button" onClick={back}>
            <ArrowUp aria-hidden="true" size={18} />
            Back to top
          </button>
          <div className={styles.finishTools}>
            <button
              className={styles.finishUtility}
              type="button"
              aria-label="Themes"
              aria-expanded={themesOpen}
              aria-controls="studio-themes"
              onClick={(event) => openThemes(event.currentTarget)}
            >
              <SunMoon aria-hidden="true" size={18} />
              <Kbd
                className={styles.keyboardInstructions}
                aria-hidden="true"
                title="T cycles through themes"
              >
                T
              </Kbd>
            </button>
            <button
              className={styles.finishUtility}
              type="button"
              aria-label="Open world map"
              aria-keyshortcuts="M"
              onClick={openMap}
            >
              <MapIcon aria-hidden="true" size={18} />
              <Kbd className={styles.keyboardInstructions} aria-hidden="true">
                M
              </Kbd>
            </button>
            {!sound.unavailable && (
              <button
                className={styles.finishUtility}
                type="button"
                aria-label={
                  sound.soundOn
                    ? "Mute sound and music"
                    : "Play sound and music"
                }
                aria-pressed={sound.soundOn}
                aria-keyshortcuts="N"
                onClick={() => void sound.toggleSound()}
              >
                {sound.soundOn ? (
                  <Volume2 aria-hidden="true" size={18} />
                ) : (
                  <VolumeX aria-hidden="true" size={18} />
                )}
                <Kbd className={styles.keyboardInstructions} aria-hidden="true">
                  N
                </Kbd>
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
