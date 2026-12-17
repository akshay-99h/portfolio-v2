import type {
  FileRisk,
  FileSignals,
  RiskBand,
  RiskContribution,
} from "./types.ts";

/**
 * The scoring model. Pure functions over plain data so the whole thing is
 * testable without a repository, and so a disagreement about weighting is a
 * one-line change rather than an archaeology exercise.
 */

/**
 * Saturating normalisation: `0 -> 0`, `half -> 0.5`, approaching 1 as x grows.
 *
 * Preferred over `min(x / cap, 1)` because it has no cliff — a 400-line diff
 * still scores above a 200-line one instead of both pinning at the maximum.
 */
export function saturate(value: number, half: number): number {
  if (value <= 0) return 0;
  if (half <= 0) return 1;
  return value / (value + half);
}

interface Weight {
  key: string;
  weight: number;
  /** Normalised 0-1 value for this signal. */
  value: (signals: FileSignals) => number;
  reason: (signals: FileSignals) => string;
}

/** Path fragments that historically carry more consequence when they break. */
const SENSITIVE_PATTERNS: Array<{
  pattern: RegExp;
  label: string;
  weight: number;
}> = [
  {
    pattern: /(^|\/)(auth|authn|authz|session|login|password|credential)/i,
    label: "authentication",
    weight: 1,
  },
  {
    pattern: /(^|\/)(billing|payment|invoice|checkout|subscription|pricing)/i,
    label: "billing",
    weight: 1,
  },
  {
    pattern: /(^|\/)(migration|migrate|schema)/i,
    label: "schema or migration",
    weight: 0.9,
  },
  {
    pattern: /(crypto|encrypt|decrypt|secret|token|apikey|api-key)/i,
    label: "secrets or crypto",
    weight: 0.95,
  },
  {
    pattern: /(^|\/)(permission|role|acl|tenant|workspace)/i,
    label: "access control",
    weight: 0.85,
  },
  {
    pattern: /(^|\/)(config|env|settings)\b/i,
    label: "configuration",
    weight: 0.5,
  },
  {
    pattern: /(^|\/)(middleware|interceptor|guard)/i,
    label: "request middleware",
    weight: 0.6,
  },
  { pattern: /\.(sql|prisma)$/i, label: "database definition", weight: 0.8 },
  {
    pattern: /(^|\/)(deploy|infra|terraform|k8s|helm|dockerfile)/i,
    label: "deployment",
    weight: 0.75,
  },
];

export function sensitivityOf(path: string): {
  score: number;
  labels: string[];
} {
  const labels: string[] = [];
  let score = 0;

  for (const entry of SENSITIVE_PATTERNS) {
    if (entry.pattern.test(path)) {
      labels.push(entry.label);
      score = Math.max(score, entry.weight);
    }
  }

  // Several sensitive concerns in one path compound, but with diminishing return.
  if (labels.length > 1) {
    score = Math.min(1, score + 0.1 * (labels.length - 1));
  }

  return { score, labels };
}

