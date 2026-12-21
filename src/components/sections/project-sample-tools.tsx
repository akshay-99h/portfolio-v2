"use client";

import { useState } from "react";

import styles from "./project-demo.module.css";

const homes = [
  { name: "Lakeview Residency", area: "Bellandur", beds: 2, rent: 52000 },
  { name: "Maple Court", area: "HSR Layout", beds: 2, rent: 48000 },
  { name: "Parkside", area: "HSR Layout", beds: 1, rent: 27000 },
];

const rentFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

type Enquiry = { name: string; homes: string; status: string; history: string };
const brokerQueue: Enquiry[] = [
  {
    name: "Nina K.",
    homes: "Maple Court",
    status: "Overdue",
    history: "Asked for a weekend viewing two days ago.",
  },
  {
    name: "Rohan P.",
    homes: "Parkside",
    status: "Due today",
    history: "Requested a call about the deposit yesterday.",
  },
];
const times = ["Today at 16:00", "Tomorrow at 10:30", "Saturday at 11:00"];

export function PropertySearchSample() {
  const [area, setArea] = useState("");
  const [budget, setBudget] = useState(60000);
  const [saved, setSaved] = useState<string[]>([]);
  const [desk, showDesk] = useState(false);
  const [queue, updateQueue] = useState(brokerQueue);
  const [selected, selectLead] = useState(brokerQueue[0].name);
  const [time, setTime] = useState(times[1]);
  const [notice, setNotice] = useState("");
  const lead = queue.find((item) => item.name === selected) ?? queue[0];

  function submitSample() {
    const name = "Sample renter";
    const entry = {
      name,
      homes: saved.join(", "),
      status: "New enquiry",
      history: "Requested a viewing from the shortlist.",
    };
    updateQueue([entry, ...queue.filter((item) => item.name !== name)]);
    selectLead(name);
    setNotice("The local broker desk received your sample shortlist.");
    showDesk(true);
  }

  function recordAction(called: boolean) {
    const status = called ? "Call logged" : `Follow up · ${time}`;
    const history = called
      ? "Spoke about a viewing and confirmed availability."
      : `Scheduled a callback for ${time.toLowerCase()}.`;
    const updated = queue.filter((item) => item.name !== lead.name);
    updateQueue([...updated, { ...lead, status, history }]);
    selectLead(updated[0]?.name ?? lead.name);
    setNotice(`${lead.name} · ${status}`);
  }

  const matches = homes.filter(
    (home) => (!area || home.area === area) && home.rent <= budget,
  );

  return (
    <section className={styles.demo} aria-labelledby="homes-heading">
      <h2 id="homes-heading">
        {desk ? "Broker follow-ups" : "Browse Bengaluru rentals"}
      </h2>
      <div className={styles.actions}>
        <button
          type="button"
          aria-pressed={!desk}
          onClick={() => showDesk(false)}
        >
          Property search
        </button>
        <button
          type="button"
          aria-pressed={desk}
          onClick={() => showDesk(true)}
        >
          Broker desk · {queue.length}
        </button>
      </div>
      {desk ? (
        <>
          <output className={styles.result}>{notice}</output>
          <div className={styles.sampleColumns}>
            <div className={styles.sampleEditor}>
              {queue.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  className={styles.reset}
                  aria-pressed={item.name === selected}
                  onClick={() => selectLead(item.name)}
                >
                  {item.name} · {item.status}
                </button>
              ))}
            </div>
            <div className={styles.sampleEditor}>
              <strong>
                {lead.name} · {lead.homes}
              </strong>
              <p>{lead.history}</p>
              <label className={styles.field}>
                Next callback
                <select value={time} onChange={(e) => setTime(e.target.value)}>
                  {times.map((slot) => (
                    <option key={slot}>{slot}</option>
                  ))}
                </select>
              </label>
              <div className={styles.actions}>
                <button type="button" onClick={() => recordAction(false)}>
                  Schedule follow-up
                </button>
                <button type="button" onClick={() => recordAction(true)}>
                  Log sample call
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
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
          {saved.length > 0 && (
            <button
              type="button"
              className={styles.reset}
              onClick={submitSample}
            >
              Open shortlist in broker desk
            </button>
          )}
          {!matches.length && (
            <p>
              No homes within that budget here. Raise the limit or try a
              different neighbourhood.
            </p>
          )}
          <ul className={styles.sampleList}>
            {matches.map((home) => {
              const shortlisted = saved.includes(home.name);
              return (
                <li key={home.name}>
                  <div>
                    <strong>{home.name}</strong>
                    <p>
                      {home.area} · {home.beds} BHK ·{" "}
                      {rentFormat.format(home.rent)}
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
        </>
      )}
    </section>
  );
}
