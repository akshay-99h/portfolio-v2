"use client";

import {
  ArrowRight,
  Blocks,
  Cloud,
  Code2,
  Database,
  GitBranch,
  LockKeyhole,
  type LucideIcon,
  Server,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import {
  type CapabilityKind,
  type PortfolioMode,
  portfolioContent,
} from "./content";
import styles from "./portfolio.module.css";

const capabilityIcons: Record<CapabilityKind, LucideIcon> = {
  applications: Code2,
  backend: Server,
  data: Database,
  delivery: GitBranch,
  access: ShieldCheck,
  compliance: Blocks,
  privacy: LockKeyhole,
  cloud: Cloud,
};

export function CapabilityPanel({ mode }: { mode: PortfolioMode }) {
  const [selected, setSelected] = useState(0);
  const { capabilities } = portfolioContent[mode];
  const active = capabilities[selected];
  const Icon = capabilityIcons[active.kind];

  return (
    <section className={styles.panel} aria-labelledby="capabilities-title">
      <h2 id="capabilities-title" className={styles.panelTitle}>
        Capabilities
      </h2>
      <fieldset className={styles.selectors}>
        <legend className="sr-only">Choose a capability</legend>
        {capabilities.map((capability, index) => {
          const ItemIcon = capabilityIcons[capability.kind];
          return (
            <button
              key={capability.kind}
              type="button"
              aria-pressed={selected === index}
              aria-controls="capability-detail"
              onClick={() => setSelected(index)}
            >
              <ItemIcon size={16} aria-hidden="true" />
              {capability.label}
            </button>
          );
        })}
      </fieldset>
      <div className={styles.panelContent} id="capability-detail">
        <div className={styles.panelCopy} aria-live="polite">
          <h3>{active.headline}</h3>
          <p>{active.description}</p>
        </div>
        <div className={styles.flow}>
          <ol aria-label={`${active.label} workflow`}>
            {active.flow.map((name, index) => (
              <li key={name}>
                {index === 1 && <Icon size={19} aria-hidden="true" />}
                {name}
                {index < active.flow.length - 1 && (
                  <ArrowRight
                    className={styles.flowArrow}
                    size={13}
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
          </ol>
          <ul className={styles.focus} aria-label="What we consider">
            {active.focus.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
