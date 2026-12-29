"use client";

import { useState } from "react";
import { rankFiles, topReasons } from "./diffguard/risk";
import { Meter, Options, Sample } from "./sample";
import s from "./sample.module.css";

const files = [
  {
    path: "src/auth/permissions.ts",
    addedLines: 88,
    deletedLines: 43,
    hunks: 5,
    history: { commits: 12, authors: 5, daysSinceLastChange: 2 },
    fanIn: 10,
    isTest: false,
  },
  {
    path: "tests/permissions.test.ts",
    addedLines: 48,
    deletedLines: 8,
    hunks: 3,
    history: { commits: 6, authors: 3, daysSinceLastChange: 8 },
    fanIn: 0,
    isTest: true,
  },
  {
    path: "README.md",
    addedLines: 4,
    deletedLines: 1,
    hunks: 1,
    history: { commits: 1, authors: 1, daysSinceLastChange: 12 },
    fanIn: 0,
    isTest: false,
  },
];
export function DiffReview() {
  const [path, setPath] = useState(files[0].path);
  const [test, setTest] = useState(true);
  const [lines, setLines] = useState(files[0].addedLines);
  const risks = rankFiles(
    files
      .filter((file) => test || !file.isTest)
      .map((file) => ({
        ...file,
        binary: false,
        isGenerated: false,
        hasNearbyTest: file === files[0] ? test : true,
        addedLines: file === files[0] ? lines : file.addedLines,
      })),
  );
  const selected = risks.find((risk) => risk.path === path) ?? risks[0];
  return (
    <Sample title="Review queue" hue={56}>
      <div className={s.columns}>
        <label>
          Lines added to permissions.ts · {lines}
          <input
            type="range"
            min="1"
            max="800"
            value={lines}
            onChange={(e) => setLines(Number(e.target.value))}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={test}
            onChange={() => {
              setTest(!test);
              setPath(files[0].path);
            }}
          />
          Include the permission test
        </label>
      </div>
      <div className={s.columns}>
        <div className={s.stack}>
          {risks.map((risk) => (
            <button
              className={s.wide}
              key={risk.path}
              type="button"
              aria-pressed={selected.path === risk.path}
              onClick={() => setPath(risk.path)}
            >
              <code>{risk.path}</code>
              <strong>{risk.score}</strong>
            </button>
          ))}
        </div>
        <div className={s.stack} aria-live="polite">
          <Meter
            amount={selected.score}
            total={100}
            label={`${selected.score} / 100 · ${selected.band} priority`}
          />
          <ul>
            {topReasons(selected).map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      </div>
    </Sample>
  );
}

const modes = ["Managed hosting", "Existing infrastructure"];
const runtimes = ["TypeScript", "Python"];
export function DeliveryBrief() {
  const [hosting, setHosting] = useState(modes[0]);
  const [language, setLanguage] = useState(runtimes[0]);
  const [search, setSearch] = useState(false);
  const managed = hosting === modes[0],
    js = language === runtimes[0];
  const plan = [
    [
      "Application",
      js ? "Next.js" : "Django",
      js
        ? "Keep the catalogue UI and server routes in one TypeScript project."
        : "Use the admin site for product entry and Python views for the public directory.",
    ],
    [
      "Data",
      managed ? "Managed PostgreSQL" : "PostgreSQL on your network",
      managed
        ? "Hand off backups and upgrades to a managed service."
        : "Keep the product data on existing infrastructure. Assign backup ownership.",
    ],
    [
      "Search",
      search ? "Meilisearch" : "PostgreSQL full-text search",
      search
        ? "Add typo tolerance and keep a search index in sync with the database."
        : "Start with the product database so a second index service is unnecessary.",
    ],
    [
      "Deployment",
      managed ? (js ? "Vercel" : "Managed Python service") : "Docker",
      managed
        ? "Use a preview environment for every proposed change."
        : "Package the app for the team’s existing container runtime.",
    ],
  ];
  return (
    <Sample title="Product directory" hue={220}>
      <div className={s.columns}>
        <Options
          label="Delivery approach"
          value={hosting}
          options={modes}
          onChange={setHosting}
        />
        <Options
          label="Team language"
          value={language}
          options={runtimes}
          onChange={setLanguage}
        />
      </div>
      <label>
        <input
          type="checkbox"
          checked={search}
          onChange={() => setSearch(!search)}
        />
        Support typo-tolerant search
      </label>
      <ol aria-live="polite">
        {plan.map(([stage, tool, note]) => (
          <li key={stage}>
            <div>
              <small>{stage}</small>
              <strong>{tool}</strong>
              <p>{note}</p>
            </div>
          </li>
        ))}
      </ol>
    </Sample>
  );
}

export function ReviewEdit() {
  const [status, setStatus] = useState<"pending" | "applied" | "rejected">(
    "pending",
  );
  const [command, setCommand] = useState("pnpm dev");
  const before = "npm run start";
  const next = command.trim();
  const applied = status === "applied";
  return (
    <Sample title="README.md" hue={200}>
      <div className={s.columns}>
        <div className={s.stack}>
          <small>Current file · In memory</small>
          <pre>{`## Local preview\n\nInstall dependencies and run\n$ ${applied ? next : before}`}</pre>
        </div>
        <div className={s.stack}>
          <label>
            Proposed command
            <input
              value={command}
              disabled={status !== "pending"}
              maxLength={58}
              onChange={(e) => setCommand(e.target.value)}
            />
          </label>
          <pre>
            − {before}
            {"\n"}
            <span className={s.highlight}>+ {next}</span>
          </pre>
        </div>
      </div>
      <div className={s.actions}>
        {status === "pending" ? (
          <>
            <button
              type="button"
              className={s.primary}
              disabled={!next || next === before}
              onClick={() => setStatus("applied")}
            >
              Approve edit
            </button>
            <button type="button" onClick={() => setStatus("rejected")}>
              Reject
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setStatus("pending")}>
            {applied ? "Undo edit" : "Reopen review"}
          </button>
        )}
      </div>
      <output>
        {applied
          ? "Sample file updated."
          : status === "pending"
            ? "Waiting for review."
            : "Edit declined. File unchanged."}{" "}
        Commands are displayed as text and never executed.
      </output>
    </Sample>
  );
}