const WEIGHTS: Weight[] = [
  {
    key: "size",
    weight: 22,
    value: (s) =>
      s.binary ? 0.4 : saturate(s.addedLines + s.deletedLines, 120),
    reason: (s) =>
      s.binary
        ? "binary file, size cannot be judged from the diff"
        : `${plural(s.addedLines + s.deletedLines, "line", "lines")} changed`,
  },
  {
    key: "spread",
    weight: 10,
    value: (s) => saturate(s.hunks, 8),
    reason: (s) => `${s.hunks} separate hunk${s.hunks === 1 ? "" : "s"}`,
  },
  {
    key: "coupling",
    weight: 18,
    value: (s) => saturate(s.fanIn, 6),
    reason: (s) => `${plural(s.fanIn, "file imports", "files import")} this`,
  },
  {
    key: "sensitivity",
    weight: 17,
    value: (s) => sensitivityOf(s.path).score,
    reason: (s) => {
      const { labels } = sensitivityOf(s.path);
      return labels.length > 0
        ? `touches ${labels.join(", ")}`
        : "no sensitive path signal";
    },
  },
  {
    key: "churn",
    weight: 15,
    value: (s) => saturate(s.history.commits, 8),
    reason: (s) =>
      `${plural(s.history.commits, "commit", "commits")} in the lookback window`,
  },
  {
    key: "ownership",
    weight: 10,
    // One author is normal. Risk comes from many hands on the same file.
    value: (s) => saturate(Math.max(0, s.history.authors - 1), 3),
    reason: (s) =>
      `${s.history.authors} author${s.history.authors === 1 ? "" : "s"} recently`,
  },
  {
    key: "staleness",
    weight: 8,
    // Code nobody has touched in a long time has the least living context.
    value: (s) =>
      s.history.daysSinceLastChange === null
        ? 0.2
        : saturate(s.history.daysSinceLastChange, 180),
    reason: (s) =>
      s.history.daysSinceLastChange === null
        ? "new file with no history"
        : `last touched ${s.history.daysSinceLastChange} days ago`,
  },
];

export const MAX_RAW_SCORE = WEIGHTS.reduce(
  (sum, entry) => sum + entry.weight,
  0,
);

export function bandFor(score: number): RiskBand {
  if (score < 20) return "low";
  if (score < 45) return "moderate";
  if (score < 70) return "elevated";
  return "high";
}

/**
 * Scores one file. The weighted sum lands in 0-100, then modifiers scale it:
 * generated files are almost never worth reading closely, tests carry less
 * consequence than the code they cover, and untested production code carries
 * more.
 */
export function scoreFile(signals: FileSignals): FileRisk {
  const contributions: RiskContribution[] = WEIGHTS.map((entry) => {
    const normalized = clamp01(entry.value(signals));
    return {
      signal: entry.key,
      normalized,
      points: round(normalized * entry.weight),
      reason: entry.reason(signals),
    };
  });

  const raw = contributions.reduce((sum, item) => sum + item.points, 0);
  const modifiers: FileRisk["modifiers"] = [];

  if (signals.isGenerated) {
    modifiers.push({
      name: "generated",
      factor: 0.15,
      reason: "generated or vendored file — skim, do not read",
    });
  } else {
    if (signals.isTest) {
      modifiers.push({
        name: "test-file",
        factor: 0.55,
        reason: "test file, lower blast radius",
      });
    } else if (!signals.hasNearbyTest) {
      modifiers.push({
        name: "no-tests",
        factor: 1.25,
        reason: "no test file found alongside this module",
      });
    }
  }

  const factor = modifiers.reduce(
    (product, modifier) => product * modifier.factor,
    1,
  );
  const score = round(Math.min(100, (raw / MAX_RAW_SCORE) * 100 * factor));

  return {
    path: signals.path,
    score,
    band: bandFor(score),
    contributions: contributions.sort(
      (left, right) => right.points - left.points,
    ),
    modifiers,
    signals,
  };
}

/**
 * Highest risk first. Ties break on fan-in, then path, so the order is stable
 * across runs — a review plan that reshuffles itself is not trustworthy.
 */
export function rankFiles(signals: FileSignals[]): FileRisk[] {
  return signals
    .map(scoreFile)
    .sort(
      (left, right) =>
        right.score - left.score ||
        right.signals.fanIn - left.signals.fanIn ||
        left.path.localeCompare(right.path),
    );
}

/** The signals that pushed a file up, for the "why" column in the report. */
export function topReasons(risk: FileRisk, limit = 3): string[] {
  const reasons = risk.contributions
    .filter((contribution) => contribution.points > 0.5)
    .slice(0, limit)
    .map((contribution) => contribution.reason);

  for (const modifier of risk.modifiers) {
    if (modifier.factor > 1) reasons.push(modifier.reason);
  }

  return reasons;
}

/** "1 commit", "3 commits" — reasons are read by people, so they should read naturally. */
function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function clamp01(value: number) {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}
