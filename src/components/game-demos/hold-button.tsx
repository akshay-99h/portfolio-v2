"use client";

import type { ReactNode } from "react";

export function HoldButton({
  children,
  label,
  onHold,
}: {
  children: ReactNode;
  label: string;
  onHold: (held: boolean) => void;
}) {
  return (
    <button
      className="game-button"
      type="button"
      aria-label={label}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        onHold(true);
      }}
      onPointerUp={() => onHold(false)}
      onPointerCancel={() => onHold(false)}
      onLostPointerCapture={() => onHold(false)}
    >
      {children}
    </button>
  );
}
