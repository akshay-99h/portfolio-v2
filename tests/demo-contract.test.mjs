import { deepEqual, equal, match, throws } from "node:assert/strict";
import { test } from "node:test";
import {
  compareContracts,
  readContract,
} from "../public/samples/api-contract-desk/contract.mjs";
import {
  baselineSample,
  proposedSample,
} from "../public/samples/api-contract-desk/sample.mjs";

const json = (paths, extras = {}) =>
  JSON.stringify({ openapi: "3.1.0", ...extras, paths });
const query = (name, required = false) => ({ name, in: "query", required });
const compare = (baseline, proposed) =>
  compareContracts(readContract(baseline), readContract(proposed));

test("the sample shows two breaking changes and an added endpoint", () => {
  const result = compare(
    JSON.stringify(baselineSample),
    JSON.stringify(proposedSample),
  );
  equal(result.length, 3);
  deepEqual(
    result.map(({ severity }) => severity),
    ["breaking", "breaking", "addition"],
  );
  match(result[0].title, /required query parameter “warehouse”/);
  match(result[1].path, /\/label$/);
  match(result[2].path, /\/events$/);
});

test("validates each field without relying on the document to provide valid JSON", () => {
  throws(() => readContract(""), /Paste/);
  throws(() => readContract("{'openapi': '3.0.0'}"), /valid JSON/);
  throws(() => readContract('{"swagger":"2.0","paths":{}}'), /OpenAPI 3/);
  throws(() => readContract('{"openapi":"3.0.0","paths":[]}'), /paths object/);
  throws(
    () =>
      readContract(
        json({ "/x": { get: { parameters: [query("q"), query("q")] } } }),
      ),
    /more than once/,
  );
  throws(
    () => readContract(json({ "/x": { get: { responses: [] } } })),
    /responses must be an object/,
  );
  throws(() => readContract(`${" ".repeat(2_000_000)}{}`), /limit/);
});

test("path parameters are inherited and operation parameters override them", () => {
  const baseline = json({
    "/x": {
      parameters: [query("limit", true)],
      get: { parameters: [query("limit")] },
      post: {},
    },
  });
  const proposed = json({
    "/x": { parameters: [query("limit", true)], get: {}, post: {} },
  });
  const result = compare(baseline, proposed);
  equal(result.length, 1);
  equal(result[0].severity, "breaking");
  equal(result[0].method, "GET");
});

test("local parameter references resolve and header names are case-insensitive", () => {
  const before = json({
    "/x": { get: { parameters: [{ in: "header", name: "X-Client" }] } },
  });
  const after = json(
    {
      "/x": {
        get: { parameters: [{ $ref: "#/components/parameters/client~1name" }] },
      },
    },
    {
      components: {
        parameters: { "client/name": { in: "header", name: "x-client" } },
      },
    },
  );
  deepEqual(compare(before, after), []);
});

test("unresolved external, local, and circular references call for review", () => {
  const baseline = json({ "/x": { get: {} } });
  for (const reference of [
    "external.json#/x",
    "#/missing",
    "#/components/parameters/loop",
  ]) {
    const proposed = json(
      {
        "/x": { get: { parameters: [{ $ref: reference }] } },
      },
      {
        components: {
          parameters: { loop: { $ref: "#/components/parameters/loop" } },
        },
      },
    );
    const result = compare(baseline, proposed);
    equal(result.length, 1);
    equal(result[0].severity, "review");
    match(result[0].title, /reference/);
  }
});

test("a referenced path suppresses speculative additions or removals", () => {
  const baseline = json({ "/x": { get: {} } });
  const proposed = json({ "/x": { $ref: "#/components/pathItems/shared" } });
  const result = compare(baseline, proposed);
  equal(result.length, 1);
  equal(result[0].severity, "review");
  equal(result[0].path, "/x");
});

test("a required request body is a breaking change and status changes need review", () => {
  const baseline = json({ "/x": { post: { responses: { 200: {} } } } });
  const proposed = json(
    {
      "/x": {
        post: {
          requestBody: { $ref: "#/components/requestBodies/test" },
          responses: { 201: {} },
        },
      },
    },
    { components: { requestBodies: { test: { required: true } } } },
  );
  const result = compare(baseline, proposed);
  deepEqual(
    result.map(({ severity }) => severity),
    ["breaking", "review", "review"],
  );
});

test("matching contracts return an empty supported-change list", () => {
  const raw = JSON.stringify(baselineSample);
  deepEqual(compare(raw, raw), []);
});
