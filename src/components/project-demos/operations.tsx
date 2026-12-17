"use client";

import { useState } from "react";
import {
  type Basket,
  basketTotal,
  catalogPreview,
  products,
  reserve,
  schedule,
  stockLeft,
  team,
} from "./operations-model";
import { Meter, Options, rupees, Sample } from "./sample";
import s from "./sample.module.css";

export function CafeRota() {
  const [off, setOff] = useState(team.slice(0, 2));
  const [metric, setMetric] = useState("Closing shifts");
  const { people, days, gaps } = schedule(off);
  return (
    <Sample title="Tuesday availability" hue={164}>
      <div className={s.actions}>
        {team.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={!off.includes(name)}
            onClick={() =>
              setOff(
                off.includes(name)
                  ? off.filter((n) => n !== name)
                  : [...off, name],
              )
            }
          >
            {name} · {off.includes(name) ? "Off" : "Available"}
          </button>
        ))}
      </div>
      <div className={s.columns}>
        <div className={s.stack}>
          <h3>Opening / Closing</h3>
          <ul>
            {days.map(({ day, opening, closing }) => (
              <li key={day}>
                <strong className={day === "Tuesday" ? s.highlight : undefined}>
                  {day}
                </strong>{" "}
                {opening ?? "Unfilled"} / {closing ?? "Unfilled"}
              </li>
            ))}
          </ul>
        </div>
        <div className={s.stack}>
          <Options
            label="Workload"
            options={["Closing shifts", "Hours"]}
            value={metric}
            onChange={setMetric}
          />
          {people.map((person) => {
            const hours = metric === "Hours";
            const value = hours ? person.shifts * 6 : person.closes;
            return (
              <Meter
                key={person.name}
                label={`${person.name} · ${value}${hours ? " h" : ""}`}
                amount={value}
                total={hours ? 30 : 5}
              />
            );
          })}
        </div>
      </div>
      <output>
        {10 - gaps} of 10 shifts covered.{" "}
        {gaps
          ? "Tuesday needs at least two available people."
          : "Six hours per shift, one shift per person per day."}
      </output>
    </Sample>
  );
}

