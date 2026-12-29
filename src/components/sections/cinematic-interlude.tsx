"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as React from "react";

import { StaticCube } from "@/components/sections/static-cube";
import { useIsMobile } from "@/lib/use-is-mobile";

gsap.registerPlugin(ScrollTrigger);

type CinematicInterludeProps = {
  /** Frame label, e.g. "Fig. 02a — Reassembly". */
  figure: string;
  /** One-line caption that breathes in at the center of the beat. */
  caption: string;
  /** Right-aligned coordinate / status line. */
  meta?: string;
  overlay?: {
    chapter: string;
    leftTitle: string;
    leftLines: readonly string[];
    rightTitle: string;
    rightLines: readonly string[];
    footer: string;
  };
};

/**
 * A full-height, empty cinematic beat. The screen pins while the page scrolls
 * through it, handing the stage entirely to the brand cube and the contour
 * background — the cube explodes and reassembles, the survey map sweeps. Only
 * a faint frame label and a single caption fade through, so the beat reads as
 * an intentional film shot rather than a blank gap.
 *
 * The cube/terrain choreography is driven elsewhere by document scroll
 * (see hero-assembly.tsx ASSEMBLY_TRACK and contour-terrain.tsx REGIONS);
 * this component owns only the pin and the sparse type that fades over it.
 */
function CinematicInterlude({
  figure,
  caption,
  meta,
  overlay,
}: CinematicInterludeProps) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  React.useLayoutEffect(() => {
    // Mobile uses a compact, self-contained beat (no pin, no WebGL cube),
    // so the desktop pin/scrub timeline is skipped entirely there.
    if (isMobile !== false) {
      return;
    }

    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) {
      return;
    }

    const q = gsap.utils.selector(stage);
    const mm = gsap.matchMedia(section);

    mm.add(
      {
        isMotion: "(prefers-reduced-motion: no-preference)",
        reduce: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const { reduce } = context.conditions as { reduce: boolean };

        // Reduced motion: hold the stage static and legible, no pin, no scrub.
        if (reduce) {
          gsap.set(q("[data-interlude-fade]"), { autoAlpha: 1 });
          return;
        }

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "+=200%",
            scrub: 0.4,
            pin: stage,
            anticipatePin: 1,
          },
        });

        // The label and caption breathe in over the first third, hold through
        // the middle (where the cube does its work), then fade as we leave.
        tl.fromTo(
          q("[data-interlude-fade]"),
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.05 },
          0.04,
        );
        tl.to({}, { duration: 0.45 }, 0.3);
        tl.to(
          q("[data-interlude-fade]"),
          { autoAlpha: 0, y: -12, duration: 0.22 },
          0.74,
        );
      },
    );

    return () => mm.revert();
  }, [isMobile]);

  // --- Mobile beat: a compact, self-contained figure. No 300vh pin (the
  // WebGL cube no longer tours on phones), so instead the static cube
  // performs its own assemble + float right inside the frame, with the same
  // sparse drafting-sheet type fading in on scroll.
  if (isMobile !== false) {
    return (
      <section aria-label={figure} className="relative px-4 py-16 sm:px-6">
        <div className="mx-auto w-full max-w-[1320px]">
          <div className="reg-tick rule-x" />
          <div className="flex items-baseline justify-between gap-x-6 pt-4">
            <p className="section-kicker rise-in">{figure}</p>
            {meta ? <p className="dim-label rise-in">{meta}</p> : null}
          </div>

          <div className="relative mt-8 grid place-items-center">
            <StaticCube
              className="h-[44vw] max-h-[280px] w-full"
              variant="interlude"
            />
            {overlay ? (
              <>
                <div className="interlude-overlay interlude-overlay--top rise-in">
                  <p className="interlude-overlay__eyebrow">
                    {overlay.chapter}
                  </p>
                </div>

                <div className="interlude-overlay interlude-overlay--left rise-in">
                  <p className="interlude-overlay__title">
                    {overlay.leftTitle}
                  </p>
                  <ul className="interlude-overlay__list">
                    {overlay.leftLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>

                <div className="interlude-overlay interlude-overlay--right rise-in">
                  <p className="interlude-overlay__title">
                    {overlay.rightTitle}
                  </p>
                  <ul className="interlude-overlay__list">
                    {overlay.rightLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              </>
            ) : null}
          </div>

          <p className="dim-label rise-in mx-auto mt-8 max-w-xs text-balance text-center">
            {caption}
          </p>
          {overlay ? (
            <p className="interlude-overlay__footer rise-in mx-auto mt-5 max-w-sm text-center">
              {overlay.footer}
            </p>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      aria-label={figure}
      className="relative h-[300vh]"
    >
      <div
        ref={stageRef}
        className="pointer-events-none flex h-screen w-full flex-col justify-between px-4 py-8 sm:px-6 sm:py-10"
      >
        <div className="mx-auto flex w-full max-w-[1320px] items-baseline justify-between gap-x-6">
          <p data-interlude-fade className="section-kicker">
            {figure}
          </p>
          {meta ? (
            <p data-interlude-fade className="dim-label hidden sm:block">
              {meta}
            </p>
          ) : null}
        </div>

        {overlay ? (
          <>
            <div className="mx-auto grid w-full max-w-[1320px] flex-1 grid-cols-[minmax(0,15rem)_1fr_minmax(0,15rem)] items-center gap-6 py-12">
              <div
                data-interlude-fade
                className="interlude-overlay interlude-overlay--desktop interlude-overlay--desktop-left hidden lg:block"
              >
                <p className="interlude-overlay__eyebrow">{overlay.chapter}</p>
                <p className="interlude-overlay__title">{overlay.leftTitle}</p>
                <ul className="interlude-overlay__list">
                  {overlay.leftLines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>

              <div className="hidden lg:block" />

              <div
                data-interlude-fade
                className="interlude-overlay interlude-overlay--desktop interlude-overlay--desktop-right hidden lg:block"
              >
                <p className="interlude-overlay__title">{overlay.rightTitle}</p>
                <ul className="interlude-overlay__list">
                  {overlay.rightLines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                <p className="interlude-overlay__footer mt-5">
                  {overlay.footer}
                </p>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1" />
        )}

        <div className="mx-auto w-full max-w-[1320px]">
          <p
            data-interlude-fade
            className="dim-label max-w-xs text-balance sm:max-w-sm"
          >
            {caption}
          </p>
        </div>
      </div>
    </section>
  );
}

export { CinematicInterlude };
