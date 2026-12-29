"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef } from "react";
import { CONTACT_LIMITS } from "@/lib/contact";
import { BRIEF_KEY } from "./content";
import { curve, fit, gather, type Line, paint } from "./line";
import styles from "./studio.module.css";

gsap.registerPlugin(ScrollTrigger);

/** The line from the story comes back as the one visitors write on. */
export function StartForm() {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const surface = canvas.current;
    const box = field.current;
    if (!surface || !box) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const state = { joined: 0 };
      let context: CanvasRenderingContext2D | null = null;
      let line: Line;
      let reach = 0;
      const draw = () => {
        if (context)
          paint(context, gather(line, state.joined, reach), {
            color: "#ffcba8",
            glow: 0,
          });
      };
      const measure = () => {
        const sized = fit(surface);
        context = sized.context;
        reach = Math.min(420, sized.width * 0.34);
        const outer = surface.getBoundingClientRect();
        const inner = box.getBoundingClientRect();
        const y = inner.bottom - outer.top - 1;
        line = curve((t) => [inner.left - outer.left + t * inner.width, y]);
        draw();
      };
      const observer = new ResizeObserver(measure);
      observer.observe(surface);
      observer.observe(box);
      measure();
      gsap.to(state, {
        joined: 1,
        ease: "none",
        onUpdate: draw,
        scrollTrigger: {
          trigger: form.current,
          start: "top 92%",
          end: "bottom 88%",
          scrub: 0.5,
        },
      });
      return () => observer.disconnect();
    });
    return () => media.revert();
  }, []);

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const brief = new FormData(event.currentTarget).get("brief");
    try {
      if (typeof brief === "string" && brief.trim())
        sessionStorage.setItem(BRIEF_KEY, brief.trim());
    } catch {
      // The contact form still opens when browser storage is disabled.
    }
    router.push("/contact");
  }

  return (
    <form ref={form} className={styles.start} onSubmit={start}>
      <div className={styles.startLine} aria-hidden="true">
        <canvas ref={canvas} />
      </div>
      <label htmlFor="brief">What are you trying to launch?</label>
      <textarea
        ref={field}
        id="brief"
        name="brief"
        rows={2}
        maxLength={CONTACT_LIMITS.message}
        placeholder="An app that helps…"
      />
      <button type="submit" className={styles.primary}>
        Continue to contact details
      </button>
    </form>
  );
}
