"use client";

import { ArrowUp, MessageCircle, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { isShortcut } from "@/components/providers/studio-settings-provider";
import { Kbd } from "@/components/ui/kbd";
import styles from "./world-companion.module.css";

type Line = { id: number; from: "Kai" | "You"; text: string };
type Props = {
  visible: boolean;
  onFoot: boolean;
  roaming: boolean;
  onCommand: (
    text: string,
    finish: (message: string) => void,
  ) => { message: string; moving?: boolean };
  returnToGame: () => void;
};

function Portrait() {
  return (
    <svg
      className={styles.face}
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="36" cy="36" r="36" fill="#83e6cf" />
      <path d="M0 43 42 1q19 3 26 20L18 69Z" fill="#aaf5df" />
      <path d="M2 73q1-14 18-19l10-3h14l12 4q12 4 15 18" fill="#fb671f" />
      <path d="m9 73 5-12 10-5-6 17m40 0-3-16 5 3 6 13" fill="#ffb447" />
      <path d="m24 51 12 6 11-6-5 21H30Z" fill="#1c2729" />
      <path d="M26 44h20l-2 11-8 6-9-6Z" fill="#964629" />
      <path
        d="M18 28C13 10 31 6 40 9c11 0 17 7 15 21L50 42H23Z"
        fill="#221b1a"
      />
      <path d="M21 31q-8-3-5 6 1 5 7 5m29-12q7-3 5 5-1 5-6 6" fill="#c67245" />
      <path
        d="M21 27q0-13 14-13 17-2 17 15v10c0 8-6 15-16 15-9 0-14-6-15-15Z"
        fill="#d98651"
      />
      <path d="M23 28q-1 9 6 14l10 8-5 4c-14-4-12-13-13-21Z" fill="#ac5634" />
      <path
        d="M20 35q-7-9-4-17l-5 1q3-9 17-12l-4-3Q40 1 47 9q8-3 12 6l-4-1q4 8-2 17l-3-10-7-3q-8 8-22 8Z"
        fill="#211a19"
      />
      <path d="M19 17q8-9 25-5-13 0-25 5m19-3q-4 5-14 6Z" fill="#50382d" />
      <path
        d="M20 33q5 10 11 10l6-2 6 1 5-1 5-9q1 16-6 20-7 7-18 1-8-5-9-20Z"
        fill="#40271e"
      />
      <path
        d="M26 30q4-3 8-1m9-1q3-1 6 1"
        stroke="#37211c"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <g className={styles.eyes} fill="#241d1c">
        <ellipse cx="31" cy="34" rx="1.7" ry="2.4" />
        <ellipse cx="46" cy="33.5" rx="1.7" ry="2.4" />
      </g>
      <path
        d="m39 34 2 5-4 .5"
        stroke="#ac5233"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M34 45q5 2 10-1-3 6-10 1" fill="#fff2dc" />
      <path
        d="M15 33Q11 10 34 8q18-1 22 16"
        stroke="#101e20"
        strokeWidth="3.5"
      />
      <rect x="12" y="27" width="10" height="16" rx="4" fill="#162427" />
      <rect x="14.5" y="30" width="3.5" height="9" rx="1.75" fill="#81dec9" />
      <path d="M17 40q0 9 14 9" stroke="#172327" strokeWidth="2.6" />
      <rect x="28" y="46.5" width="7" height="4.5" rx="2.2" fill="#122025" />
      <path
        d="m21 55 4-5 11 13 12-13 5 4-6 9-4-2-7 5-9-5-2 2Z"
        fill="#ff9738"
      />
      <path d="M36 66v6" stroke="#41281d" strokeWidth="2" />
    </svg>
  );
}

export function WorldCompanion({
  visible,
  onFoot,
  roaming,
  onCommand,
  returnToGame,
}: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [moving, setMoving] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [notice, setNotice] = useState("");
  const serial = useRef(0);
  const box = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  function say(from: Line["from"], text: string) {
    const line = { from, text, id: ++serial.current };
    setLines((previous) => [...previous.slice(-15), line]);
  }

  function send(value: string) {
    const text = value.trim();
    if (!text) return;
    const result = onCommand(text, (message) => {
      say("Kai", message);
      setMoving(false);
      setNotice(message);
    });
    say("You", text);
    say("Kai", result.message);
    setDraft("");
    if (result.moving !== undefined) {
      setMoving(result.moving);
      setNotice(result.message);
      setOpen(false);
      returnToGame();
    } else input.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!visible) {
      setOpen(false);
      return;
    }
    function shortcut(event: KeyboardEvent) {
      if (event.key !== "/" || !isShortcut(event)) return;
      event.preventDefault();
      setOpen(true);
      input.current?.focus({ preventScroll: true });
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [visible]);

  useEffect(() => {
    if (!open) return;
    input.current?.focus({ preventScroll: true });
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !box.current?.contains(event.target))
        setOpen(false);
    }
    const viewport = window.visualViewport;
    const dock = box.current;
    function fitKeyboard() {
      if (!viewport || !dock) return;
      const inset = Math.max(
        0,
        window.innerHeight - viewport.height - viewport.offsetTop,
      );
      dock.style.setProperty("--keyboard", `${inset}px`);
      dock.style.setProperty("--visible-height", `${viewport.height}px`);
    }
    fitKeyboard();
    viewport?.addEventListener("resize", fitKeyboard);
    viewport?.addEventListener("scroll", fitKeyboard);
    document.addEventListener("pointerdown", outside, true);
    return () => {
      viewport?.removeEventListener("resize", fitKeyboard);
      viewport?.removeEventListener("scroll", fitKeyboard);
      document.removeEventListener("pointerdown", outside, true);
      dock?.style.removeProperty("--keyboard");
      dock?.style.removeProperty("--visible-height");
    };
  }, [open]);

  useEffect(() => {
    if (open && log.current && lines.length)
      log.current.scrollTop = log.current.scrollHeight;
  }, [open, lines]);
  useEffect(() => {
    if (!notice || moving) return;
    const timer = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timer);
  }, [notice, moving]);

  if (!visible) return null;
  const suggestions = moving
    ? ["Stop", "Where are we?"]
    : onFoot
      ? ["Walk around", "Drive to airport", "Get in"]
      : ["Walk forward", "Drive to arcade", "Places"];
  function close() {
    setOpen(false);
    if (roaming) returnToGame();
    else
      requestAnimationFrame(() =>
        toggle.current?.focus({ preventScroll: true }),
      );
  }
  return (
    <aside
      className={styles.dock}
      data-world-companion=""
      data-lenis-prevent=""
      data-open={open}
      data-roaming={roaming}
      data-moving={moving}
      aria-label="Driver chat"
      ref={box}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <output className="sr-only">{!open && notice}</output>
      {!open && (
        <div className={styles.closed}>
          {moving && (
            <button
              type="button"
              className={styles.stop}
              onClick={() => send("Stop")}
            >
              <Square size={12} fill="currentColor" aria-hidden="true" /> Stop
            </button>
          )}
          <button
            type="button"
            ref={toggle}
            className={styles.trigger}
            onClick={() => setOpen(true)}
            aria-label="Chat with Kai, your driver"
            aria-keyshortcuts="/"
            title="Chat with Kai (/)"
          >
            <span className={styles.caption}>
              {notice || (
                <>
                  <MessageCircle size={15} aria-hidden="true" />
                  Chat with Kai<Kbd>/</Kbd>
                </>
              )}
            </span>
            <span className={styles.portrait} data-moving={moving}>
              <Portrait />
            </span>
          </button>
        </div>
      )}
      {open && (
        <div className={styles.panel}>
          <div className={styles.head}>
            <Portrait />
            <div>
              <strong>Kai</strong>
              <span>
                {moving ? "On the move" : onFoot ? "On foot" : "In the car"}
              </span>
            </div>
            <button
              type="button"
              aria-label="Close driver chat"
              onClick={close}
            >
              <X size={19} />
            </button>
          </div>
          <div
            className={styles.log}
            ref={log}
            role="log"
            aria-label="Conversation with Kai"
          >
            <p>
              Where should we go? I can walk, turn or drive to a place on the
              map.
            </p>
            {lines.map((line) => (
              <p key={line.id} data-from={line.from}>
                <span className="sr-only">{line.from} </span>
                {line.text}
              </p>
            ))}
          </div>
          <div className={styles.suggestions}>
            {suggestions.map((text) => (
              <button key={text} type="button" onClick={() => send(text)}>
                {text}
              </button>
            ))}
          </div>
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              send(draft);
            }}
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              ref={input}
              aria-label="Message Kai"
              maxLength={140}
              placeholder="Try “walk to the garage”"
              autoComplete="off"
              enterKeyHint="send"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!draft.trim()}
            >
              <ArrowUp size={20} strokeWidth={2.6} />
            </button>
          </form>
        </div>
      )}
    </aside>
  );
}
