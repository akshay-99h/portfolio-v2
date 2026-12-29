import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bandFor,
  rankFiles,
  saturate,
  scoreFile,
  sensitivityOf,
  topReasons,
} from "../src/components/project-demos/diffguard/risk.ts";

function signals(overrides = {}) {
  return {
    path: "src/module.ts",
    addedLines: 10,
    deletedLines: 2,
    hunks: 1,
    binary: false,
    history: { commits: 1, authors: 1, daysSinceLastChange: 10 },
    fanIn: 0,
    hasNearbyTest: true,
    isTest: false,
    isGenerated: false,
    ...overrides,
  };
}

describe("saturate", () => {
  it("maps zero to zero and the half point to one half", () => {
    assert.equal(saturate(0, 10), 0);
    assert.equal(saturate(10, 10), 0.5);
  });

  it("never reaches 1 but keeps increasing", () => {
    const small = saturate(100, 10);
    const large = saturate(1000, 10);
    assert.ok(small < large);
    assert.ok(large < 1);
  });

  it("treats negative input as zero", () => {
    assert.equal(saturate(-5, 10), 0);
  });
});

describe("sensitivityOf", () => {
  it("flags authentication paths", () => {
    const result = sensitivityOf("src/auth/session.ts");
    assert.equal(result.score, 1);
    assert.ok(result.labels.includes("authentication"));
  });

  it("compounds when several concerns appear in one path", () => {
    const single = sensitivityOf("src/config/app.ts");
    const compound = sensitivityOf("src/billing/config/secret-token.ts");
    assert.ok(compound.score > single.score);
    assert.ok(compound.labels.length > 1);
  });

  it("returns zero for ordinary paths", () => {
    assert.equal(sensitivityOf("src/components/button.tsx").score, 0);
  });

  it("never exceeds one", () => {
    const result = sensitivityOf(
      "src/auth/billing/migration/secret/permission/config/deploy.sql",
    );
    assert.ok(result.score <= 1);
  });
});

describe("bandFor", () => {
  it("uses the documented thresholds", () => {
    assert.equal(bandFor(0), "low");
    assert.equal(bandFor(19.9), "low");
    assert.equal(bandFor(20), "moderate");
    assert.equal(bandFor(44.9), "moderate");
    assert.equal(bandFor(45), "elevated");
    assert.equal(bandFor(69.9), "elevated");
    assert.equal(bandFor(70), "high");
    assert.equal(bandFor(100), "high");
  });
});

describe("scoreFile", () => {
  it("keeps scores inside 0-100", () => {
    const extreme = scoreFile(
      signals({
        path: "src/auth/billing/migration.sql",
        addedLines: 5000,
        deletedLines: 5000,
        hunks: 300,
        fanIn: 400,
        hasNearbyTest: false,
        history: { commits: 500, authors: 40, daysSinceLastChange: 3000 },
      }),
    );

    assert.ok(extreme.score <= 100);
    assert.ok(extreme.score > 70);
    assert.equal(extreme.band, "high");
  });

  it("scores a tiny well-tested change as low risk", () => {
    const result = scoreFile(
      signals({ addedLines: 2, deletedLines: 0, hunks: 1 }),
    );
    assert.equal(result.band, "low");
  });

  it("ranks a widely imported module above an isolated one", () => {
    const isolated = scoreFile(signals({ fanIn: 0 }));
    const central = scoreFile(signals({ fanIn: 40 }));
    assert.ok(central.score > isolated.score);
  });

  it("penalises code with no nearby test", () => {
    const tested = scoreFile(signals({ addedLines: 200, hasNearbyTest: true }));
    const untested = scoreFile(
      signals({ addedLines: 200, hasNearbyTest: false }),
    );
    assert.ok(untested.score > tested.score);
    assert.ok(
      untested.modifiers.some((modifier) => modifier.name === "no-tests"),
    );
  });

  it("discounts generated files hard", () => {
    const source = scoreFile(
      signals({ addedLines: 4000, deletedLines: 4000, hunks: 200 }),
    );
    const generated = scoreFile(
      signals({
        path: "pnpm-lock.yaml",
        addedLines: 4000,
        deletedLines: 4000,
        hunks: 200,
        isGenerated: true,
      }),
    );

    assert.ok(generated.score < source.score / 3);
    assert.equal(generated.band, "low");
  });

  it("does not apply the untested penalty to generated files", () => {
    const generated = scoreFile(
      signals({
        path: "dist/bundle.js",
        isGenerated: true,
        hasNearbyTest: false,
      }),
    );
    assert.ok(
      !generated.modifiers.some((modifier) => modifier.name === "no-tests"),
    );
  });

  it("discounts test files relative to the code they cover", () => {
    const production = scoreFile(signals({ addedLines: 300 }));
    const test = scoreFile(
      signals({ path: "src/module.test.ts", addedLines: 300, isTest: true }),
    );
    assert.ok(test.score < production.score);
  });

  it("gives binary files a size signal despite having no line counts", () => {
    const binary = scoreFile(
      signals({
        path: "assets/logo.png",
        binary: true,
        addedLines: 0,
        deletedLines: 0,
      }),
    );
    const size = binary.contributions.find(
      (contribution) => contribution.signal === "size",
    );
    assert.ok(size);
    assert.ok(size.points > 0);
    assert.match(size.reason, /binary/);
  });

  it("treats a brand new file as having no history rather than crashing", () => {
    const result = scoreFile(
      signals({
        history: { commits: 0, authors: 0, daysSinceLastChange: null },
      }),
    );
    assert.ok(Number.isFinite(result.score));
    assert.ok(
      result.contributions.some((contribution) =>
        /new file/.test(contribution.reason),
      ),
    );
  });

  it("orders contributions by how much they mattered", () => {
    const result = scoreFile(
      signals({ path: "src/auth/login.ts", fanIn: 30, addedLines: 400 }),
    );
    const points = result.contributions.map(
      (contribution) => contribution.points,
    );
    assert.deepEqual(
      points,
      [...points].sort((a, b) => b - a),
    );
  });
});

