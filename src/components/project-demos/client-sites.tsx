"use client";

import { useState } from "react";
import { Options, rupees, Sample } from "./sample";
import s from "./sample.module.css";

const orders = [
  {
    id: "XP-108",
    kitchen: "Copper Kettle",
    basket: "2 vegetable wraps",
    amount: 380,
    state: 0,
  },
  {
    id: "XP-109",
    kitchen: "Basil & Lime",
    basket: "1 garden pizza",
    amount: 495,
    state: 3,
  },
  {
    id: "XP-110",
    kitchen: "The Rice House",
    basket: "2 rice bowls",
    amount: 560,
    state: 2,
  },
];
const stages = [
  "12 min late",
  "ETA requested",
  "Out for delivery",
  "Delivered",
  "Archived",
];
const nextActions = [
  "Request a status check",
  "Confirm courier pickup",
  "Confirm delivery",
  "Archive order",
];
const history = [
  "Pickup window missed",
  "Kitchen asked for an updated pickup time",
  "Pickup confirmed by courier",
  "Delivery confirmed",
  "Removed from the active queue",
];

export function OrderQueue() {
  const [status, setStatus] = useState(orders.map((order) => order.state));
  const [archived, setArchived] = useState(false);
  const visible = orders.filter((_, i) => (status[i] === 4) === archived);
  const [last, setLast] = useState("");
  return (
    <Sample title="Dispatch desk" hue={36}>
      <div className={s.actions}>
        {[false, true].map((tab) => (
          <button
            key={String(tab)}
            type="button"
            aria-pressed={tab === archived}
            onClick={() => setArchived(tab)}
          >
            {tab ? "Archive" : "Open queue"} ·{" "}
            {status.filter((n) => (n === 4) === tab).length}
          </button>
        ))}
      </div>
      <ul>
        {visible.map((order) => {
          const index = orders.indexOf(order);
          const state = status[index];
          return (
            <li key={order.id}>
              <div>
                <small>
                  {order.id} · {order.kitchen}
                </small>
                <strong>
                  {order.basket} · {rupees(order.amount)}
                </strong>
                <p className={s.highlight}>{stages[state]}</p>
              </div>
              {state < 4 ? (
                <button
                  type="button"
                  onClick={() => {
                    setStatus(status.map((n, i) => (i === index ? n + 1 : n)));
                    setLast(`${order.id} · ${history[state + 1]}`);
                  }}
                >
                  {nextActions[state]}
                </button>
              ) : (
                <span>Proof of delivery on file</span>
              )}
            </li>
          );
        })}
      </ul>
      {!visible.length && (
        <p>
          {archived
            ? "No archived orders yet."
            : "All deliveries have been filed."}
        </p>
      )}
      <output>{last}</output>
    </Sample>
  );
}

