import { compareContracts, readContract } from "./contract.mjs";
import { baselineSample, proposedSample } from "./sample.mjs";

const byId = (id) => document.getElementById(id);
const form = byId("comparison");
const fields = [byId("baseline"), byId("proposed")];
const result = byId("result");
const report = byId("groups");
const status = byId("status");
const resultTitle = byId("result-title");

const categories = [
  { id: "breaking", label: "Breaking changes" },
  { id: "review", label: "Needs review" },
  { id: "addition", label: "Additions" },
];

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function showError(field, message = "") {
  const error = byId(`${field.id}-error`);
  error.hidden = !message;
  error.textContent = message;
  field.setAttribute("aria-invalid", String(Boolean(message)));
}

function changeGroup(category, changes) {
  const section = element("section", "change-group");
  section.dataset.severity = category.id;
  section.setAttribute("aria-labelledby", `group-${category.id}`);
  const heading = element("h3", "", category.label);
  heading.id = `group-${category.id}`;
  const header = element("div", "group-heading");
  header.append(
    heading,
    element("span", "group-total", String(changes.length)),
  );
  const list = element("ul", "change-list");

  for (const change of changes) {
    const item = element("li", "change");
    const operation = element("div", "operation");
    if (change.method)
      operation.append(element("span", "method", change.method));
    operation.append(element("code", "", change.path));
    const detail = element("div", "change-detail");
    detail.append(
      element("h4", "", change.title),
      element("p", "", change.reason),
    );
    item.append(operation, detail);
    list.append(item);
  }

  section.append(header, list);
  return section;
}

function compare({ showFocus = false } = {}) {
  const contracts = fields.map((field) => {
    try {
      const contract = readContract(field.value);
      showError(field);
      return contract;
    } catch (error) {
      showError(field, error.message);
      return null;
    }
  });
  const [baseline, proposed] = contracts;
  if (!baseline || !proposed) {
    result.hidden = true;
    status.textContent = "Check the indicated inputs to compare the contracts.";
    fields[contracts.indexOf(null)].focus();
    return;
  }

  const changes = compareContracts(baseline, proposed);
  byId("compared").textContent =
    `${baseline.title} ${baseline.version} → ${proposed.title} ${proposed.version}`;
  byId("result-count").textContent =
    `${changes.length} ${changes.length === 1 ? "change" : "changes"}`;
  report.replaceChildren();

  if (changes.length === 0) {
    report.append(
      element("p", "empty", "No changes detected by the supported checks."),
    );
  } else {
    for (const category of categories) {
      const group = changes.filter((change) => change.severity === category.id);
      if (group.length) report.append(changeGroup(category, group));
    }
  }

  result.hidden = false;
  const breaking = changes.filter(
    ({ severity }) => severity === "breaking",
  ).length;
  status.textContent = `Comparison complete. ${breaking} breaking ${breaking === 1 ? "change" : "changes"}.`;
  if (showFocus) resultTitle.focus();
}

function loadSample() {
  fields[0].value = JSON.stringify(baselineSample, null, 2);
  fields[1].value = JSON.stringify(proposedSample, null, 2);
  for (const field of fields) {
    field.scrollTop = 0;
  }
  compare();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  compare({ showFocus: true });
});
form.addEventListener("keydown", (event) => {
  if (
    !event.isComposing &&
    !event.repeat &&
    (event.ctrlKey || event.metaKey) &&
    event.key === "Enter"
  ) {
    event.preventDefault();
    form.requestSubmit();
  }
});

byId("sample").addEventListener("click", loadSample);
byId("clear").addEventListener("click", () => {
  for (const field of fields) {
    field.value = "";
    showError(field);
  }
  result.hidden = true;
  status.textContent = "";
  fields[0].focus();
});

for (const field of fields) {
  field.addEventListener("input", () => {
    showError(field);
    if (!result.hidden) {
      result.hidden = true;
      status.textContent =
        "Inputs changed. Compare again to update the results.";
    }
  });
}

loadSample();
