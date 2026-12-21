"use client";

import { Copy, Printer } from "lucide-react";
import { useState } from "react";
import s from "./invoice.module.css";
import {
  advanceInvoice,
  duplicateInvoice,
  exampleInvoice,
  type Invoice,
  invoiceTotal,
  saveInvoice,
} from "./invoice-model";
import { rupees } from "./sample";

const number = (id: number) => `INV-${String(id).padStart(3, "0")}`;
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function InvoicePage({ invoice }: { invoice: Invoice }) {
  const { id, client, due, hours, rate, qa, status } = invoice;
  const total = invoiceTotal(invoice);
  return (
    <article className={s.sheet} aria-label="A4 invoice preview">
      <div className={s.mast}>
        <span>Northline Design</span>
        <span>Sample / {status}</span>
      </div>
      <div className={s.row}>
        <h3>Invoice</h3>
        <b>{number(id)}</b>
      </div>
      <div className={s.row}>
        <div>
          <small>Bill to</small>
          <b>{client.trim() || "Client name"}</b>
        </div>
        <div>
          <small>Payment due</small>
          <b>
            {due && Number.isFinite(Date.parse(due))
              ? dateFormat.format(new Date(due))
              : "Select a date"}
          </b>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Service</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Development</td>
            <td>{hours} h</td>
            <td>{total !== null && rupees(Number(rate))}</td>
            <td>{total !== null && rupees(hours * Number(rate))}</td>
          </tr>
          {qa && (
            <tr>
              <td>QA review</td>
              <td>1</td>
              <td>₹1,000</td>
              <td>₹1,000</td>
            </tr>
          )}
        </tbody>
      </table>
      <div className={s.sum}>
        <span>Total · INR</span>
        <strong>{total !== null ? rupees(total) : "Incomplete"}</strong>
      </div>
      <div className={s.foot}>
        <span>
          {status === "Paid" ? "Payment received" : "Pay by the due date above"}
        </span>
        <span>1 / 1</span>
      </div>
    </article>
  );
}

export function InvoiceDesk() {
  const [records, setRecords] = useState<Invoice[]>([]);
  const [current, select] = useState(exampleInvoice);
  const [filter, setFilter] = useState("All");
  const [zoom, enlarge] = useState(false);
  const draft = current.status === "Draft";
  const saved = records.find((item) => item.id === current.id);
  const dirty = current !== saved;
  const valid = invoiceTotal(current) !== null;
  const matches = records.filter(
    (item) => filter === "All" || item.status === filter,
  );
  function update(change: Partial<Invoice>) {
    select({ ...current, ...change });
  }
  function store() {
    if (!valid) return;
    setRecords(saveInvoice(records, current));
    setFilter("All");
  }
  function advance() {
    const next = advanceInvoice(records, current.id);
    setRecords(next);
    select(next.find((item) => item.id === current.id) ?? current);
    setFilter("All");
  }

  return (
    <section className={s.desk} aria-label="Invoice editor">
      <div className={s.work}>
        <div className={s.editor}>
          <div className={s.row}>
            <h2>{number(current.id)}</h2>
            <output>
              {dirty
                ? "Unsaved draft"
                : current.status === "Sent"
                  ? "Sent · Outstanding"
                  : current.status === "Draft"
                    ? "Draft saved"
                    : "Paid"}
            </output>
          </div>
          <fieldset disabled={!draft}>
            <label>
              Client name
              <input
                maxLength={42}
                value={current.client}
                onChange={(e) => update({ client: e.target.value })}
              />
            </label>
            <label>
              Payment due
              <input
                type="date"
                min="0001-01-01"
                max="9999-12-31"
                value={current.due}
                onChange={(e) => update({ due: e.target.value })}
              />
            </label>
            <label>
              Development · {current.hours}{" "}
              {current.hours === 1 ? "hour" : "hours"}
              <input
                type="range"
                min={1}
                max={24}
                value={current.hours}
                onChange={(e) => update({ hours: Number(e.target.value) })}
              />
            </label>
            <label>
              Hourly rate (₹)
              <input
                inputMode="numeric"
                maxLength={6}
                value={current.rate}
                onChange={(e) => update({ rate: e.target.value })}
              />
            </label>
            <label className={s.check}>
              <input
                type="checkbox"
                checked={current.qa}
                onChange={(e) => update({ qa: e.target.checked })}
              />
              Add QA review · ₹1,000
            </label>
          </fieldset>
          {!valid && (
            <p role="alert">
              Include the client, due date and a whole rupee rate from ₹1 to
              ₹9,99,999.
            </p>
          )}
          {dirty ? (
            <div className={s.row}>
              <button
                className={s.primary}
                disabled={!valid}
                type="button"
                onClick={store}
              >
                {saved ? "Update draft" : "Save draft"}
              </button>
              {(saved || records.length > 0) && (
                <button
                  type="button"
                  onClick={() => select(saved ?? records[0])}
                >
                  Discard changes
                </button>
              )}
            </div>
          ) : (
            <div className={s.row}>
              {current.status !== "Paid" && (
                <button className={s.primary} type="button" onClick={advance}>
                  {draft ? "Mark as sent" : "Mark as paid"}
                </button>
              )}
              <button
                type="button"
                onClick={() => select(duplicateInvoice(records, current))}
              >
                <Copy size={16} aria-hidden />
                Duplicate
              </button>
            </div>
          )}
          <small>
            This register lasts until you leave or reset the demo. Marking an
            invoice as sent won’t email anyone.
          </small>
        </div>
        <div className={s.preview}>
          <div className={s.row}>
            <button
              type="button"
              aria-pressed={zoom}
              onClick={() => enlarge(!zoom)}
            >
              {zoom ? "Fit page" : "Zoom in"}
            </button>
            <button
              type="button"
              disabled={!valid}
              onClick={() => window.print()}
            >
              <Printer size={16} aria-hidden />
              Print / PDF
            </button>
          </div>
          <div className={s.paperTray}>
            <div className={zoom ? s.zoom : s.page}>
              <InvoicePage invoice={current} />
            </div>
          </div>
        </div>
      </div>
      <div className={s.register}>
        <div className={s.row}>
          <h2>Invoice register</h2>
          <select
            aria-label="Filter invoices"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All invoices</option>
            <option value="Draft">Drafts</option>
            <option value="Sent">Outstanding</option>
            <option value="Paid">Paid</option>
          </select>
        </div>
        {!records.length ? (
          <p>Save a draft to start your register.</p>
        ) : !matches.length ? (
          <p>No invoices in this view.</p>
        ) : (
          <>
            {dirty && (
              <p>
                Save or discard your changes before opening another invoice.
              </p>
            )}
            {matches.map((item) => (
              <button
                key={item.id}
                className={s.entry}
                type="button"
                aria-current={current.id === item.id}
                disabled={dirty}
                onClick={() => select(item)}
              >
                <b>{number(item.id)}</b>
                <span>{item.client}</span>
                <span>{item.status}</span>
                <b>{rupees(invoiceTotal(item) ?? 0)}</b>
              </button>
            ))}
          </>
        )}
      </div>
    </section>
  );
}
