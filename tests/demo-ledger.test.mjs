import { deepEqual, equal, throws } from "node:assert/strict";
import { test } from "node:test";
import {
  example,
  formatAmount,
  readLedger,
  reconcile,
} from "../public/samples/reconcile-desk/ledger.mjs";

const csv = (rows) => `transaction_id,amount\n${rows}`;
const compare = (book, statement) =>
  reconcile(readLedger(csv(book)), readLedger(csv(statement)));

test("sample produces every supported outcome", () => {
  const matches = reconcile(
    readLedger(example.book),
    readLedger(example.statement),
  );
  deepEqual(
    matches.map(({ status }) => status),
    [
      "matched",
      "mismatch",
      "matched",
      "matched",
      "duplicates",
      "missing",
      "missing",
    ],
  );
});

test("amount arithmetic uses exact minor units", () => {
  equal(compare("L1,0.1", "L1,0.10")[0].difference, 0n);
  equal(
    compare("L1,999999999999999999.00", "L1,999999999999999999.01")[0]
      .difference,
    1n,
  );
  equal(compare("L1,9.10", "L1,9.12")[0].difference, 2n);
  equal(formatAmount(-123456n), "−1,234.56");
});

test("ID case and leading zeros remain significant", () => {
  const result = compare("003,2", "3,2");
  deepEqual(
    result.map(({ id }) => id),
    ["003", "3"],
  );
  equal(
    result.every(({ status }) => status === "missing"),
    true,
  );
  equal(compare("Item,7", "item,7").length, 2);
});

test("a repeated ID is ambiguous even when all amounts agree", () => {
  equal(compare("L1,1\nL1,1", "L1,1")[0].status, "duplicates");
  equal(compare("", "L1,1\nL1,1")[0].status, "duplicates");
});

test("missing results identify which source has the transaction", () => {
  const [ledgerOnly, statementOnly] = compare("L1,7", "S1,7");
  equal(ledgerOnly.book[0].amount, 700n);
  deepEqual(ledgerOnly.statement, []);
  deepEqual(statementOnly.book, []);
  equal(statementOnly.statement[0].amount, 700n);
});

test("CSV supports a BOM, CRLF, extra columns, quoted commas, and newlines", () => {
  const raw =
    '\uFEFFamount,transaction_id,note\r\n"2.12","T,1","a\r\nb"\r\n0,"T""2",none';
  const result = readLedger(raw);
  equal(result.get("T,1")[0].amount, 212n);
  equal(result.get('T"2')[0].line, 4);
});

test("CSV rejects malformed lines, headers, and amounts with the appropriate message", () => {
  throws(() => readLedger("id,amount\nL1,10"), /transaction_id/);
  throws(() => readLedger(csv("L1")), /Line 2.*number of values/);
  throws(() => readLedger(csv("L1,2.001")), /Line 2.*amount/);
  throws(() => readLedger(csv('L1,"2.00')), /Line 2.*quoted/);
  throws(() => readLedger(csv(",2.00")), /Line 2.*ID/);
});

test("both header-only sources produce an empty result", () => {
  deepEqual(compare("", ""), []);
});