export function BasketDesk() {
  const [items, setItems] = useState([2, 0]);
  const [receipts, setReceipts] = useState<Basket[]>([]);
  const [message, setMessage] = useState("");
  function submit(request: Basket) {
    const reply = reserve(receipts, request);
    setMessage(reply.message);
    if (receipts !== reply.receipts) {
      setItems([0, 0]);
      setReceipts(reply.receipts);
    }
  }
  const last = receipts.at(-1);
  return (
    <Sample title="Reserve stock" hue={145}>
      <ul>
        {products.map(({ name, price }, i) => {
          const left = stockLeft(receipts, i);
          function adjust(step: number) {
            setItems(items.map((qty, j) => (i === j ? qty + step : qty)));
            setMessage("");
          }
          return (
            <li key={name}>
              <div>
                <strong>{name}</strong>
                <small>
                  {rupees(price)} · {left} available
                </small>
              </div>
              <div className={s.actions}>
                <button
                  type="button"
                  aria-label={`Remove one ${name}`}
                  disabled={!items[i]}
                  onClick={() => adjust(-1)}
                >
                  −
                </button>
                <strong>{items[i]}</strong>
                <button
                  type="button"
                  aria-label={`Add one ${name}`}
                  disabled={items[i] >= left}
                  onClick={() => adjust(1)}
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className={s.actions}>
        <button
          type="button"
          className={s.primary}
          disabled={!items.some(Boolean)}
          onClick={() => submit({ id: receipts.length + 1, items })}
        >
          Reserve basket · {rupees(basketTotal(items))}
        </button>
        <button
          type="button"
          disabled={!last}
          onClick={() => last && submit(last)}
        >
          Retry last request
        </button>
      </div>
      <output>{message}</output>
      {receipts.length > 0 && (
        <ul>
          {receipts.map((r) => (
            <li key={r.id}>
              <div>
                Receipt #{r.id}
                <small>
                  {r.items
                    .map((qty, i) => qty && `${qty} × ${products[i].name}`)
                    .filter(Boolean)
                    .join(", ")}
                </small>
              </div>
              <strong>{rupees(basketTotal(r.items))}</strong>
            </li>
          ))}
        </ul>
      )}
    </Sample>
  );
}

export function CatalogImport() {
  const [rows, setRows] = useState(["COAST-BLU-M", "COAST-BLU-M"]);
  const { issue, csv } = catalogPreview(rows);
  return (
    <Sample title="Coast shirt · Blue" hue={150}>
      <div className={s.columns}>
        {["M", "L"].map((size, i) => (
          <label key={size}>
            Row {24 + i} · Size {size}
            <input
              value={rows[i]}
              maxLength={32}
              onChange={(e) =>
                setRows(rows.map((sku, j) => (i === j ? e.target.value : sku)))
              }
              spellCheck={false}
            />
          </label>
        ))}
      </div>
      <output>{issue ?? "Two distinct variants are ready to export."}</output>
      {csv ? (
        <>
          <pre>{csv}</pre>
          <a
            className={s.primary}
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`}
            download="coast-variants.csv"
          >
            Download CSV
          </a>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setRows(["COAST-BLU-M", "COAST-BLU-L"])}
        >
          Use size-based SKUs
        </button>
      )}
    </Sample>
  );
}

export function InvoiceDesk() {
  const [client, setClient] = useState("Ridge Works");
  const [hours, setHours] = useState(3);
  const [rate, setRate] = useState("2000");
  const [extra, setExtra] = useState(false);
  const [saved, setSaved] = useState(false);
  const valid = /^[1-9]\d{0,5}$/.test(rate) && !!client.trim();
  const total = hours * Number(rate) + (extra ? 1000 : 0);
  return (
    <Sample title="Invoice editor" hue={247}>
      <div className={s.columns}>
        <div className={s.stack}>
          <label>
            Client name
            <input
              value={client}
              maxLength={42}
              disabled={saved}
              onChange={(e) => setClient(e.target.value)}
            />
          </label>
          <label>
            Development · {hours} hours
            <input
              type="range"
              min="1"
              max="24"
              value={hours}
              disabled={saved}
              onChange={(e) => setHours(Number(e.target.value))}
            />
          </label>
          <label>
            Hourly rate (₹)
            <input
              inputMode="numeric"
              maxLength={6}
              value={rate}
              disabled={saved}
              onChange={(e) => setRate(e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              disabled={saved}
              checked={extra}
              onChange={(e) => setExtra(e.target.checked)}
            />
            Add QA review · ₹1,000
          </label>
          <button
            type="button"
            className={s.primary}
            disabled={!valid}
            onClick={() => setSaved(!saved)}
          >
            {saved ? "Edit draft" : "Save sample draft"}
          </button>
        </div>
        <div className={s.result} aria-live="polite">
          <div className={s.row}>
            <b>INV-008</b>
            {saved ? "Saved draft" : "Preview"}
          </div>
          <div className={s.row}>
            <strong>{client}</strong>
            <small>Due 30 Apr 2026</small>
          </div>
          {valid ? (
            <>
              <div className={s.row}>
                Development · {hours} h
                <strong>{rupees(hours * Number(rate))}</strong>
              </div>
              {extra && (
                <div className={s.row}>
                  QA review<strong>₹1,000</strong>
                </div>
              )}
              <div className={s.row}>
                Total<strong className={s.amount}>{rupees(total)}</strong>
              </div>
            </>
          ) : (
            <p>Enter a client and a whole rupee amount above zero.</p>
          )}
        </div>
      </div>
    </Sample>
  );
}

const stories = [
  {
    title: "A faster export for large files",
    source: "Release log",
    score: 96,
    note: "Product release · Direct source",
    copy: "A new streaming export lets teams save large reports one batch at a time.",
  },
  {
    title: "Designing tools for slower networks",
    source: "Field Notes",
    score: 82,
    note: "Commentary · Editor pick",
    copy: "A field test looks at what happens when a connection drops during checkout.",
  },
  {
    title: "Inside a weekend map project",
    source: "City Desk",
    score: 71,
    note: "Community · Local focus",
    copy: "Volunteers traced tree cover on three neighbourhood walking routes.",
  },
];
export function EditorialInbox() {
  const [items, setItems] = useState<number[]>([]);
  const [minimum, setMinimum] = useState(70);
  const [preview, setPreview] = useState(false);
  return (
    <Sample
      title={preview ? "The Weekly · Issue 12" : "Editorial inbox"}
      hue={32}
    >
      {preview ? (
        <ol>
          {items.map((i) => (
            <li className={s.stack} key={stories[i].title}>
              <div>
                <h3>{stories[i].title}</h3>
                <p>{stories[i].copy}</p>
                <small>{stories[i].source}</small>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <>
          <label>
            Minimum story score · {minimum}
            <input
              type="range"
              min="70"
              max="95"
              step="5"
              value={minimum}
              onChange={(e) => setMinimum(Number(e.target.value))}
            />
          </label>
          <ul>
            {stories.map(
              ({ title, note, score }, i) =>
                score >= minimum && (
                  <li key={title}>
                    <div>
                      <small>
                        {score}/100 · {note}
                      </small>
                      <strong>{title}</strong>
                    </div>
                    <button
                      type="button"
                      aria-pressed={items.includes(i)}
                      onClick={() =>
                        setItems(
                          items.includes(i)
                            ? items.filter((j) => i !== j)
                            : [...items, i],
                        )
                      }
                    >
                      {items.includes(i)
                        ? `Remove #${items.indexOf(i) + 1}`
                        : "Add to issue"}
                    </button>
                  </li>
                ),
            )}
          </ul>
        </>
      )}
      <button
        type="button"
        className={s.primary}
        disabled={!items.length}
        onClick={() => setPreview(!preview)}
      >
        {preview ? "Back to inbox" : `Preview issue (${items.length})`}
      </button>
    </Sample>
  );
}
