"use client";

import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ScanFace,
} from "lucide-react";
import { useReducer, useState } from "react";
import {
  emptyDay,
  exportRegister,
  recordScan,
  times,
} from "@/components/project-demos/attendance";
import { downloadFile } from "@/components/project-demos/download";
import styles from "./project-demo.module.css";

const angles = [
  { label: "Straight on", Icon: ScanFace },
  { label: "Turn left", Icon: ArrowLeft },
  { label: "Turn right", Icon: ArrowRight },
  { label: "Chin up", Icon: ArrowUpRight },
] as const;

export function EmployeeAttendanceDemo() {
  const [captured, setCaptured] = useState<string[]>([]);
  const [day, dispatch] = useReducer(recordScan, emptyDay);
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
          onClick={() => dispatch("match")}
        >
          Scan the enrolled employee{" "}
          <ArrowDownRight size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={!enrolled}
          onClick={() => dispatch("unknown")}
        >
          Scan an unknown person <ArrowDownRight size={16} aria-hidden="true" />
        </button>
      </div>
      <output className={styles.result}>{day.notice}</output>
      <h2>3. ERP register · 9 Apr 2026</h2>
      {day.events.length ? (
        <>
          {day.events.map((event) => (
            <dl className={styles.register} key={event}>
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
                <dd>{event}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{times[event]}</dd>
              </div>
            </dl>
          ))}
          <div className={styles.actions}>
            {day.events.length === 1 && (
              <button type="button" onClick={() => dispatch("checkout")}>
                Check out Sam
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  new Blob([exportRegister(day)], {
                    type: "text/csv;charset=utf-8",
                  }),
                  "attendance-2026-04-09.csv",
                )
              }
            >
              Download register CSV
            </button>
          </div>
        </>
      ) : (
        <p>Matched check-ins will appear here.</p>
      )}
      <h2>Review queue · {day.review === "Pending" ? 1 : 0} pending</h2>
      {day.review ? (
        <>
          <dl className={styles.register}>
            <div>
              <dt>Case</dt>
              <dd>REV-017</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>09:15</dd>
            </div>
            <div>
              <dt>Reason</dt>
              <dd>No match</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{day.review}</dd>
            </div>
          </dl>
          {day.review === "Pending" && (
            <div className={styles.actions}>
              <button type="button" onClick={() => dispatch("escalate")}>
                Flag for supervisor
              </button>
              <button type="button" onClick={() => dispatch("dismiss")}>
                Dismiss scan
              </button>
            </div>
          )}
        </>
      ) : (
        <p>Unmatched scans stay separate from the register.</p>
      )}
    </section>
  );
}
