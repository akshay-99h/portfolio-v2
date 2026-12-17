"use client";

import { RotateCcw } from "lucide-react";
import { Fragment, type ReactNode, useId, useState } from "react";
import s from "./sample.module.css";

export function Sample({
  title,
  children,
  hue = 175,
}: {
  title: string;
  children: ReactNode;
  hue?: number;
}) {
  const id = useId();
  return (
    <section
      className={s.sample}
      aria-labelledby={id}
      style={{ "--tone": hue } as React.CSSProperties}
    >
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

export function Resettable({ children }: { children: ReactNode }) {
  const [iteration, restart] = useState(0);
  return (
    <div className={s.play}>
      <Fragment key={iteration}>{children}</Fragment>
      <button
        type="button"
        className={s.restart}
        onClick={() => restart((i) => i + 1)}
      >
        <RotateCcw size={15} aria-hidden="true" />
        Reset demo
      </button>
    </div>
  );
}

export function Options({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}

export function Meter({
  label,
  amount,
  total,
}: {
  label: string;
  amount: number;
  total: number;
}) {
  return (
    <div className={s.meter}>
      <span>{label}</span>
      <progress
        value={Math.min(Math.max(0, amount), total)}
        max={total}
        aria-label={label}
      />
    </div>
  );
}

export const rupees = (value: number) =>
  `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
