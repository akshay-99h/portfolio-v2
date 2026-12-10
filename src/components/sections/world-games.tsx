"use client";

import { useState } from "react";
import {
  BLOCKS,
  CHANNELS,
  CIRCUIT_CELLS,
  CIRCUIT_WIDTH,
  canConnectCircuit,
  EXIT,
  PATTERNS,
  RELAYS,
} from "@/lib/data/world-arcade";
import styles from "./world-games.module.css";

type GameId = "circuit" | "pulse";

const GAMES = [
  {
    id: "circuit",
    name: "Circuit Run",
  },
  {
    id: "pulse",
    name: "Pulse Sequence",
  },
] as const;

const PULSE_SLOTS = [0, 1, 2, 3, 4];

function CircuitRun() {
  const [trail, setTrail] = useState([0]);
  const end = trail[trail.length - 1];
  const collected = RELAYS.filter((relay) => trail.includes(relay)).length;
  const won = end === EXIT && collected === RELAYS.length;

  function available(cell: number) {
    return canConnectCircuit(trail, cell);
  }
  return (
    <div className={styles.game}>
      <p>
        Choose a neighbouring tile. Pass through all three relays to unlock the
        exit.
      </p>
      <fieldset className={styles.board}>
        <legend className="sr-only">Circuit board</legend>
        {CIRCUIT_CELLS.map((cell) => {
          const node =
            cell === 0
              ? "Start"
              : cell === EXIT
                ? "Exit"
                : RELAYS.includes(cell)
                  ? "Relay"
                  : "";
          const role = BLOCKS.has(cell) ? "Blocked" : node || "Path";
          return (
            <button
              key={cell}
              type="button"
              className={styles.tile}
              data-current={cell === end}
              data-traced={trail.includes(cell)}
              data-relay={node === "Relay"}
              data-blocked={BLOCKS.has(cell)}
              aria-label={`${role}, row ${Math.floor(cell / CIRCUIT_WIDTH) + 1}, column ${(cell % CIRCUIT_WIDTH) + 1}`}
              aria-disabled={!available(cell)}
              onClick={() => {
                if (available(cell)) setTrail([...trail, cell]);
              }}
            >
              {node === "Relay" ? "◆" : node}
            </button>
          );
        })}
      </fieldset>
      <output className={styles.status}>
        {won
          ? "Circuit restored."
          : `${collected} of ${RELAYS.length} relays connected.`}
      </output>
      <div className={styles.actions}>
        <button
          type="button"
          disabled={trail.length < 2}
          onClick={() => setTrail(trail.slice(0, -1))}
        >
          Undo move
        </button>
        <button type="button" onClick={() => setTrail([0])}>
          Restart
        </button>
      </div>
    </div>
  );
}

function PulseSequence() {
  const [round, setRound] = useState(0);
  const [input, setInput] = useState<number[]>([]);
  const [mode, setMode] = useState<"read" | "repeat" | "retry" | "won">("read");
  const pattern = PATTERNS[round];

  function play(channel: number) {
    if (mode !== "repeat") return;
    if (channel !== pattern[input.length]) {
      setMode("retry");
      return;
    }
    if (input.length + 1 === pattern.length) {
      if (round + 1 === PATTERNS.length) {
        setInput([...input, channel]);
        setMode("won");
      } else {
        setRound(round + 1);
        setInput([]);
        setMode("read");
      }
    } else setInput([...input, channel]);
  }

  return (
    <div className={styles.game}>
      <p>Study the beacon symbols, then tap them back in the same order.</p>
      <div className={styles.sequence}>
        {(mode === "read" ? pattern : input).map((channel, index) => (
          <span
            key={`${index}-${channel}`}
            className={styles.channel}
            data-tone={CHANNELS[channel].id}
            role="img"
            aria-label={CHANNELS[channel].label}
          >
            {CHANNELS[channel].mark}
          </span>
        ))}
        {mode === "repeat" &&
          PULSE_SLOTS.slice(input.length, pattern.length).map((slot) => (
            <span
              className={styles.channel}
              aria-hidden="true"
              key={`empty-${slot}`}
            >
              ·
            </span>
          ))}
      </div>
      <div className={styles.keys}>
        {CHANNELS.map((channel, index) => (
          <button
            type="button"
            key={channel.id}
            className={styles.channel}
            data-tone={channel.id}
            aria-disabled={mode !== "repeat"}
            aria-label={channel.label}
            onClick={() => play(index)}
          >
            {channel.mark}
          </button>
        ))}
      </div>
      <output className={styles.status}>
        {mode === "won"
          ? "All three signals decoded."
          : mode === "retry"
            ? "Signal lost. Try this round again."
            : `Round ${round + 1} of ${PATTERNS.length}.`}
      </output>
      <div className={styles.actions}>
        {mode === "read" && (
          <button type="button" onClick={() => setMode("repeat")}>
            Ready
          </button>
        )}
        {mode === "retry" && (
          <button
            type="button"
            onClick={() => {
              setInput([]);
              setMode("read");
            }}
          >
            Try again
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setRound(0);
            setInput([]);
            setMode("read");
          }}
        >
          Restart
        </button>
      </div>
    </div>
  );
}

export function WorldGame({ game }: { game: GameId }) {
  return game === "circuit" ? <CircuitRun /> : <PulseSequence />;
}

export function WorldArcade() {
  const [game, setGame] = useState<GameId>("circuit");
  return (
    <div className={styles.arcade}>
      <fieldset className={styles.games}>
        <legend className="sr-only">Choose a game</legend>
        {GAMES.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === game}
            onClick={() => setGame(id)}
          >
            {name}
          </button>
        ))}
      </fieldset>
      <WorldGame game={game} />
    </div>
  );
}
