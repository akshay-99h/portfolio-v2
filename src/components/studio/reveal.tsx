"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type ReactNode, useEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

/** Opens work images and draws the team chart as they scroll into view. */
export function Reveal({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = gsap.matchMedia(root);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      for (const frame of gsap.utils.toArray<HTMLElement>("[data-frame]")) {
        gsap.fromTo(
          frame.querySelector("img"),
          { scale: 1.16, yPercent: -4 },
          {
            scale: 1.04,
            yPercent: 2,
            ease: "none",
            scrollTrigger: {
              trigger: frame,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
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
