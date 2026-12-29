// Adapted from cohortlab/src/lib/cohorts.ts for the in-portfolio report.
/**
 * Cohort retention and LTV maths.
 *
 * The subtle part of cohort analysis is not the grouping — it is knowing which
 * cells you are not allowed to report. A cohort that is three weeks old has no
 * honest week-8 retention number, and averaging an incomplete period into a
 * curve is the single most common way these charts lie. Every incomplete cell
 * here is marked `censored` and excluded from aggregates.
 */

export type Granularity = "day" | "week" | "month";

export interface EventRow {
  userId: string;
  /** Milliseconds since epoch, already normalised to period start. */
  timestamp: number;
  revenue: number;
}

export interface CohortCell {
  /** Periods elapsed since the cohort formed. 0 is the acquisition period. */
  periodIndex: number;
  activeUsers: number;
  /** Share of the cohort active in this period, 0-1. */
  retention: number;
  revenue: number;
  /** Cumulative revenue per acquired user up to and including this period. */
  cumulativeRevenuePerUser: number;
  /**
   * True when the observation window does not fully cover this period, so the
   * number is not comparable with the cells around it.
   */
  censored: boolean;
}

export interface Cohort {
  /** Period start, ISO date. */
  key: string;
  startedAt: number;
  size: number;
  cells: CohortCell[];
}

export interface CohortReport {
  granularity: Granularity;
  cohorts: Cohort[];
  /** Retention averaged across cohorts that actually observed each period. */
  averageRetention: Array<{
    periodIndex: number;
    retention: number;
    cohortsObserved: number;
  }>;
  totals: {
    users: number;
    events: number;
    revenue: number;
    firstEvent: number | null;
    lastEvent: number | null;
  };
  /** Revenue per acquired user, averaged over cohorts with complete data. */
  ltvCurve: Array<{
    periodIndex: number;
    revenuePerUser: number;
    cohortsObserved: number;
  }>;
}

const DAY_MS = 86_400_000;

/* ----------------------------------------------------------------- periods */

export function startOfPeriod(
  timestamp: number,
  granularity: Granularity,
): number {
  const date = new Date(timestamp);

  if (granularity === "day") {
    return Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
    );
  }

  if (granularity === "month") {
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  }

  // Weeks start on Monday, which is what every business calendar assumes.
  const dayStart = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  const weekday = (new Date(dayStart).getUTCDay() + 6) % 7;
  return dayStart - weekday * DAY_MS;
}

/** Whole periods between two period starts. */
export function periodsBetween(
  from: number,
  to: number,
  granularity: Granularity,
): number {
  if (granularity === "month") {
    const start = new Date(from);
    const end = new Date(to);
    return (
      (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
      (end.getUTCMonth() - start.getUTCMonth())
    );
  }

  const span = granularity === "day" ? DAY_MS : 7 * DAY_MS;
  return Math.round((to - from) / span);
}

export function addPeriods(
  start: number,
  count: number,
  granularity: Granularity,
): number {
  if (granularity === "month") {
    const date = new Date(start);
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1);
  }
  const span = granularity === "day" ? DAY_MS : 7 * DAY_MS;
  return start + count * span;
}

export function formatPeriod(
  timestamp: number,
  granularity: Granularity,
): string {
  const iso = new Date(timestamp).toISOString().slice(0, 10);
  return granularity === "month" ? iso.slice(0, 7) : iso;
}

/* ------------------------------------------------------------------ report */

export interface BuildOptions {
  granularity: Granularity;
  /**
   * End of the observation window. Defaults to the last event seen. Cells whose
   * period has not fully elapsed by this point are censored.
   */
  observedThrough?: number;
  /** Cap on reported periods, to keep very long histories readable. */
  maxPeriods?: number;
}

