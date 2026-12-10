"use client";

import { Lamp } from "lucide-react";
import { useState } from "react";
import styles from "@/components/sections/project-demo.module.css";
import {
  generateGardenPattern,
  generateLanternDeck,
  type PictureSymbol as SymbolKind,
} from "./island-puzzles";
import { PictureSymbol } from "./picture-symbol";

function Garden() {
  const [puzzle, setPuzzle] = useState(() => generateGardenPattern(2, 2026));
  const [answer, setAnswer] = useState<SymbolKind[]>([]);
  const [result, setResult] = useState<"correct" | "retry" | null>(null);
  const ready = answer.length === puzzle.solution.length;

  return (
    <>
      <h2>Pattern Garden</h2>
      <p>Plant a tile in each empty spot to continue the pattern.</p>
      <ol className={styles.puzzleTiles} aria-label="Garden pattern">
        {[
          ...puzzle.clue,
          ...puzzle.solution.map((_, index) => answer[index] ?? null),
        ].map((symbol, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: Puzzle positions are fixed for the round.
          <li key={index}>
            {symbol ? (
              <>
                <PictureSymbol kind={symbol} />
                <span className="sr-only">{symbol}</span>
              </>
            ) : (
              <span>?</span>
            )}
          </li>
        ))}
      </ol>
      <fieldset className={styles.puzzleTiles} aria-label="Choose a tile">
        {puzzle.options.map((symbol) => (
          <button
            type="button"
            className={styles.reset}
            key={symbol}
            disabled={ready}
            onClick={() => {
              setAnswer([...answer, symbol]);
              setResult(null);
            }}
          >
            <PictureSymbol kind={symbol} /> {symbol}
          </button>
        ))}
      </fieldset>
      <div className={styles.puzzleTiles}>
        <button
          type="button"
          className={styles.reset}
          disabled={!answer.length || result === "correct"}
          onClick={() => {
            setAnswer(answer.slice(0, -1));
            setResult(null);
          }}
        >
          Undo
        </button>
        {result === "correct" ? (
          <button
            type="button"
            className={styles.reset}
            onClick={() => {
              setPuzzle(generateGardenPattern(2));
              setAnswer([]);
              setResult(null);
            }}
          >
            Next pattern
          </button>
        ) : (
          <button
            type="button"
            className={styles.reset}
            disabled={!ready}
            onClick={() => {
              const correct = answer.every(
                (symbol, index) => symbol === puzzle.solution[index],
              );
              setResult(correct ? "correct" : "retry");
            }}
          >
            Check pattern
          </button>
        )}
      </div>
      <output className={styles.result}>
        {result === "correct"
          ? "Pattern complete!"
          : result === "retry"
            ? "Try another tile. Look for the group that repeats."
            : ""}
      </output>
    </>
  );
}

function Lanterns() {
  const [deck, setDeck] = useState(() => generateLanternDeck(1, 2026));
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const done = matched.length === deck.cards.length;
  const mismatch = open.length === 2;

  function flip(index: number) {
    if (open.length === 0) {
      setOpen([index]);
    } else if (deck.cards[open[0]] === deck.cards[index]) {
      setMatched([...matched, open[0], index]);
      setOpen([]);
    } else {
      setOpen([open[0], index]);
    }
  }

  return (
    <>
      <h2>Lantern Pairs</h2>
      <p>Lift two lanterns and find the matching pictures.</p>
      <fieldset className={styles.puzzleTiles} aria-label="Lantern board">
        {deck.cards.map((symbol, index) => {
          const paired = matched.includes(index);
          const shown = paired || open.includes(index);
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: Distinct cards can carry the same picture.
              key={index}
              type="button"
              className={styles.reset}
              aria-label={`Lantern ${index + 1}, ${shown ? symbol : "covered"}${paired ? ", matched" : ""}`}
              disabled={shown || mismatch}
              onClick={() => flip(index)}
            >
              {shown ? (
                <PictureSymbol kind={symbol} />
              ) : (
                <Lamp size={24} aria-hidden="true" />
              )}
              {shown ? symbol : index + 1}
            </button>
          );
        })}
      </fieldset>
      <output className={styles.result}>
        {done
          ? "Every lantern has its partner."
          : mismatch
            ? "Those pictures differ. Turn them back to keep going."
            : `${matched.length / 2} of ${deck.pairs} pairs found.`}
      </output>
      {mismatch && (
        <button
          type="button"
          className={styles.reset}
          onClick={() => setOpen([])}
        >
          Turn back
        </button>
      )}
      {done && (
        <button
          type="button"
          className={styles.reset}
          onClick={() => {
            setDeck(generateLanternDeck(1));
            setMatched([]);
            setOpen([]);
          }}
        >
          New lanterns
        </button>
      )}
    </>
  );
}

export function ChronoPuzzles() {
  const [active, setActive] = useState<"garden" | "lanterns">("garden");
  return (
    <section className={styles.demo} aria-label="Chrono Explorers puzzles">
      <fieldset className={styles.puzzleTiles} aria-label="Choose a puzzle">
        <button
          className={styles.reset}
          type="button"
          aria-pressed={active === "garden"}
          onClick={() => setActive("garden")}
        >
          Pattern Garden
        </button>
        <button
          className={styles.reset}
          type="button"
          aria-pressed={active === "lanterns"}
          onClick={() => setActive("lanterns")}
        >
          Lantern Pairs
        </button>
      </fieldset>
      {active === "garden" ? <Garden /> : <Lanterns />}
    </section>
  );
}
