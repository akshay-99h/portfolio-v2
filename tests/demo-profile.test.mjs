import assert from "node:assert/strict";
import { test } from "node:test";
import {
  reorder,
  restoreProfile,
  sample,
  validAddress,
} from "../src/components/project-demos/profile/model.ts";

test("profile order, theme and labels survive saving without changing the sample", () => {
  const edited = { ...sample, dark: true, links: reorder(sample.links, 1, -1) };
  assert.deepEqual(restoreProfile(JSON.stringify(edited)), edited);
  assert.equal(edited.links[0].label, "Newsletter");
  assert.equal(sample.links[0].label, "Portfolio");
  assert.deepEqual(reorder(sample.links, 0, -1), sample.links);
});
test("corrupt drafts and invalid destinations cannot enter a board", () => {
  for (const address of [
    "",
    "javascript:void(0)",
    "ftp://example.org",
    "https://a:b@example.org",
    "mailto:bad",
    "not a link",
  ])
    assert.equal(validAddress(address), false);
  for (const raw of [
    "{",
    null,
    "[]",
    JSON.stringify({ ...sample, links: [sample.links[0], sample.links[0]] }),
    JSON.stringify({
      ...sample,
      links: [{ ...sample.links[0], address: "data:,test" }],
    }),
  ])
    assert.equal(restoreProfile(raw), null);
});
