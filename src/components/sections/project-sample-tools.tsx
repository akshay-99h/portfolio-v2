"use client";

import { ArrowDown, ArrowUp, Check, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";

import styles from "./project-demo.module.css";

const rides = [
  { id: "early", destination: "Noida Sector 62", time: "08:10", seats: 2 },
  {
    id: "metro",
    destination: "Noida Electronic City",
    time: "08:40",
    seats: 1,
  },
  { id: "late", destination: "Noida Sector 62", time: "09:15", seats: 3 },
];

export function CarpoolSample() {
  const [destination, setDestination] = useState("");
  const [requested, setRequested] = useState<string[]>([]);
  const matches = rides.filter(
    (ride) => !destination || ride.destination === destination,
  );

  return (
    <section className={styles.demo} aria-labelledby="rides-heading">
      <h2 id="rides-heading">Departing PG2</h2>
      <label className={styles.field}>
        Destination
        <select
          value={destination}
          onChange={(event) => setDestination(event.target.value)}
        >
          <option value="">All destinations</option>
          {[...new Set(rides.map((ride) => ride.destination))].map((place) => (
            <option key={place}>{place}</option>
          ))}
        </select>
      </label>
      <ul className={styles.sampleList}>
        {matches.map((ride) => {
          const pending = requested.includes(ride.id);
          return (
            <li key={ride.id}>
              <div>
                <strong>{ride.destination}</strong>
                <p>
                  {ride.time} · {ride.seats} open{" "}
                  {ride.seats === 1 ? "seat" : "seats"}
                </p>
              </div>
              <button
                type="button"
                className={styles.reset}
                aria-pressed={pending}
                onClick={() =>
                  setRequested((previous) =>
                    pending
                      ? previous.filter((id) => id !== ride.id)
                      : [...previous, ride.id],
                  )
                }
              >
                {pending ? "Cancel request" : "Request seat"}
              </button>
            </li>
          );
        })}
      </ul>
      <output className={styles.progress}>
        {requested.length === 0
          ? "No seat requests."
          : `${requested.length} pending ${requested.length === 1 ? "request" : "requests"}. Waiting for driver approval.`}
      </output>
    </section>
  );
}

const initialLinks = ["Portfolio", "Newsletter", "Contact"];

export function LinkProfileSample() {
  const [name, setName] = useState("Mira Rao");
  const [order, setOrder] = useState(initialLinks);
  const [dark, setDark] = useState(false);

  function move(index: number, offset: number) {
    setOrder((previous) => {
      const next = [...previous];
      const target = index + offset;
      if (target < 0 || target >= next.length) return previous;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <section className={styles.demo} aria-labelledby="links-heading">
      <h2 id="links-heading">Edit the profile</h2>
      <div className={styles.sampleColumns}>
        <div className={styles.sampleEditor}>
          <label className={styles.field}>
            Display name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={32}
            />
          </label>
          <label className={styles.field}>
            Theme
            <select
              value={dark ? "dark" : "light"}
              onChange={(event) => setDark(event.target.value === "dark")}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <ol className={styles.sampleList}>
            {order.map((link, index) => (
              <li key={link}>
                {link}
                <div className={styles.inlineActions}>
                  <button
                    type="button"
                    className={styles.iconButton}
                    disabled={index === 0}
                    aria-label={`Move ${link} up`}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={styles.iconButton}
                    disabled={index === order.length - 1}
                    aria-label={`Move ${link} down`}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown size={16} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <section
          className={styles.profilePreview}
          data-dark={dark}
          aria-label="Profile preview"
        >
          <strong>{name.trim() || "Your name"}</strong>
          <ol aria-label="Profile links">
            {order.map((link) => (
              <li key={link}>{link}</li>
            ))}
          </ol>
        </section>
      </div>
    </section>
  );
}

const cohorts = [
  { date: "6 April", count: 25, week1: 15, week2: 10 },
  { date: "13 April", count: 30, week1: 21, week2: 12 },
  { date: "20 April", count: 20, week1: 10, week2: null },
];

export function CohortSample() {
  const [period, setPeriod] = useState<"week1" | "week2">("week1");

  return (
    <section className={styles.demo} aria-labelledby="cohort-heading">
      <h2 id="cohort-heading">Returning users by cohort</h2>
      <label className={styles.field}>
        Week since first visit
        <select
          value={period}
          onChange={(event) =>
            setPeriod(event.target.value === "week1" ? "week1" : "week2")
          }
        >
          <option value="week1">Week 1</option>
          <option value="week2">Week 2</option>
        </select>
      </label>
      <ul className={styles.sampleList}>
        {cohorts.map((cohort) => {
          const returned = cohort[period];
          const percent =
            returned === null
              ? null
              : Math.round((returned / cohort.count) * 100);
          return (
            <li key={cohort.date}>
              <div>
                <strong>{cohort.date}</strong>
                <p>
                  {returned === null
                    ? "Observation window still open"
                    : `${returned} of ${cohort.count} users returned`}
                </p>
              </div>
              {percent !== null && <strong>{percent}%</strong>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const rounds = [
  { sequence: "Leaf · Flower · Leaf · ?", correct: "Flower" },
  { sequence: "Flower · Leaf · Flower · ?", correct: "Leaf" },
  { sequence: "Leaf · Leaf · Flower · Leaf · Leaf · ?", correct: "Flower" },
];

export function PatternGardenSample() {
  const [round, setRound] = useState(0);
  const [feedback, setFeedback] = useState("");
  const complete = round === rounds.length;

  return (
    <section className={styles.demo} aria-labelledby="garden-heading">
      <h2 id="garden-heading">Pattern Garden</h2>
      {complete ? (
        <>
          <output className={styles.result}>
            <strong>Garden complete. You solved all three patterns.</strong>
          </output>
          <button
            type="button"
            className={styles.reset}
            onClick={() => {
              setRound(0);
              setFeedback("");
            }}
          >
            <RotateCcw size={16} aria-hidden="true" /> Play again
          </button>
        </>
      ) : (
        <>
          <p>
            Round {round + 1} of {rounds.length}
          </p>
          <div className={styles.sequence}>{rounds[round].sequence}</div>
          <div className={styles.actions}>
            {["Leaf", "Flower"].map((choice) => (
              <button
                type="button"
                key={choice}
                onClick={() => {
                  if (choice === rounds[round].correct) {
                    setRound((previous) => previous + 1);
                    setFeedback("Correct. Try the next pattern.");
                  } else {
                    setFeedback("Try again. Look for the part that repeats.");
                  }
                }}
              >
                {choice}
              </button>
            ))}
          </div>
          <output className={styles.result}>{feedback}</output>
        </>
      )}
    </section>
  );
}

const checkpoints = [
  { label: "Greater Noida · 3 January 2026", x: 24, y: 37 },
  { label: "Jaipur · 29 January 2026", x: 63, y: 77 },
  { label: "Mumbai · 15 March 2026", x: 127, y: 109 },
  { label: "Kochi · 5 June 2026", x: 196, y: 145 },
  { label: "Dubai · 19 October 2026", x: 289, y: 42 },
];

export function RoutePlaybackSample() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const end = checkpoints.length - 1;
  const checkpoint = checkpoints[step];

  useEffect(() => {
    if (!playing || step === end) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step + 1 === end) setPlaying(false);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [playing, step, end]);

  const track = (points: typeof checkpoints) =>
    points.map(({ x, y }) => `${x},${y}`).join(" ");

  return (
    <section className={styles.demo} aria-labelledby="journey-heading">
      <h2 id="journey-heading">2026 journey playback</h2>
      <svg viewBox="0 0 315 174" className={styles.route} aria-hidden="true">
        <polyline
          points={track(checkpoints)}
          stroke="currentColor"
          opacity="0.25"
          strokeWidth="2"
          strokeDasharray="3 5"
          fill="none"
        />
        <polyline
          points={track(checkpoints.slice(0, step + 1))}
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
          fill="none"
        />
        {checkpoints.map(({ x, y, label }) => (
          <circle
            key={label}
            cx={x}
            cy={y}
            r="3"
            fill="currentColor"
            opacity="0.38"
          />
        ))}
        <circle cx={checkpoint.x} cy={checkpoint.y} r="7" fill="currentColor" />
      </svg>
      <output className={styles.progress}>{checkpoint.label}</output>
      <label className={styles.field}>
        Scrub through stops
        <input
          type="range"
          min={0}
          max={end}
          value={step}
          onChange={(event) => {
            setPlaying(false);
            setStep(Number(event.target.value));
          }}
        />
      </label>
      <button
        type="button"
        className={styles.reset}
        onClick={() => {
          if (step === end) setStep(0);
          setPlaying(!playing);
        }}
      >
        <Play size={16} aria-hidden="true" />{" "}
        {playing ? "Pause" : step === end ? "Replay" : "Play"}
      </button>
    </section>
  );
}

const promptLibraries = {
  verve: [
    {
      category: "First conversations",
      prompt: "What have you enjoyed learning lately?",
    },
    {
      category: "First conversations",
      prompt: "What small thing always improves your day?",
    },
    {
      category: "Reflection",
      prompt: "What habit would you like more time for?",
    },
  ],
  voxa: [
    {
      category: "Profile",
      prompt: "A small thing I get unusually excited about is…",
    },
    { category: "Caption", prompt: "A quiet morning worth keeping." },
    { category: "Caption", prompt: "The long way home was the good part." },
  ],
  relume: [
    {
      category: "Everyday",
      prompt: "When did you feel especially supported this week?",
    },
    {
      category: "Memories",
      prompt: "What moment from our first year still makes you smile?",
    },
    {
      category: "Looking ahead",
      prompt: "What's one ordinary day you'd like us to plan together?",
    },
  ],
  flair: [
    {
      category: "Friends",
      prompt: "What is a tiny skill you could teach the group in five minutes?",
    },
    {
      category: "Friends",
      prompt: "What is the best thing you've borrowed from a friend?",
    },
    {
      category: "Get to know",
      prompt: "What local place would you take a new friend to?",
    },
  ],
} as const;

export function PromptLibrarySample({
  library,
}: {
  library: keyof typeof promptLibraries;
}) {
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const matches = promptLibraries[library].filter(
    ({ category, prompt }) =>
      (!showSaved || saved.includes(prompt)) &&
      `${category} ${prompt}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );

  return (
    <section className={styles.demo} aria-labelledby="prompt-heading">
      <h2 id="prompt-heading">Sample library</h2>
      <label className={styles.field}>
        Search prompts
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by topic or phrase"
        />
      </label>
      <button
        type="button"
        className={styles.reset}
        aria-pressed={showSaved}
        onClick={() => setShowSaved(!showSaved)}
      >
        {showSaved ? "Show all prompts" : `Show saved (${saved.length})`}
      </button>
      {matches.length === 0 ? (
        <p>No prompts match this view.</p>
      ) : (
        <ul className={styles.sampleList}>
          {matches.map(({ category, prompt }) => {
            const selected = saved.includes(prompt);
            return (
              <li key={prompt}>
                <div>
                  <p>{category}</p>
                  <strong>{prompt}</strong>
                </div>
                <button
                  className={styles.reset}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setSaved((previous) =>
                      selected
                        ? previous.filter((entry) => entry !== prompt)
                        : [...previous, prompt],
                    )
                  }
                >
                  {selected && <Check size={16} aria-hidden="true" />}{" "}
                  {selected ? "Saved" : "Save"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const homes = [
  { name: "Lakeview Residency", area: "Bellandur", beds: 2, rent: 52000 },
  { name: "Maple Court", area: "HSR Layout", beds: 2, rent: 48000 },
  { name: "Parkside Studio", area: "HSR Layout", beds: 1, rent: 27000 },
];

const rentFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function PropertySearchSample() {
  const [area, setArea] = useState("");
  const [budget, setBudget] = useState(60000);
  const [saved, setSaved] = useState<string[]>([]);
  const matches = homes.filter(
    (home) => (!area || home.area === area) && home.rent <= budget,
  );

  return (
    <section className={styles.demo} aria-labelledby="homes-heading">
      <h2 id="homes-heading">Browse Bengaluru rentals</h2>
      <div className={styles.sampleColumns}>
        <label className={styles.field}>
          Neighbourhood
          <select
            value={area}
            onChange={(event) => setArea(event.target.value)}
          >
            <option value="">All neighbourhoods</option>
            <option>Bellandur</option>
            <option>HSR Layout</option>
          </select>
        </label>
        <label className={styles.field}>
          Monthly budget
          <select
            value={budget}
            onChange={(event) => setBudget(Number(event.target.value))}
          >
            {[30000, 50000, 60000].map((limit) => (
              <option value={limit} key={limit}>
                {rentFormat.format(limit)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <output className={styles.progress}>
        {matches.length}{" "}
        {matches.length === 1 ? "matching home" : "matching homes"} ·{" "}
        {saved.length} shortlisted
      </output>
      <ul className={styles.sampleList}>
        {matches.map((home) => {
          const shortlisted = saved.includes(home.name);
          return (
            <li key={home.name}>
              <div>
                <strong>{home.name}</strong>
                <p>
                  {home.area} · {home.beds} BHK · {rentFormat.format(home.rent)}
                  /month
                </p>
              </div>
              <button
                type="button"
                className={styles.reset}
                aria-pressed={shortlisted}
                onClick={() =>
                  setSaved((previous) =>
                    shortlisted
                      ? previous.filter((name) => name !== home.name)
                      : [...previous, home.name],
                  )
                }
              >
                {shortlisted ? "Saved" : "Shortlist"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
