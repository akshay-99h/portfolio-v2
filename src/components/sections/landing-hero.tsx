"use client";

import { ArrowDown } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  LandingCubePose,
  LandingCubeProps,
} from "@/components/gl/scenes/landing-cube";
import { Button } from "@/components/ui/button";
import cubeStill from "../../../public/portfolio-media/hero-cube.webp";

import styles from "./landing-hero.module.css";

const LandingCube = dynamic<LandingCubeProps>(
  () => import("@/components/gl/scenes/landing-cube"),
  { ssr: false },
);

const MOTION_QUERY =
  "(min-width: 64rem) and (min-height: 36rem) and (prefers-reduced-motion: no-preference)";

class CubeBoundary extends Component<
  { children: ReactNode; onUnavailable: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onUnavailable();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function LandingHero() {
  const section = useRef<HTMLElement>(null);
  const pose = useRef<LandingCubePose>({ scroll: 0, pointerX: 0, pointerY: 0 });
  const refresh = useRef<(() => void) | null>(null);
  const [motion, setMotion] = useState(false);
  const [active, setActive] = useState(true);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(MOTION_QUERY);
    const update = () => setMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const hero = section.current;
    if (!motion || !hero) return;

    const observer = new IntersectionObserver(([entry]) => {
      setActive(entry.isIntersecting);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [motion]);

  useEffect(() => {
    const hero = section.current;
    if (!motion || !active || !hero || unavailable) return;

    const update = () => {
      const bounds = hero.getBoundingClientRect();
      pose.current.scroll = Math.min(
        1,
        Math.max(0, (64 - bounds.top) / (bounds.height * 0.72)),
      );
      refresh.current?.();
    };

    const point = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const bounds = hero.getBoundingClientRect();
      pose.current.pointerX =
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pose.current.pointerY =
        ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
      refresh.current?.();
    };

    const resetPointer = () => {
      pose.current.pointerX = 0;
      pose.current.pointerY = 0;
      refresh.current?.();
    };

    update();
    hero.addEventListener("pointermove", point, { passive: true });
    hero.addEventListener("pointerleave", resetPointer);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      hero.removeEventListener("pointermove", point);
      hero.removeEventListener("pointerleave", resetPointer);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [active, motion, unavailable]);

  const connect = useCallback((invalidate: () => void) => {
    refresh.current = invalidate;
    invalidate();
    setReady(true);
    return () => {
      refresh.current = null;
      setReady(false);
    };
  }, []);

  const markUnavailable = useCallback(() => setUnavailable(true), []);
  const showCube = motion && active && !unavailable;

  return (
    <section
      aria-labelledby="landing-title"
      className={styles.hero}
      data-ready={showCube && ready}
      ref={section}
    >
      <div aria-hidden="true" className={styles.art}>
        <div className={styles.still}>
          <Image alt="" fetchPriority="high" src={cubeStill} unoptimized />
        </div>
        {showCube && (
          <div className={styles.canvas}>
            <CubeBoundary onUnavailable={markUnavailable}>
              <LandingCube
                connect={connect}
                onUnavailable={markUnavailable}
                pose={pose}
              />
            </CubeBoundary>
          </div>
        )}
      </div>

      <div className={styles.content}>
        <p className={styles.byline}>Software developer</p>
        <h1 id="landing-title">Akshay Prabhat Mishra</h1>
        <div className={styles.actions}>
          <Button asChild size="lg" className={styles.primary}>
            <a href="/projects">Selected work</a>
          </Button>
          <a href="#production-line" className={styles.secondary}>
            Follow the build
            <ArrowDown size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

export { LandingHero };
