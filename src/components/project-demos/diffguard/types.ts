/** A file touched by the change under review. */
export interface ChangedFile {
  path: string;
  /** Set when the change renamed the file. */
  previousPath?: string;
  addedLines: number;
  deletedLines: number;
  /** True for binary files, where line counts are meaningless. */
  binary: boolean;
  /** Number of separate hunks; a proxy for how scattered the edit is. */
  hunks: number;
}

/** What the repository history says about a file. */
export interface FileHistory {
  /** Commits touching this file inside the lookback window. */
  commits: number;
  /** Distinct authors inside the lookback window. */
  authors: number;
  /** Days since the file was last touched, or null when never seen. */
  daysSinceLastChange: number | null;
}

/** Everything the scorer needs about one file. Deliberately plain data. */
export interface FileSignals {
  path: string;
  addedLines: number;
  deletedLines: number;
  hunks: number;
  binary: boolean;
  history: FileHistory;
  /** How many other files import this one. */
  fanIn: number;
  /** A plausible test file for this module exists in the repo. */
  hasNearbyTest: boolean;
  isTest: boolean;
  /** Lockfiles, snapshots, build output — large diffs that need little scrutiny. */
  isGenerated: boolean;
}

export type RiskBand = "low" | "moderate" | "elevated" | "high";

export interface RiskContribution {
  signal: string;
  /** 0-1 after normalisation, before weighting. */
  normalized: number;
  /** Points this signal contributed to the final score. */
  points: number;
  reason: string;
}

export interface FileRisk {
  path: string;
  /** 0-100. */
  score: number;
  band: RiskBand;
  contributions: RiskContribution[];
  /** Multipliers applied after the weighted sum, with why. */
  modifiers: Array<{ name: string; factor: number; reason: string }>;
  signals: FileSignals;
}

export interface ReviewPlan {
  range: string;
  generatedAt: string;
  files: FileRisk[];
  totals: {
    files: number;
    addedLines: number;
    deletedLines: number;
    highRiskFiles: number;
    untestedRiskyFiles: number;
  };
}
