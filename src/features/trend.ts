import type { StoredReading } from '../data/types.ts';

const DAY = 86_400_000;
/** How much each new reading moves the trend. 0.2 follows real change within about two weeks and flattens daily bounce. */
export const TREND_ALPHA = 0.2;

/** Exponentially smoothed values, one per input, oldest first. */
export function smooth(values: number[], a = TREND_ALPHA): number[] {
  const out: number[] = [];
  let t = values[0];
  for (const v of values) {
    t = t + a * (v - t);
    out.push(t);
  }
  return out;
}

export interface TrendSummary {
  /** Smoothed value at the latest reading. */
  now: number;
  /** Change in the smoothed value over the span. */
  change: number;
  spanDays: number;
}

/**
 * The smoothed trend of a measure over about the last `days` days, or null until there are three readings
 * spread over three days or more, which is too little to call a trend.
 */
export function trendSummary(rs: StoredReading[], get: (r: StoredReading) => number | undefined = (r) => r.weightKg, days = 28): TrendSummary | null {
  const pts = rs.map((r) => ({ t: r.measuredAt, v: get(r) })).filter((p): p is { t: number; v: number } => p.v !== undefined);
  if (pts.length < 3) return null;
  const tr = smooth(pts.map((p) => p.v));
  const last = pts[pts.length - 1].t;
  let i = pts.findIndex((p) => p.t >= last - days * DAY);
  if (i < 0) i = 0;
  const spanDays = Math.round((last - pts[i].t) / DAY);
  if (spanDays < 3) return null;
  return { now: tr[tr.length - 1], change: tr[tr.length - 1] - tr[i], spanDays };
}

/** "4 weeks" or "9 days". */
export function spanLabel(days: number) {
  return days >= 14 ? `${Math.round(days / 7)} weeks` : `${days} days`;
}
