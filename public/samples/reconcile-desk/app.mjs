import { example, formatAmount, readLedger, reconcile } from "./ledger.mjs";

const get = (id) => document.getElementById(id);
const sources = [get("book"), get("statement")];
const result = get("result");
const form = get("form");
const filters = get("filters");
const list = get("transactions");
const empty = get("empty");
const more = get("more");
const status = get("status");

const categories = [
  { id: "all", label: "All transactions" },
  { id: "mismatch", label: "Amount mismatch" },
  { id: "missing", label: "Missing" },
  { id: "duplicates", label: "Duplicate ID" },
  { id: "matched", label: "Matched" },
];

const PAGE_SIZE = 100;
const priority = new Map(categories.map(({ id }, index) => [id, index]));
let items = [];
let selected = "all";
let visibleCount = PAGE_SIZE;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function fieldError(field, message = "") {
  const error = get(`${field.id}-error`);
  error.hidden = !message;
  error.textContent = message;
  field.setAttribute("aria-invalid", String(Boolean(message)));
}

function description(item) {
  if (item.status === "duplicates") {
    const locations = [
      ["Ledger", item.book],
      ["Statement", item.statement],
    ]
      .filter(([, rows]) => rows.length > 0)
      .map(([label, rows]) => {
        const lines = rows
          .slice(0, 4)
          .map(({ line }) => line)
          .join(", ");
        return `${label} ${rows.length === 1 ? "line" : "lines"} ${lines}${rows.length > 4 ? ", …" : ""}`;
      });
    return `Review repeated IDs. ${locations.join(" · ")}.`;
  }
  if (item.status === "missing") {
    return item.book.length
      ? "Missing from the statement"
      : "Missing from your ledger";
  }
  if (item.status === "mismatch") {
    return `Statement minus ledger: ${formatAmount(item.difference)}`;
  }
  return "Both amounts agree";
}

function amountLabel(rows) {
  if (!rows.length) return "—";
  if (rows.length > 1) return `${rows.length} rows`;
  return formatAmount(rows[0].amount);
}

function renderItems() {
  const selectedItems =
    selected === "all"
      ? items
      : items.filter(({ status }) => status === selected);
  empty.hidden = selectedItems.length > 0;
  empty.textContent =
    selected === "all"
      ? "Both ledgers contain only headers."
      : "No transactions in this group.";
  more.hidden = selectedItems.length <= visibleCount;
  list.replaceChildren(
    ...selectedItems.slice(0, visibleCount).map((item) => {
      const row = element("li", "transaction");
      row.dataset.category = item.status;
      const heading = element("div", "transaction-detail");
      const headingTop = element("div", "transaction-heading");
      headingTop.append(
        element("code", "", item.id),
        element(
          "span",
          "badge",
          categories.find(({ id }) => id === item.status).label,
        ),
      );
      heading.append(headingTop, element("p", "", description(item)));

      const values = element("dl", "amounts");
      for (const [label, rows] of [
        ["Ledger", item.book],
        ["Statement", item.statement],
      ]) {
        const value = element("div", "");
        value.append(
          element("dt", "", label),
          element("dd", "", amountLabel(rows)),
        );
        values.append(value);
      }
      row.append(heading, values);
      return row;
    }),
  );
}

for (const category of categories) {
  const button = element("button", "filter");
  button.type = "button";
  button.append(
    element("span", "filter-label", category.label),
    element("span", "filter-count", "0"),
  );
  button.addEventListener("click", () => {
    selected = category.id;
    visibleCount = PAGE_SIZE;
    updateFilters();
    renderItems();
  });
  filters.append(button);
}

function updateFilters() {
  const counts = new Map();
  for (const item of items)
    counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
  for (const [index, button] of Array.from(filters.children).entries()) {
    const { id } = categories[index];
    button.setAttribute("aria-pressed", String(id === selected));
    button.lastElementChild.textContent = String(
      id === "all" ? items.length : (counts.get(id) ?? 0),
    );
  }
}

function compare(focusResult = false) {
  const ledgers = sources.map((field) => {
    try {
      const ledger = readLedger(field.value);
      fieldError(field);
      return ledger;
    } catch (error) {
      fieldError(field, error.message);
      return null;
    }
  });
  const [book, statement] = ledgers;
  if (!book || !statement) {
    result.hidden = true;
    status.textContent = "Correct the indicated CSV before comparing.";
    sources[ledgers.indexOf(null)].focus();
    return;
  }
  items = reconcile(book, statement).sort(
    (left, right) => priority.get(left.status) - priority.get(right.status),
  );
  selected = "all";
  visibleCount = PAGE_SIZE;
  const exceptions = items.filter(({ status }) => status !== "matched").length;
  const summary = `${items.length} ${items.length === 1 ? "transaction ID" : "transaction IDs"} compared · ${exceptions} to review`;
  get("summary").textContent = summary;
  updateFilters();
  renderItems();
  result.hidden = false;
  status.textContent = summary;
  if (focusResult) get("result-title").focus();
}

function loadSample() {
  for (const source of sources) {
    source.value = example[source.id];
    source.scrollTop = 0;
  }
  compare();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  compare(true);
});
get("sample").addEventListener("click", loadSample);
get("clear").addEventListener("click", () => {
  for (const source of sources) {
    source.value = "";
    fieldError(source);
  }
  result.hidden = true;
  status.textContent = "";
  sources[0].focus();
});
more.addEventListener("click", () => {
  visibleCount += PAGE_SIZE;
  renderItems();
  if (more.hidden) get("result-title").focus();
});
for (const source of sources) {
  source.addEventListener("input", () => {
    fieldError(source);
    if (result.hidden) return;
    result.hidden = true;
    status.textContent =
      "Sources edited. Compare again to refresh the results.";
  });
}
loadSample();
