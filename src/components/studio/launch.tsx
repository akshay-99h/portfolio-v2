"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { STORY } from "./content";
import { Sky } from "./sky";
import { StoryBoard } from "./story-board";
import { createStoryLine } from "./story-line";
import styles from "./studio.module.css";

gsap.registerPlugin(ScrollTrigger);

const LAST = STORY.length - 1;
const EASE = [0.23, 1, 0.32, 1] as const;

/** Fills in each shape once the line has joined up, then clears the way. */
function storyTimeline(onTime: (time: number) => void) {
  const story = gsap.timeline({
    paused: true,
    defaults: { ease: "power2.out" },
    onUpdate: () => onTime(story.time()),
  });
  story.from("[data-note]", { autoAlpha: 0, duration: 0.06 }, 0);
  STORY.forEach(({ name }, index) => {
    const chapter = `[data-chapter='${name}']`;
    const start = index === 0 ? 0.6 : index + 0.36;
    story
      .fromTo(
        chapter,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.12 },
        start,
      )
      .fromTo(
        `${chapter} [data-item]`,
        { autoAlpha: 0, y: 16 },
        { autoAlpha: 1, y: 0, stagger: { amount: 0.14 }, duration: 0.12 },
        start + 0.06,
      );
    if (index < LAST)
      story.to(
        chapter,
        { autoAlpha: 0, scale: 0.94, duration: 0.09, ease: "power1.in" },
        index + 0.87,
      );
  });
  const growth = STORY.findIndex(({ name }) => name === "Growth") + 0.4;
  story
    .from(
      "[data-week]",
      {
        scaleY: 0,
        transformOrigin: "50% 100%",
        stagger: { amount: 0.1 },
        duration: 0.14,
      },
      growth,
    )
    .from(
      "[data-count]",
      { textContent: 0, snap: { textContent: 1 }, duration: 0.24 },
      growth,
    );
  return story.to({}, { duration: 0.01 }, STORY.length - 0.01);
}

export function Launch() {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const dawn = useRef(0);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!canvas.current || !board.current) return;
    const line = createStoryLine(canvas.current, board.current);
    const media = gsap.matchMedia(root);
    media.add(
      {
        scrub: "(prefers-reduced-motion: no-preference)",
        still: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const story = storyTimeline(line.draw);
        timeline.current = story;

        if (!context.conditions?.scrub) {
          story.time(0.8);
          line.draw(0.8);
          for (const bar of bars.current) gsap.set(bar, { scaleX: 1 });
          return () => {
            timeline.current = null;
          };
        }

        trigger.current = ScrollTrigger.create({
          trigger: track.current,
          start: "top top",
          end: "bottom bottom",
          animation: story,
          scrub: 0.5,
          onUpdate: ({ progress }) => {
            // Full daylight arrives before the last chapter ends.
            dawn.current = Math.min(1, progress / 0.95);
            root.current?.toggleAttribute("data-risen", progress > 0.88);
            setPhase(Math.min(LAST, Math.floor(progress * STORY.length)));
            bars.current.forEach((bar, index) => {
              const filled = progress * STORY.length - index;
              if (bar)
                bar.style.transform = `scaleX(${Math.min(1, Math.max(0, filled))})`;
            });
          },
        });
        return () => {
          timeline.current = null;
          trigger.current = null;
        };
      },
    );
    return () => {
      media.revert();
      line.stop();
    };
  }, []);

  function goTo(index: number) {
    const scroll = trigger.current;
    if (!scroll) {
      setPhase(index);
      timeline.current?.time(index + 0.8);
      dawn.current = index / LAST;
      root.current?.toggleAttribute("data-risen", index === LAST);
      return;
    }
    const at = (index + 0.74) / STORY.length;
    window.scrollTo({
      top: scroll.start + (scroll.end - scroll.start) * at,
      behavior: "smooth",
    });
  }

  const current = STORY[phase];

  return (
    <div className={styles.night} ref={root} data-night>
      <Sky dawn={dawn} />
      <section className={styles.hero} aria-labelledby="hero-title">
        <h1 id="hero-title">
          <span>
            <span>From first idea</span>
          </span>{" "}
          <span>
            <span>to first customers</span>
          </span>
        </h1>
        <p>
          AKXOST designs, builds, secures and launches products for founders.
          One team, from the first sketch to the launch campaign.
        </p>
        <div className={styles.actions}>
          <Link href="/contact" className={styles.primary}>
            Start a project
          </Link>
          <Link href="/work" className={styles.secondary}>
            See products we launched
          </Link>
        </div>
      </section>

      <div className={styles.track} ref={track}>
        <section className={styles.pinned} aria-label="How a product gets made">
          <div className={styles.hidden}>
            <h2>How an idea becomes a product people pay for</h2>
            <ol>
              {STORY.map(({ name, title, text, result }) => (
                <li key={name}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <p>What you get: {result}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className={styles.line} aria-hidden="true">
            <canvas ref={canvas} />
          </div>
          <div className={styles.stage}>
            <div className={styles.stageBody}>
              <div className={styles.stageCopy} aria-hidden="true">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={current.name}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.24, ease: EASE }}
                  >
                    <p className={styles.stageTitle}>{current.title}</p>
                    <p>{current.text}</p>
                    <p className={styles.result}>
                      <Check size={18} aria-hidden="true" />
                      {current.result}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
              <StoryBoard ref={board} />
            </div>
            <ol className={styles.phases}>
              {STORY.map(({ name }, index) => (
                <li key={name}>
                  <button
                    type="button"
                    onClick={() => goTo(index)}
                    aria-current={index === phase ? "step" : undefined}
                  >
                    <span className={styles.bar}>
                      <span
                        ref={(node) => {
                          bars.current[index] = node;
                        }}
                      />
                    </span>
                    {name}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}
