"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PHASES } from "./content";
import { ExampleProduct } from "./example-product";
import { Sky } from "./sky";
import styles from "./studio.module.css";

gsap.registerPlugin(ScrollTrigger);

const LAST = PHASES.length - 1;
const EASE = [0.23, 1, 0.32, 1] as const;

/** One unit per phase. Each phase settles before the next one starts. */
function productTimeline(compact: boolean) {
  const show = { autoAlpha: 1, x: 0, y: 0, scale: 1 };
  return gsap
    .timeline({ paused: true, defaults: { ease: "power2.out" } })
    .fromTo(
      "[data-part='answer']",
      { autoAlpha: 0, y: 18 },
      { ...show, stagger: 0.16, duration: 0.24 },
      0.1,
    )
    .to("[data-part='note']", { autoAlpha: 1, duration: 0.1 }, 0)
    .to(
      "[data-part='brief']",
      { autoAlpha: 0, y: -46, duration: 0.24, ease: "power2.in" },
      0.86,
    )
    .fromTo(
      "[data-part='phone']",
      { autoAlpha: 0, y: 120, xPercent: 0 },
      { autoAlpha: 1, y: 0, duration: 0.34 },
      1,
    )
    .fromTo(
      "[data-part='wire']",
      { scaleX: 0 },
      { scaleX: 1, stagger: 0.035, duration: 0.18 },
      1.12,
    )
    .fromTo(
      "[data-part='screen']",
      { clipPath: "inset(0% 0% 100% 0%)" },
      { clipPath: "inset(0% 0% 0% 0%)", duration: 0.36, ease: "none" },
      1.46,
    )
    .to(
      "[data-part='phone']",
      { xPercent: compact ? -45 : -72, duration: 0.3, ease: "power2.inOut" },
      1.94,
    )
    .fromTo(
      "[data-part='kitchen']",
      { autoAlpha: 0, x: 70 },
      { ...show, duration: 0.3 },
      2.06,
    )
    .fromTo(
      "[data-part='order']",
      { autoAlpha: 0, y: 14 },
      { ...show, stagger: 0.1, duration: 0.18 },
      2.24,
    )
    .fromTo(
      "[data-part='check']",
      { autoAlpha: 0, scale: 0.4 },
      { ...show, stagger: 0.1, duration: 0.16, ease: "back.out(2)" },
      2.46,
    )
    .to(
      "[data-part='kitchen']",
      { autoAlpha: 0, x: 60, duration: 0.2, ease: "power2.in" },
      2.88,
    )
    .to(
      "[data-part='phone']",
      { xPercent: compact ? -45 : 0, duration: 0.32, ease: "power2.inOut" },
      2.96,
    )
    .fromTo(
      "[data-part='channel-left']",
      { autoAlpha: 0, x: 90 },
      { ...show, stagger: 0.12, duration: 0.3 },
      3.14,
    )
    .fromTo(
      "[data-part='channel-right']",
      { autoAlpha: 0, x: -90 },
      { ...show, stagger: 0.12, duration: 0.3 },
      3.2,
    )
    .fromTo(
      "[data-part='growth']",
      { scaleY: 0.06 },
      { scaleY: 1, stagger: 0.04, duration: 0.3 },
      3.4,
    )
    .to({}, { duration: 0.1 }, 3.9);
}

export function Launch() {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const dawn = useRef(0);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const media = gsap.matchMedia(root);
    media.add(
      {
        scrub: "(prefers-reduced-motion: no-preference)",
        still: "(prefers-reduced-motion: reduce)",
        compact: "(max-width: 600px)",
      },
      (context) => {
        const story = productTimeline(Boolean(context.conditions?.compact));
        timeline.current = story;

        if (!context.conditions?.scrub) {
          story.time(0.8);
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
            dawn.current = progress;
            root.current?.toggleAttribute("data-risen", progress > 0.925);
            setPhase(Math.min(LAST, Math.floor(progress * PHASES.length)));
            bars.current.forEach((bar, index) => {
              const filled = progress * PHASES.length - index;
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
    return () => media.revert();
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
    const at = (index + 0.72) / PHASES.length;
    window.scrollTo({
      top: scroll.start + (scroll.end - scroll.start) * at,
      behavior: "smooth",
    });
  }

  const current = PHASES[phase];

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
          <a href="#work" className={styles.secondary}>
            See products we launched
          </a>
        </div>
      </section>

      <div className={styles.track} ref={track}>
        <section className={styles.pinned} aria-label="How a product gets made">
          <div className={styles.stage}>
            <div className={styles.stageBody}>
              <div className={styles.stageCopy} aria-live="polite">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={current.name}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.24, ease: EASE }}
                  >
                    <h2>{current.title}</h2>
                    <p>{current.text}</p>
                    <p className={styles.result}>
                      <Check size={18} aria-hidden="true" />
                      {current.result}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
              <ExampleProduct />
            </div>
            <ol className={styles.phases}>
              {PHASES.map(({ name }, index) => (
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
