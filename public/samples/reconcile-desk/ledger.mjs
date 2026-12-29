const MAX_LENGTH = 350_000;
const MAX_ROWS = 5_000;

function scanCSV(input) {
  const text = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const records = [];
  let fields = [];
  let field = "";
  let line = 1;
  let startLine = 1;
  let state = "plain";

  function nextField() {
    fields.push(field);
    state = "plain";
    field = "";
  }

  function nextRecord() {
    nextField();
    if (fields.length !== 1 || fields[0].trim())
      records.push({ fields, line: startLine });
    if (records.length > MAX_ROWS + 1)
      throw new Error(
        `Use at most ${MAX_ROWS.toLocaleString()} transaction rows.`,
      );
    fields = [];
    startLine = line + 1;
  }

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (state === "quoted") {
      if (char !== '"') {
        if (char === "\n") line += 1;
        field += char;
      } else if (text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        state = "closed";
      }
    } else if (char === ",") {
      nextField();
    } else if (char === "\n") {
      nextRecord();
      line += 1;
    } else if (state === "closed") {
      throw new Error(
        `Line ${line}: expected a comma or line ending after the quoted value.`,
      );
    } else if (char === '"') {
      if (field.length)
        throw new Error(
          `Line ${line}: start a quoted value immediately after the comma.`,
        );
      state = "quoted";
    } else {
      field += char;
    }
  }

  if (state === "quoted")
    throw new Error(`Line ${startLine}: close the quoted value.`);
  if (field || fields.length || state === "closed") nextRecord();
  return records;
}

function parseAmount(input, line) {
  const match = /^(-?)(\d{1,18})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match)
    throw new Error(
      `Line ${line}: use an amount like 24.50 or -7.25, without a currency symbol or grouping comma.`,
    );
  const [, minus, whole, fraction = ""] = match;
  const minor = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  return minus ? -minor : minor;
}

export function formatAmount(minor) {
  const magnitude = minor < 0n ? -minor : minor;
  const whole = magnitude / 100n;
  const fraction = (magnitude % 100n).toString().padStart(2, "0");
  return `${minor < 0n ? "−" : ""}${whole.toLocaleString("en-US")}.${fraction}`;
}

export function readLedger(input) {
  if (typeof input !== "string" || !input.trim())
    throw new Error("Paste CSV with transaction_id and amount columns.");
  if (input.length > MAX_LENGTH)
    throw new Error("This CSV exceeds the 350,000-character limit.");
  const [header, ...rows] = scanCSV(input);
  if (!header)
    throw new Error("Add a header row with transaction_id and amount.");
  const columns = header.fields.map((name) => name.trim().toLowerCase());
  const idIndex = columns.indexOf("transaction_id");
  const amountIndex = columns.indexOf("amount");
  if (
    idIndex < 0 ||
    amountIndex < 0 ||
    idIndex !== columns.lastIndexOf("transaction_id") ||
    amountIndex !== columns.lastIndexOf("amount")
  ) {
    throw new Error(
      "Use exactly one transaction_id column and one amount column.",
    );
  }

  const transactions = new Map();
  for (const { fields, line } of rows) {
    if (fields.length !== columns.length)
      throw new Error(
        `Line ${line}: the number of values does not match the header.`,
      );
    const id = fields[idIndex].trim();
    if (id.length === 0) throw new Error(`Line ${line}: add a transaction ID.`);
    if (id.length > 128)
      throw new Error(
        `Line ${line}: shorten the transaction ID to 128 characters or fewer.`,
      );
    const transaction = {
      line,
      amount: parseAmount(fields[amountIndex], line),
    };
    const existing = transactions.get(id);
    if (existing) existing.push(transaction);
    else transactions.set(id, [transaction]);
  }
  return transactions;
}

export function reconcile(book, statement) {
  const ids = new Set([...book.keys(), ...statement.keys()]);
  return Array.from(ids, (id) => {
    const original = book.get(id) ?? [];
    const imported = statement.get(id) ?? [];
    const comparison = { id, book: original, statement: imported };
    if (original.length > 1 || imported.length > 1)
      return { ...comparison, status: "duplicates" };
    if (!original.length || !imported.length)
      return { ...comparison, status: "missing" };
    const difference = imported[0].amount - original[0].amount;
    return {
      ...comparison,
      status: difference === 0n ? "matched" : "mismatch",
      difference,
    };
  });
}

export const example = {
  book: `transaction_id,amount
T-1041,89.00
T-1042,210.50
T-1043,32.20
T-1044,-18.75
T-1045,49.00
T-1045,49.00
T-1046,15.00`,
  statement: `transaction_id,amount
T-1041,89.00
T-1042,215.50
T-1043,32.20
T-1044,-18.75
T-1045,49.00
T-1047,24.00`,
};
