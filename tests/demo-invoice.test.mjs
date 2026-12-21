import assert from "node:assert/strict";
import { test } from "node:test";
import {
  advanceInvoice,
  duplicateInvoice,
  exampleInvoice,
  invoiceTotal,
  saveInvoice,
} from "../src/components/project-demos/invoice-model.ts";

test("the A4 preview and the register share the same total and validation", () => {
  assert.equal(invoiceTotal(exampleInvoice), 6000);
  assert.equal(invoiceTotal({ ...exampleInvoice, qa: true }), 7000);
  for (const fields of [
    { hours: 25 },
    { hours: 0 },
    { rate: "0" },
    { rate: "1e5" },
    { rate: "-1" },
    { rate: "2.2" },
    { rate: "1234567" },
    { client: "  " },
    { due: "" },
    { due: "2026-02-31" },
  ]) {
    const invalid = { ...exampleInvoice, ...fields };
    assert.equal(invoiceTotal(invalid), null);
    assert.deepEqual(saveInvoice([], invalid), []);
  }
});

test("updating a draft preserves its number and sent documents stay locked", () => {
  const saved = saveInvoice([], exampleInvoice);
  const edited = saveInvoice(saved, { ...exampleInvoice, hours: 5 });
  assert.equal(edited.length, 1);
  const sent = advanceInvoice(edited, 8);
  assert.equal(sent[0].status, "Sent");
  assert.equal(saveInvoice(sent, exampleInvoice), sent);
  const paid = advanceInvoice(sent, 8);
  assert.equal(paid[0].status, "Paid");
  assert.equal(advanceInvoice(paid, 8)[0], paid[0]);
  const copy = duplicateInvoice(paid, paid[0]);
  assert.equal(copy.status, "Draft");
  assert.equal(copy.id, 9);
  const invoices = saveInvoice(paid, copy);
  assert.equal(duplicateInvoice(invoices, paid[0]).id, 10);
  assert.equal(invoices.length, 2);
});
