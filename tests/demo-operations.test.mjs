import assert from "node:assert/strict";
import test from "node:test";
import {
  basketTotal,
  catalogPreview,
  reserve,
  schedule,
  stockLeft,
  team,
} from "../src/components/project-demos/operations-model.ts";

test("all 32 combinations of Tuesday availability respect coverage and one shift per day", () => {
  for (let mask = 0; mask < 32; mask++) {
    const off = team.filter((_, i) => mask & (1 << i));
    const { days, people, gaps } = schedule(off);
    assert.equal(gaps, Math.max(0, off.length - 3));
    for (const { day, opening, closing } of days) {
      if (day === "Tuesday") {
        assert.ok(!off.includes(opening));
        assert.ok(!off.includes(closing));
      }
      if (opening) assert.notEqual(opening, closing);
    }
    assert.equal(
      people.reduce((sum, p) => sum + p.shifts, 0),
      10 - gaps,
    );
  }
});
test("a reservation is atomic, retries do not double debit and edits cannot reuse an ID", () => {
  const request = { id: 1, items: [2, 1] };
  const { receipts } = reserve([], request);
  assert.equal(basketTotal(request.items), 565);
  assert.equal(stockLeft(receipts, 0), 0);
  assert.equal(stockLeft(receipts, 1), 3);
  assert.match(reserve(receipts, request).message, /Returned receipt/);
  assert.match(
    reserve(receipts, { id: 1, items: [0, 1] }).message,
    /different basket/,
  );
  for (const items of [[1, 1], [0, 4], [0, 0], [-1, 1], [0, 0.5], [1]]) {
    assert.equal(reserve(receipts, { id: 2, items }).receipts, receipts);
  }
  assert.equal(reserve(receipts, { id: 2, items: [0, 3] }).receipts.length, 2);
});
test("only unique, CSV-safe stock identifiers are exported", () => {
  for (const sku of [
    " a ",
    "A",
    "",
    "-B",
    "=1+1",
    "B,1",
    "B\n2",
    "+300",
    "@test",
  ]) {
    assert.equal(catalogPreview(["A", sku]).csv, undefined);
  }
  assert.equal(
    catalogPreview(["coast-m", "coast-l"]).csv,
    "Title,Size,SKU\r\nCoast shirt,M,COAST-M\r\nCoast shirt,L,COAST-L",
  );
});
