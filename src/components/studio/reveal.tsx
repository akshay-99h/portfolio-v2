"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type ReactNode, useEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

/** Joins the work pictures up from pieces and draws the team chart as they scroll into view. */
export function Reveal({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = gsap.matchMedia(root);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      for (const frame of gsap.utils.toArray<HTMLElement>("[data-frame]")) {
        const tiles = frame.querySelectorAll("[data-tile]");
        gsap
          .timeline({
            scrollTrigger: {
              trigger: frame,
              start: "top 96%",
              end: "top 38%",
              scrub: 0.4,
            },
          })
          .set(tiles, { autoAlpha: 1 }, 0)
          .from(
            tiles,
            {
              xPercent: (index) =>
                ((index % 3) - 1) * 26 + (index > 2 ? 9 : -7),
              yPercent: (index) => (index > 2 ? 34 : -20) + (index % 3) * 8,
              rotation: (index) => [-9, 6, 11, 8, -7, -12][index % 6],
              ease: "power2.inOut",
              stagger: 0.05,
              duration: 0.75,
            },
            0,
          )
          .fromTo(
            frame.querySelector(":scope > img"),
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.06 },
          )
          .set(tiles, { autoAlpha: 0 });
      }
      gsap.from("[data-span]", {
        scaleX: 0,
        duration: 1.1,
        ease: "power3.inOut",
        stagger: 0.12,
        scrollTrigger: { trigger: "[data-team]", start: "top 72%" },
      });
    });
    return () => media.revert();
  }, []);

  return <div ref={root}>{children}</div>;
}
