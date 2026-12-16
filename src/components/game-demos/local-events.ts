export type AnalyticsSummary = {
  totalEvents: number;
  totalSessions: number;
  totalRuns: number;
  totalsByType: Record<string, number>;
  latestEventTs: string | null;
};

type LocalEvent = {
  gameId: string;
  runId: string;
  eventType: string;
  valueNum?: number;
  valueStr?: string;
  metadata?: Record<string, boolean | number | string | null>;
};

const counters = new Map<string, AnalyticsSummary>();

function emptySummary(): AnalyticsSummary {
  return {
    totalEvents: 0,
    totalSessions: 0,
    totalRuns: 0,
    totalsByType: Object.create(null),
    latestEventTs: null,
  };
}

export function getLocalSummary(gameId: string): AnalyticsSummary {
  const summary = counters.get(gameId) ?? emptySummary();
  return { ...summary, totalsByType: { ...summary.totalsByType } };
}

/** Original game event call sites update only an in-memory counter in this demo. */
export function sendSingleEvent({ gameId, eventType }: LocalEvent) {
  const summary = counters.get(gameId) ?? emptySummary();
  summary.totalEvents += 1;
  summary.totalsByType[eventType] = (summary.totalsByType[eventType] ?? 0) + 1;
  summary.totalRuns = summary.totalsByType.run_start ?? 0;
  summary.totalSessions =
    summary.totalsByType.session_start ?? summary.totalRuns;
  summary.latestEventTs = new Date().toISOString();
  counters.set(gameId, summary);
  return Promise.resolve(true);
}