describe("rankFiles", () => {
  it("sorts by descending score", () => {
    const ranked = rankFiles([
      signals({ path: "src/small.ts", addedLines: 1 }),
      signals({
        path: "src/auth/session.ts",
        addedLines: 400,
        fanIn: 20,
        hasNearbyTest: false,
      }),
    ]);

    assert.equal(ranked[0].path, "src/auth/session.ts");
    assert.ok(ranked[0].score > ranked[1].score);
  });

  it("is stable for identical scores", () => {
    const input = [
      signals({ path: "src/b.ts" }),
      signals({ path: "src/a.ts" }),
      signals({ path: "src/c.ts" }),
    ];

    const first = rankFiles(input).map((file) => file.path);
    const second = rankFiles([...input].reverse()).map((file) => file.path);

    assert.deepEqual(first, second);
    assert.deepEqual(first, ["src/a.ts", "src/b.ts", "src/c.ts"]);
  });

  it("breaks score ties on fan-in before path", () => {
    const ranked = rankFiles([
      signals({ path: "src/a.ts", fanIn: 0 }),
      signals({ path: "src/z.ts", fanIn: 5 }),
    ]);

    assert.equal(ranked[0].path, "src/z.ts");
  });

  it("returns an empty list for no changes", () => {
    assert.deepEqual(rankFiles([]), []);
  });
});

describe("topReasons", () => {
  it("surfaces the untested warning alongside signal reasons", () => {
    const risk = scoreFile(
      signals({
        path: "src/billing/charge.ts",
        addedLines: 300,
        hasNearbyTest: false,
      }),
    );
    const reasons = topReasons(risk);
    assert.ok(reasons.some((reason) => /no test file/.test(reason)));
    assert.ok(reasons.length > 1);
  });

  it("reads naturally for counts of one", () => {
    const risk = scoreFile(
      signals({
        addedLines: 1,
        deletedLines: 0,
        fanIn: 1,
        history: { commits: 1, authors: 1, daysSinceLastChange: 10 },
      }),
    );
    const reasons = risk.contributions.map(
      (contribution) => contribution.reason,
    );
    assert.ok(reasons.includes("1 line changed"));
    assert.ok(reasons.includes("1 file imports this"));
    assert.ok(reasons.includes("1 commit in the lookback window"));
  });

  it("omits signals that contributed nothing", () => {
    const risk = scoreFile(
      signals({ addedLines: 1, deletedLines: 0, hunks: 1, fanIn: 0 }),
    );
    assert.ok(!topReasons(risk).some((reason) => /0 file/.test(reason)));
  });
});
