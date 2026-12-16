"use client";

import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ScanFace,
} from "lucide-react";
import { useState } from "react";
import styles from "./project-demo.module.css";

export function ProjectScenario({
  choices,
}: {
  choices: readonly (readonly [string, string])[];
}) {
  const [choice, setChoice] = useState<number | null>(null);

  return (
    <section className={styles.demo} aria-labelledby="sample-heading">
      <h2 id="sample-heading">Interactive sample</h2>
      <p>Choose an action to see how the example plays out.</p>
      <div className={styles.actions}>
        {choices.map(([label], index) => (
          <button
            key={label}
            type="button"
            aria-pressed={choice === index}
            onClick={() => setChoice(index)}
          >
            {label} <ArrowRight size={16} aria-hidden="true" />
          </button>
        ))}
      </div>
      <output className={styles.result}>
        {choice !== null && choices[choice][1]}
      </output>
    </section>
  );
}

const angles = [
  { label: "Straight on", Icon: ScanFace },
  { label: "Turn left", Icon: ArrowLeft },
  { label: "Turn right", Icon: ArrowRight },
  { label: "Chin up", Icon: ArrowUpRight },
] as const;

export function EmployeeAttendanceDemo() {
  const [captured, setCaptured] = useState<string[]>([]);
  const [scan, setScan] = useState<"match" | "review" | null>(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const enrolled = captured.length === angles.length;

  return (
    <section className={styles.demo} aria-labelledby="enrollment-heading">
      <h2 id="enrollment-heading">1. Enroll the sample employee</h2>
      <p>
        Load the four reference poses for Sam Rao. This simulation uses
        fictional records and runs without a camera or an ML service.
      </p>
      <div className={`${styles.actions} ${styles.angles}`}>
        {angles.map(({ label, Icon }) => {
          const added = captured.includes(label);
          return (
            <button
              key={label}
              type="button"
              aria-pressed={added}
              onClick={() => {
                setCaptured((previous) =>
                  previous.includes(label) ? previous : [...previous, label],
                );
              }}
            >
              {added ? (
                <Check size={20} aria-hidden="true" />
              ) : (
                <Icon size={20} aria-hidden="true" />
              )}
              {label}
            </button>
          );
        })}
      </div>
      <output className={styles.progress}>
        {enrolled
          ? "Four reference poses loaded. Sam Rao is enrolled."
          : `${captured.length} of 4 reference poses loaded.`}
      </output>
      <h2>2. Match a check-in scan</h2>
      <div className={styles.actions}>
        <button
          type="button"
          disabled={!enrolled}
          aria-pressed={scan === "match"}
          onClick={() => {
            setScan("match");
            setCheckedIn(true);
          }}
        >
          Scan the enrolled employee{" "}
          <ArrowDownRight size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={!enrolled}
          aria-pressed={scan === "review"}
          onClick={() => setScan("review")}
        >
          Scan an unknown person <ArrowDownRight size={16} aria-hidden="true" />
        </button>
      </div>
      <output className={styles.result}>
        {scan === "match" && (
          <strong>Match found. The check-in is in the register.</strong>
        )}
        {scan === "review" && (
          <>
            <strong>Needs review</strong>
            The scan could not be linked to an enrolled employee. This attempt
            creates no attendance entry.
          </>
        )}
      </output>
      <h2>3. Check the ERP register</h2>
      {checkedIn ? (
        <dl className={styles.register}>
          <div>
            <dt>Employee</dt>
            <dd>Sam Rao</dd>
          </div>
          <div>
            <dt>Employee ID</dt>
            <dd>EMP-104</dd>
          </div>
          <div>
            <dt>Event</dt>
            <dd>Check-in</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>09:02</dd>
          </div>
        </dl>
      ) : (
        <p>Matched check-ins will appear here.</p>
      )}
      {(captured.length > 0 || scan) && (
        <button
          className={styles.reset}
          type="button"
          onClick={() => {
            setCaptured([]);
            setScan(null);
            setCheckedIn(false);
          }}
        >
          Reset sample
        </button>
      )}
    </section>
  );
}
