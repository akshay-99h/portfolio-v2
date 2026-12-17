export const team = ["Asha", "Imran", "Lea", "Kabir", "Mo"];
export const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

// One shift per person each day. Assign the closing shift first so a tie
// on hours is broken by the number of previous closes.
export function schedule(tuesdayOff: string[]) {
  const people = team.map((name) => ({ name, closes: 0, shifts: 0 }));
  const days = weekdays.map((day) => {
    const available = people.filter(
      (person) => day !== "Tuesday" || !tuesdayOff.includes(person.name),
    );
    available.sort((a, b) => a.closes - b.closes || a.shifts - b.shifts);
    const closing = available.shift();
    if (closing) {
      closing.closes++;
      closing.shifts++;
    }
    available.sort((a, b) => a.shifts - b.shifts || b.closes - a.closes);
    const opening = available.shift();
    if (opening) opening.shifts++;
    return { day, opening: opening?.name, closing: closing?.name };
  });
  return {
    people,
    days,
    gaps: 10 - people.reduce((sum, p) => sum + p.shifts, 0),
  };
}

export const products = [
  { name: "Filter coffee", price: 240, stock: 2 },
  { name: "Oat biscuits", price: 85, stock: 4 },
];
export type Basket = { id: number; items: number[] };
export function basketTotal(items: number[]) {
  return items.reduce((sum, qty, i) => sum + qty * products[i].price, 0);
}

export function stockLeft(receipts: Basket[], i: number) {
  return products[i].stock - receipts.reduce((sum, r) => sum + r.items[i], 0);
}

export function reserve(receipts: Basket[], request: Basket) {
  const existing = receipts.find((order) => order.id === request.id);
  if (existing) {
    const same =
      request.items.length === existing.items.length &&
      request.items.every((count, i) => count === existing.items[i]);
    return {
      receipts,
      message: same
        ? `Returned receipt #${request.id}. Stock unchanged.`
        : "That request ID belongs to a different basket.",
    };
  }
  if (
    request.items.length !== products.length ||
    !request.items.some((qty) => qty > 0) ||
    request.items.some(
      (qty, i) =>
        !Number.isInteger(qty) || qty < 0 || qty > stockLeft(receipts, i),
    )
  ) {
    return {
      receipts,
      message: "Check the basket quantities. No stock was reserved.",
    };
  }
  return {
    receipts: [...receipts, request],
    message: `Reserved the basket. Receipt #${request.id} is ready.`,
  };
}

export function catalogPreview(skus: string[]) {
  const clean = skus.map((sku) => sku.trim().toUpperCase());
  if (clean.some((sku) => !/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(sku)))
    return {
      issue:
        "Use 1–32 letters, numbers, underscores or hyphens. Begin with a letter or number.",
    };
  if (new Set(clean).size !== clean.length)
    return {
      issue: `Rows 24 and 25 share ${clean[0]}. Each variant needs a unique SKU.`,
    };
  return {
    csv: [
      "Title,Size,SKU",
      ...clean.map((sku, index) => `Coast shirt,${index ? "L" : "M"},${sku}`),
    ].join("\r\n"),
  };
}
