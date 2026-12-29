"use client";

import { Check, Wrench } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { MODELS, PAINTS, type VehicleSpec } from "@/lib/data/garage";
import styles from "./garage-picker.module.css";

export function GaragePicker({
  vehicleSpec,
  onChange,
  onSave,
  onCancel,
}: {
  vehicleSpec: VehicleSpec;
  onChange: (spec: VehicleSpec) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const color = PAINTS.find((option) => option.hex === vehicleSpec.paint);
  useEffect(() => {
    const panel = dialog.current;
    panel?.showModal();
    return () => panel?.close();
  }, []);

  return (
    <dialog
      className={styles.panel}
      ref={dialog}
      aria-labelledby={title}
      onCancel={onCancel}
    >
      <header>
        <h2 id={title}>
          <Wrench size={16} aria-hidden="true" /> Garage
        </h2>
        <span aria-live="polite">{color?.label}</span>
      </header>
      <fieldset className={styles.bodies}>
        <legend className="sr-only">Vehicle</legend>
        {MODELS.map(({ id, label }) => (
          <label key={id}>
            <input
              type="radio"
              name="vehicle"
              checked={id === vehicleSpec.body}
              onChange={() => onChange({ ...vehicleSpec, body: id })}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className={styles.paints}>
        <legend className="sr-only">Paint finish</legend>
        {PAINTS.map(({ hex, label }) => (
          <label key={hex} title={label}>
            <input
              type="radio"
              aria-label={label}
              name="paint"
              checked={hex === vehicleSpec.paint}
              onChange={() => onChange({ ...vehicleSpec, paint: hex })}
            />
            <span style={{ backgroundColor: hex }} />
          </label>
        ))}
      </fieldset>
      <footer>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" onClick={onSave}>
          <Check size={17} aria-hidden="true" /> Save &amp; drive
        </button>
      </footer>
    </dialog>
  );
}
