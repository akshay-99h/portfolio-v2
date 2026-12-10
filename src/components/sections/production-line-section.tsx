"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { ProductionLineSceneProps } from "@/components/gl/scenes/production-line";

import styles from "./production-line-section.module.css";

const ProductionLineScene = dynamic<ProductionLineSceneProps>(
  () => import("@/components/gl/scenes/production-line"),
  { ssr: false },
);

const CHAPTERS = [
  {
    id: "discover",
    stage: "Discover",
    title: "Inspect the source file.",
    artifact: "Sample supplier row",
    value: "lmp-07  ·  Desk Lamp  ·  ₹1,299",
  },
  {
    id: "design",
    stage: "Design",
    title: "Trace the column mapping.",
    artifact: "Column mapping",
    value: "Item Number → Variant SKU",
  },
  {
    id: "build",
    stage: "Build",
    title: "Normalize the record.",
    artifact: "Normalized fields",
    value: "lmp-07 → LMP-07  ·  ₹1,299 → 1299.00",
  },
  {
    id: "verify",
    stage: "Verify",
    title: "Catch duplicate SKUs.",
    artifact: "Issue report",
    value: "Duplicate SKU  ·  LMP-07",
  },
  {
    id: "release",
    stage: "Release",
    title: "Export a Shopify CSV.",
    artifact: "Shopify CSV fields",
    value: "Handle, Title, Variant SKU, Variant Price",
  },
  {
    id: "operate",
    stage: "Operate",
    title: "Reuse the import template.",
    artifact: "Repeat import",
    value: "Review issues → update template → re-import",
  },
] as const;

const DESKTOP_MOTION_QUERY =
  "(min-width: 64rem) and (min-height: 38rem) and (prefers-reduced-motion: no-preference)";

function readChapterProgress(chapters: HTMLCollection, readingLine: number) {
  const centers = Array.from(chapters, (chapter) => {
    const bounds = chapter.getBoundingClientRect();
    return bounds.top + bounds.height / 2;
  });

  if (readingLine <= centers[0]) {
    return 0;
  }

  for (let index = 1; index < centers.length; index += 1) {
    if (readingLine < centers[index]) {
      const previousCenter = centers[index - 1];
      const distance = centers[index] - previousCenter;
      return index - 1 + (readingLine - previousCenter) / distance;
    }
  }

  return centers.length - 1;
}

function useProductionLine() {
  const sectionRef = useRef<HTMLElement>(null);
  const chaptersRef = useRef<HTMLOListElement>(null);
  const progressRef = useRef(0);
  const refreshScene = useRef<(() => void) | null>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [nearby, setNearby] = useState(false);
  const [desktopMotion, setDesktopMotion] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneUnavailable, setSceneUnavailable] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_MOTION_QUERY);
    const update = () => setDesktopMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !desktopMotion) return;

    const observer = new IntersectionObserver(
      ([entry]) => setNearby(entry.isIntersecting),
      { rootMargin: "250px 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [desktopMotion]);

  useEffect(() => {
    const list = chaptersRef.current;
    if (!list || !desktopMotion || !nearby) return;

    let frame = 0;

    function update() {
      frame = 0;
      if (!list) return;

      const progress = readChapterProgress(
        list.children,
        window.innerHeight * 0.48,
      );
      progressRef.current = progress;
      setActiveStage(Math.round(progress));
      refreshScene.current?.();
    }

    function scheduleUpdate() {
      if (!frame) frame = window.requestAnimationFrame(update);
    }

    const resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(list);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    update();

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      resizeObserver.disconnect();
    };
  }, [desktopMotion, nearby]);

  const connectScene = useCallback((refresh: () => void) => {
    refreshScene.current = refresh;
    setSceneReady(true);
    return () => {
      refreshScene.current = null;
      setSceneReady(false);
    };
  }, []);

  const markSceneUnavailable = useCallback(() => setSceneUnavailable(true), []);

  return {
    activeStage,
    chaptersRef,
    connectScene,
    markSceneUnavailable,
    progressRef,
    sceneReady: sceneReady && !sceneUnavailable,
    sectionRef,
    showScene: desktopMotion && nearby && !sceneUnavailable,
  };
}

class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function StageStill({ stage }: { stage: (typeof CHAPTERS)[number]["id"] }) {
  return (
    <div aria-hidden="true" className={styles.still} data-stage={stage}>
      <span className={styles.stillTrack} />
      <div className={styles.stillObject}>
        <span />
        <span />
        <span />
        <span />
      </div>
      <span className={styles.stillStation} />
    </div>
  );
}

function ProductionLineSection() {
  const story = useProductionLine();

  return (
    <section
      aria-labelledby="production-line-title"
      className={styles.section}
      id="production-line"
      ref={story.sectionRef}
    >
      <header className={styles.header}>
        <h2 id="production-line-title">
          From supplier file to Shopify catalog
        </h2>
        <p>Catalog Cleaner’s import pipeline, shown with sample data.</p>
      </header>

      <div className={styles.layout}>
        <div className={styles.desktop}>
          <div className={styles.visual} data-ready={story.sceneReady}>
            <StageStill stage={CHAPTERS[story.activeStage].id} />
            {story.showScene && (
              <div aria-hidden="true" className={styles.canvas}>
                <SceneBoundary onError={story.markSceneUnavailable}>
                  <ProductionLineScene
                    connect={story.connectScene}
                    onUnavailable={story.markSceneUnavailable}
                    progressRef={story.progressRef}
                  />
                </SceneBoundary>
              </div>
            )}
          </div>

          <nav aria-label="Production stages" className={styles.navigation}>
            {CHAPTERS.map((chapter, index) => (
              <a
                aria-current={story.activeStage === index ? "step" : undefined}
                href={`#production-line-${chapter.id}`}
                key={chapter.id}
              >
                {chapter.stage}
              </a>
            ))}
          </nav>
        </div>

        <ol className={styles.chapters} ref={story.chaptersRef}>
          {CHAPTERS.map((chapter) => (
            <li
              className={styles.chapter}
              id={`production-line-${chapter.id}`}
              key={chapter.id}
              tabIndex={-1}
            >
              <div>
                <p className={styles.stageName}>{chapter.stage}</p>
                <h3>{chapter.title}</h3>
              </div>

              <div className={styles.mobileVisual}>
                <StageStill stage={chapter.id} />
              </div>

              <dl className={styles.artifact}>
                <dt>{chapter.artifact}</dt>
                <dd>{chapter.value}</dd>
              </dl>

              {chapter.id === "operate" && (
                <Link
                  className={styles.caseStudy}
                  href="/projects/catalog-cleaner"
                >
                  Read the Catalog Cleaner case study{" "}
                  <span aria-hidden="true">↗</span>
                </Link>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export { ProductionLineSection };
