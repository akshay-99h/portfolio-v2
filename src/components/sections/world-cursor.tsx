"use client";

import { useEffect, useRef } from "react";
import styles from "./world-hero.module.css";

export function WorldCursor() {
  const marker = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = marker.current;
    const scope = cursor?.closest<HTMLElement>("[data-portfolio-world]");
    if (!cursor || !scope) return;

    const motion = matchMedia(
      "(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference) and (forced-colors: none)",
    );
    let dragging = false;
    let pressed = false;
    const hide = () => {
      delete scope.dataset.cursorLive;
      delete cursor.dataset.visible;
    };
    const update = (event: PointerEvent) => {
      const target = event.target;
      if (
        !motion.matches ||
        event.pointerType !== "mouse" ||
        !(target instanceof Element)
      ) {
        hide();
        return;
      }
      if (
        !scope.contains(target) ||
        target.closest("input, textarea, select, [contenteditable]")
      ) {
        hide();
        return;
      }
      const action = target.closest("button:not(:disabled), a, summary");
      const scene = target.closest("[data-world-cursor]");
      const monitor =
        target instanceof HTMLCanvasElement &&
        target.style.cursor === "pointer";
      const kind = dragging
        ? "dragging"
        : action || monitor
          ? "action"
          : scene
            ? "orbit"
            : "point";
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      cursor.dataset.kind = kind;
      cursor.dataset.pressed = String(pressed);
      cursor.dataset.visible = "true";
      scope.dataset.cursorLive = "true";
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      pressed = true;
      update(event);
      dragging = cursor.dataset.kind === "orbit";
      update(event);
    };
    const release = (event?: PointerEvent) => {
      pressed = false;
      dragging = false;
      if (event) update(event);
      else hide();
    };

    document.addEventListener("pointermove", update, { passive: true });
    document.addEventListener("pointerover", update, { passive: true });
    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("pointerup", release, { passive: true });
    const reset = () => release();
    document.addEventListener("pointercancel", reset);
    document.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    motion.addEventListener("change", reset);
    return () => {
      document.removeEventListener("pointermove", update);
      document.removeEventListener("pointerover", update);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", release);
      document.removeEventListener("pointercancel", reset);
      document.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      motion.removeEventListener("change", reset);
      hide();
    };
  }, []);

  return (
    <div className={styles.cursor} ref={marker} aria-hidden="true">
      <i />
    </div>
  );
}
