"use client";

import { useEffect, useRef, useState } from "react";
import { sampleArtwork } from "./ceramic";
import { Meter, Options, Sample } from "./sample";
import s from "./sample.module.css";

const nodes = ["Source", "Recolour", "Upscale"];
export function ImageWorkflow() {
  const [completed, setCompleted] = useState(0);
  const [current, setCurrent] = useState(0);
  const [scale, setScale] = useState(2);
  const [split, setSplit] = useState(50);
  const reference = useRef<HTMLCanvasElement>(null);
  const result = useRef<HTMLCanvasElement>(null);
  const factor = current === 2 ? scale : 1;
  useEffect(() => {
    if (reference.current) sampleArtwork(reference.current, "reference", 1);
    if (result.current)
      sampleArtwork(result.current, current ? "output" : "reference", factor);
  }, [current, factor]);
  return (
    <Sample title="Ceramic still life" hue={33}>
      <div className={s.columns}>
        <div className={s.stack}>
          <div className={s.actions}>
            {nodes.map((name, i) => (
              <button
                key={name}
                type="button"
                disabled={i > completed}
                aria-pressed={current === i}
                onClick={() => setCurrent(i)}
              >
                {i + 1} · {name}
              </button>
            ))}
          </div>
          <p>
            {
              [
                "A blue ceramic jar on a low plinth.",
                "Keep the silhouette and switch to a terracotta glaze.",
                "Redraw the sample at a higher resolution.",
              ][current]
            }
          </p>
          <Options
            label="Output scale"
            options={["2×", "3×"]}
            value={`${scale}×`}
            onChange={(v) => {
              setScale(parseInt(v, 10));
              if (completed === 2) {
                setCurrent(1);
                setCompleted(1);
              }
            }}
          />
          {completed < 2 && (
            <button
              type="button"
              className={s.primary}
              onClick={() => {
                setCompleted(completed + 1);
                setCurrent(completed + 1);
                setSplit(50);
              }}
            >
              {completed ? "Run upscale" : "Run recolour"}
            </button>
          )}
          {current > 0 && (
            <label>
              Compare with source · {split}%
              <input
                type="range"
                min="0"
                max="100"
                value={split}
                onChange={(e) => setSplit(Number(e.target.value))}
              />
            </label>
          )}
          <small>Local artwork · No image service is called.</small>
        </div>
        <figure className={s.stack}>
          <div className={s.overlay}>
            <canvas
              width={480}
              height={480}
              ref={result}
              aria-label="Selected output"
            />
            <canvas
              width={480}
              height={480}
              ref={reference}
              style={{
                clipPath: `inset(0 ${current ? 100 - split : 100}% 0 0)`,
              }}
              aria-label="Blue reference glaze"
            />
          </div>
          <figcaption>
            {nodes[current]} · {480 * factor} × {480 * factor} px
          </figcaption>
        </figure>
      </div>
    </Sample>
  );
}

const sessions = [
  {
    name: "Editor shortcuts",
    date: "12 Apr",
    input: 13000,
    output: 5000,
    minutes: 22,
  },
  {
    name: "Route playback",
    date: "13 Apr",
    input: 36000,
    output: 11000,
    minutes: 48,
  },
];
const metrics = ["Total tokens", "Input tokens", "Output tokens"];
const fmt = (n: number) => n.toLocaleString("en-US");
export function SessionMeter() {
  const [metric, setMetric] = useState(metrics[0]);
  const [chosen, setChosen] = useState(1);
  const amounts = sessions.map(({ input, output }) =>
    metric === metrics[0]
      ? input + output
      : metric === metrics[1]
        ? input
        : output,
  );
  const active = sessions[chosen];
  const total = amounts[0] + amounts[1];
  return (
    <Sample title="Session usage" hue={249}>
      <Options
        label="Measure"
        options={metrics}
        value={metric}
        onChange={setMetric}
      />
      <div className={s.columns}>
        {sessions.map(({ name, date }, i) => (
          <div key={name} className={s.stack}>
            <button
              type="button"
              className={s.wide}
              aria-pressed={chosen === i}
              onClick={() => setChosen(i)}
            >
              {name}
              <span>{date}</span>
            </button>
            <Meter
              label={`${fmt(amounts[i])} · ${Math.round((amounts[i] * 100) / total)}% of total`}
              amount={amounts[i]}
              total={total}
            />
          </div>
        ))}
      </div>
      <output>
        <strong>
          {active.name} · {active.minutes} min
        </strong>
        {fmt(amounts[chosen])} of {fmt(total)} tokens.{" "}
        {fmt(Math.abs(amounts[0] - amounts[1]))} {chosen ? "more" : "fewer"}{" "}
        than the other session.
      </output>
    </Sample>
  );
}

const findings = [
  {
    dir: "api/",
    title: "Undocumented response status",
    token: 1750,
    seconds: 22,
    verified: true,
  },
  {
    dir: "api/",
    title: "Missing retry test",
    token: 2400,
    seconds: 39,
    verified: false,
  },
  {
    dir: "web/",
    title: "Missing component example",
    token: 950,
    seconds: 12,
    verified: true,
  },
  {
    dir: "web/",
    title: "Unclear build instructions",
    token: 1800,
    seconds: 27,
    verified: false,
  },
];
export function VerificationReport() {
  const [dir, setDir] = useState("Entire repository");
  const [verified, setVerified] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const visible = findings.filter(
    (row) => dir === "Entire repository" || dir === row.dir,
  );
  const fixes = visible.filter((row) => row.verified).length;
  return (
    <Sample title="Repair report" hue={225}>
      <div className={s.columns}>
        <Options
          label="Directory"
          options={["Entire repository", "api/", "web/"]}
          value={dir}
          onChange={setDir}
        />
        <div className={s.stack}>
          <small>Sample run cost</small>
          <strong>
            {fmt(visible.reduce((total, row) => total + row.token, 0))} tokens ·{" "}
            {visible.reduce((total, row) => total + row.seconds, 0)} s
          </strong>
        </div>
      </div>
      <div className={s.actions}>
        <button
          className={s.primary}
          type="button"
          onClick={() => {
            setVerified(!verified);
            setOpenOnly(false);
          }}
        >
          {verified ? "Show baseline" : "Compare repeat scan"}
        </button>
        {verified && (
          <label>
            <input
              type="checkbox"
              checked={openOnly}
              onChange={() => setOpenOnly(!openOnly)}
            />
            Only unresolved
          </label>
        )}
      </div>
      <ul>
        {visible
          .filter((row) => !openOnly || !row.verified)
          .map((row) => (
            <li key={row.title}>
              <div>
                <small>{row.dir}</small>
                <strong>{row.title}</strong>
              </div>
              {!verified
                ? "Finding"
                : row.verified
                  ? "Verified fix"
                  : "Still open"}
            </li>
          ))}
      </ul>
      <output>
        {verified
          ? `${fixes} of ${visible.length} fixes verified · ${visible.length - fixes} still open`
          : `${visible.length} baseline findings`}
      </output>
    </Sample>
  );
}