// Catalogue names from the ZenIMF public product directory. No pricing or customer data.
const plans = [
  ["Term Life", "Term Life Insurance"],
  ["Health Insurance", "Health Insurance"],
  ["Investment", "ULIP & SIP Plans"],
  ["Retirement", "Retirement Plans"],
  ["Motor Insurance", "2 Wheeler Insurance"],
  ["Health Insurance", "Family Health Cover"],
  ["Travel Insurance", "Travel Insurance"],
  ["Term Life", "Return of Premium"],
  ["Child Investment", "Child Savings Plan"],
  ["Term Life", "Term Plans for Women"],
  ["Business Insurance", "Employee Group Cover"],
  ["Home Insurance", "Home Insurance"],
  ["Investment", "ULIP Plans"],
  ["Mutual Funds", "Mutual Funds"],
  ["Term Life", "Life Insurance for Housewives"],
  ["Health Insurance", "1 Day Coverage"],
  ["Health Insurance", "Critical Illness Insurance"],
  ["Health Insurance", "Personal Accident"],
  ["Motor Insurance", "Commercial Vehicles"],
  ["Business Insurance", "Marine Insurance"],
  ["Business Insurance", "Professional Indemnity for Doctors"],
  ["Business Insurance", "Directors & Officers Liability"],
  ["Business Insurance", "Workmen Compensation"],
  ["Others", "Personal Cyber Insurance"],
  ["Loans", "Personal Loan"],
  ["Loans", "Car Loan"],
  ["Loans", "Loan Against Property"],
  ["Loans", "Business Loan"],
  ["Loans", "Home Loan"],
] as const;
const categories = [
  "All products",
  ...new Set(plans.map(([category]) => category)),
];
export function ZenDirectory() {
  const [category, setCategory] = useState(categories[0]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [draft, setDraft] = useState(false);
  const matches = plans.filter(
    ([group, name]) =>
      (category === categories[0] || category === group) &&
      name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function toggle(name: string) {
    setDraft(false);
    setSelected(
      selected.includes(name)
        ? selected.filter((item) => item !== name)
        : [...selected, name],
    );
  }
  return (
    <Sample title="Plans, loans & funds" hue={251}>
      <div className={s.columns}>
        <Options
          label="Product category"
          options={categories}
          value={category}
          onChange={setCategory}
        />
        <label>
          Find a product
          <input
            type="search"
            value={query}
            placeholder="Try home or family"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className={s.columns}>
        <div className={s.stack}>
          <small>
            {matches.length} of {plans.length} products
          </small>
          <ul className={s.scrollList}>
            {matches.map(([group, name]) => (
              <li key={name}>
                <label>
                  <input
                    type="checkbox"
                    checked={selected.includes(name)}
                    disabled={selected.length >= 3 && !selected.includes(name)}
                    onChange={() => toggle(name)}
                  />
                  <span>
                    {name}
                    <small>{group}</small>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
        <div className={s.stack}>
          <h3>Enquiry shortlist · {selected.length}/3</h3>
          {selected.length === 0 ? (
            <p>Select up to three products to put together a single enquiry.</p>
          ) : (
            <ul>
              {selected.map((name) => (
                <li key={name}>
                  {name}
                  <button
                    type="button"
                    aria-label={`Remove ${name}`}
                    onClick={() => toggle(name)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className={s.primary}
            disabled={!selected.length}
            onClick={() => setDraft(!draft)}
          >
            {draft ? "Hide draft" : "Preview enquiry"}
          </button>
          {draft && (
            <output>
              Could you explain the requirements, charges and next steps for{" "}
              {selected.join(", ")}?
              <small>Sample draft only. No enquiry was sent.</small>
            </output>
          )}
        </div>
      </div>
    </Sample>
  );
}

const paths = {
  "Find work": [
    "Worker registration",
    "Check verification steps",
    "Choose a training session",
    "Placement support",
  ],
  "Hire support": [
    "Household enquiry",
    "Describe the role",
    "Discuss terms and hours",
    "Request an introduction",
  ],
  "Join training": [
    "Training enquiry",
    "Choose a skill",
    "Pick a session",
    "Confirm attendance",
  ],
};
export function FoundationIntake() {
  const [route, select] = useState<keyof typeof paths>("Find work");
  const [role, setRole] = useState("Housekeeping");
  const [slot, setSlot] = useState("Weekday mornings");
  const [review, setReview] = useState(false);
  return (
    <Sample title="Garima Setu Foundation" hue={166}>
      <div className={s.actions}>
        {(Object.keys(paths) as (keyof typeof paths)[]).map((item) => (
          <button
            type="button"
            key={item}
            aria-pressed={item === route}
            onClick={() => {
              select(item);
              setReview(false);
            }}
          >
            {item}
          </button>
        ))}
      </div>
      <div className={s.columns}>
        <ol>
          {paths[route].map((step, i) => (
            <li key={step}>
              <span>
                <b className={s.highlight}>0{i + 1}</b>　{step}
              </span>
            </li>
          ))}
        </ol>
        {review ? (
          <div className={s.stack}>
            <output>
              <strong>{paths[route][0]}</strong>
              {role} · {slot}
              <small>
                Preview only. No personal data has been collected or sent.
              </small>
            </output>
            <button type="button" onClick={() => setReview(false)}>
              Edit enquiry
            </button>
          </div>
        ) : (
          <div className={s.stack}>
            <Options
              label={route === "Join training" ? "Skill" : "Role"}
              options={["Housekeeping", "Cooking", "Care support"]}
              value={role}
              onChange={setRole}
            />
            <Options
              label="Availability"
              options={["Weekday mornings", "Weekday evenings", "Weekends"]}
              value={slot}
              onChange={setSlot}
            />
            <button
              type="button"
              className={s.primary}
              onClick={() => setReview(true)}
            >
              Review sample enquiry
            </button>
          </div>
        )}
      </div>
    </Sample>
  );
}

const cities = ["Jaipur", "Mumbai", "Bengaluru"];
const services = ["Standard", "Express"];
export function CourierQuotes() {
  const [to, setTo] = useState(cities[0]);
  const [weight, setWeight] = useState(2);
  const [service, setService] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const base = 60 + 35 * cities.indexOf(to) + 18 * Math.ceil(weight * 2);
  const prices = [base, Math.round(base * 1.6)];
  return (
    <Sample title="Send a parcel from New Delhi" hue={228}>
      {confirmed ? (
        <>
          <output>
            <strong>Sample booking · SC-271</strong>New Delhi to {to} · {weight}{" "}
            kg · {services[service]} · {rupees(prices[service])}
            <small>
              No courier will be dispatched and no payment was taken.
            </small>
          </output>
          <button type="button" onClick={() => setConfirmed(false)}>
            Edit parcel
          </button>
        </>
      ) : (
        <>
          <div className={s.columns}>
            <Options
              label="Destination"
              value={to}
              onChange={setTo}
              options={cities}
            />
            <label>
              Parcel weight · {weight} kg
              <input
                type="range"
                min="0.5"
                max="20"
                step="0.5"
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
              />
            </label>
          </div>
          <div className={s.columns}>
            {services.map((name, i) => (
              <button
                key={name}
                type="button"
                aria-pressed={i === service}
                onClick={() => setService(i)}
              >
                {name} · {i ? "1–2 days" : "3–5 days"} · {rupees(prices[i])}
              </button>
            ))}
          </div>
          <div className={s.row}>
            <span>
              Sample total
              <strong className={s.amount}>{rupees(prices[service])}</strong>
            </span>
            <button
              type="button"
              className={s.primary}
              onClick={() => setConfirmed(true)}
            >
              Preview booking
            </button>
          </div>
        </>
      )}
    </Sample>
  );
}
