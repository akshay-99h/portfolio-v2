import assert from "node:assert/strict";
import { test } from "node:test";
import {
  promptList,
  promptTopics,
} from "../src/components/project-demos/prompts.ts";

for (const library of ["voxa", "flair", "verve", "relume"]) {
  test(`${library} has browsable topics and searchable favorites`, () => {
    const all = promptList(library, "", "", null);
    assert.equal(new Set(all.map((item) => item[1])).size, all.length);
    for (const topic of promptTopics(library)) {
      const results = promptList(library, topic, "", null);
      assert.ok(results.length >= 2);
      const [, text] = results[0];
      assert.deepEqual(promptList(library, topic, text.toUpperCase(), [text]), [
        results[0],
      ]);
      assert.deepEqual(promptList(library, topic, "", []), []);
    }
    if (library === "flair") assert.ok(all.every((item) => item[2]));
  });
}

test("Voxa can find a saved caption by its edited text", () => {
  const [item] = promptList("voxa", "Caption", "", null);
  const text = item[1];
  const drafts = { [text]: "Another Sunday at the bouldering gym" };
  assert.deepEqual(promptList("voxa", "", "Bouldering", [text], drafts), [
    item,
  ]);
  assert.deepEqual(promptList("voxa", "", "Bouldering", [], drafts), []);
});