export function buildCohortReport(
  events: EventRow[],
  options: BuildOptions,
): CohortReport {
  const { granularity, maxPeriods = 24 } = options;

  if (events.length === 0) {
    return {
      granularity,
      cohorts: [],
      averageRetention: [],
      ltvCurve: [],
      totals: {
        users: 0,
        events: 0,
        revenue: 0,
        firstEvent: null,
        lastEvent: null,
      },
    };
  }

  let firstEvent = Number.POSITIVE_INFINITY;
  let lastEvent = Number.NEGATIVE_INFINITY;
  let totalRevenue = 0;

  // First touch per user defines their cohort.
  const firstSeen = new Map<string, number>();
  for (const event of events) {
    const period = startOfPeriod(event.timestamp, granularity);
    const existing = firstSeen.get(event.userId);
    if (existing === undefined || period < existing)
      firstSeen.set(event.userId, period);

    if (event.timestamp < firstEvent) firstEvent = event.timestamp;
    if (event.timestamp > lastEvent) lastEvent = event.timestamp;
    totalRevenue += event.revenue;
  }

  const observedThrough = options.observedThrough ?? lastEvent;

  // cohortKey -> periodIndex -> { users, revenue }
  const grid = new Map<
    number,
    Map<number, { users: Set<string>; revenue: number }>
  >();
  const cohortMembers = new Map<number, Set<string>>();

  for (const [userId, cohortStart] of firstSeen) {
    const members = cohortMembers.get(cohortStart) ?? new Set<string>();
    members.add(userId);
    cohortMembers.set(cohortStart, members);
  }

  for (const event of events) {
    const cohortStart = firstSeen.get(event.userId);
    if (cohortStart === undefined) continue;

    const eventPeriod = startOfPeriod(event.timestamp, granularity);
    const periodIndex = periodsBetween(cohortStart, eventPeriod, granularity);
    if (periodIndex < 0 || periodIndex > maxPeriods) continue;

    const row = grid.get(cohortStart) ?? new Map();
    const cell = row.get(periodIndex) ?? {
      users: new Set<string>(),
      revenue: 0,
    };
    cell.users.add(event.userId);
    cell.revenue += event.revenue;
    row.set(periodIndex, cell);
    grid.set(cohortStart, row);
  }

  const cohorts: Cohort[] = [...cohortMembers.entries()]
    .sort(([left], [right]) => left - right)
    .map(([cohortStart, members]) => {
      const row = grid.get(cohortStart) ?? new Map();
      const size = members.size;

      // How many periods this cohort has actually had the chance to live through.
      const observablePeriods = periodsBetween(
        cohortStart,
        startOfPeriod(observedThrough, granularity),
        granularity,
      );
      const span = Math.min(maxPeriods, Math.max(observablePeriods, 0));

      let cumulativeRevenue = 0;
      const cells: CohortCell[] = [];

      for (let periodIndex = 0; periodIndex <= span; periodIndex += 1) {
        const cell = row.get(periodIndex);
        const activeUsers = cell?.users.size ?? 0;
        const revenue = cell?.revenue ?? 0;
        cumulativeRevenue += revenue;

        // The final period is censored unless the window covers all of it.
        const periodEnd = addPeriods(cohortStart, periodIndex + 1, granularity);
        const censored = periodEnd > observedThrough + 1;

        cells.push({
          periodIndex,
          activeUsers,
          retention: size > 0 ? activeUsers / size : 0,
          revenue,
          cumulativeRevenuePerUser: size > 0 ? cumulativeRevenue / size : 0,
          censored,
        });
      }

      return {
        key: formatPeriod(cohortStart, granularity),
        startedAt: cohortStart,
        size,
        cells,
      };
    });

  return {
    granularity,
    cohorts,
    averageRetention: averageRetention(cohorts),
    ltvCurve: ltvCurve(cohorts),
    totals: {
      users: firstSeen.size,
      events: events.length,
      revenue: round(totalRevenue),
      firstEvent: Number.isFinite(firstEvent) ? firstEvent : null,
      lastEvent: Number.isFinite(lastEvent) ? lastEvent : null,
    },
  };
}

/**
 * Averages each period across cohorts, counting only cells that are complete.
 * Weighted by cohort size, so a 10-user cohort cannot swing the curve as hard
 * as a 10,000-user one.
 */
export function averageRetention(
  cohorts: Cohort[],
): CohortReport["averageRetention"] {
  const buckets = new Map<
    number,
    { activeUsers: number; cohortUsers: number; cohorts: number }
  >();

  for (const cohort of cohorts) {
    for (const cell of cohort.cells) {
      if (cell.censored) continue;
      const bucket = buckets.get(cell.periodIndex) ?? {
        activeUsers: 0,
        cohortUsers: 0,
        cohorts: 0,
      };
      bucket.activeUsers += cell.activeUsers;
      bucket.cohortUsers += cohort.size;
      bucket.cohorts += 1;
      buckets.set(cell.periodIndex, bucket);
    }
  }

  return [...buckets.entries()]
    .sort(([left], [right]) => left - right)
    .map(([periodIndex, bucket]) => ({
      periodIndex,
      retention:
        bucket.cohortUsers > 0 ? bucket.activeUsers / bucket.cohortUsers : 0,
      cohortsObserved: bucket.cohorts,
    }));
}

export function ltvCurve(cohorts: Cohort[]): CohortReport["ltvCurve"] {
  const buckets = new Map<
    number,
    { revenue: number; users: number; cohorts: number }
  >();

  for (const cohort of cohorts) {
    for (const cell of cohort.cells) {
      if (cell.censored) continue;
      const bucket = buckets.get(cell.periodIndex) ?? {
        revenue: 0,
        users: 0,
        cohorts: 0,
      };
      bucket.revenue += cell.cumulativeRevenuePerUser * cohort.size;
      bucket.users += cohort.size;
      bucket.cohorts += 1;
      buckets.set(cell.periodIndex, bucket);
    }
  }

  return [...buckets.entries()]
    .sort(([left], [right]) => left - right)
    .map(([periodIndex, bucket]) => ({
      periodIndex,
      revenuePerUser:
        bucket.users > 0 ? round(bucket.revenue / bucket.users) : 0,
      cohortsObserved: bucket.cohorts,
    }));
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}