const phases = [
  [
    "Plan",
    "Father",
    "Split the directory review into product, search and deployment checks.",
    "Working",
  ],
  [
    "Execute",
    "Worker",
    "Collect the three sample results and attach their status.",
    "Working",
  ],
  [
    "Reflect",
    "Reviewer",
    "One check is missing a search result. Flag the gap for a second pass.",
    "Semantic",
  ],
  [
    "Store",
    "Teacher",
    "Keep the review summary and its open question.",
    "Structured",
  ],
  [
    "Repeat",
    "Father",
    "Requeue the missing search check for the next cycle.",
    "Working",
  ],
];
export function RuntimeSnapshot() {
  const [index, setIndex] = useState(2);
  const [passes, setPasses] = useState(1);
  const [phase, role, note, memory] = phases[index];
  return (
    <Sample title="Photon runtime" hue={185}>
      <div className={s.actions}>
        {phases.map(([label], i) => (
          <button
            key={label}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={s.columns}>
        <div className={s.stack} aria-live="polite">
          <small>
            Cycle {passes} · Step {index + 1} of 5
          </small>
          <strong className={s.amount}>{phase}</strong>
          <p>{note}</p>
          <button
            type="button"
            className={s.primary}
            onClick={() => {
              if (index === 4) setPasses(passes + 1);
              setIndex((index + 1) % 5);
            }}
          >
            {index === 4 ? "Next cycle" : "Step forward"}
          </button>
        </div>
        <div className={s.stack}>
          <div className={s.row}>
            Active role <strong>{role}</strong>
          </div>
          <div className={s.row}>
            Memory layer <strong>{memory}</strong>
          </div>
          <details>
            <summary>Registered tools · 1</summary>
            <pre>Father Core / bootstrap</pre>
            <p>
              Initializes the local runtime. This replay uses a sample trace and
              runs no tools.
            </p>
          </details>
        </div>
      </div>
    </Sample>
  );
}
