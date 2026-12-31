import type { StoredReading } from '../data/types.ts';
import { toUnit } from './units';

const weekday = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short' });
export const time = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
export const longDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
export const shortDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** When the previous reading was, said the short way: "7:42" the same day, "Sun" this week, "21 Dec" before. */
function sinceWhen(prev: number, cur: number) {
  if (new Date(prev).toDateString() === new Date(cur).toDateString()) return time(prev);
  if (cur - prev < 6 * 86_400_000) return weekday(new Date(prev));
  return shortDate(prev);
}

/** "−0.4 kg since Sun", with a real minus sign. */
export function changeSince(cur: StoredReading, prev: StoredReading | undefined, unit: 'kg' | 'lb'): string | null {
  if (!prev) return null;
  const d = Math.round((toUnit(cur.weightKg, unit) - toUnit(prev.weightKg, unit)) * 10) / 10;
  const s = d === 0 ? '0.0' : `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`;
  return `${s} ${unit} since ${sinceWhen(prev.measuredAt, cur.measuredAt)}`;
}

export function isToday(ms: number, now: number) {
  return new Date(ms).toDateString() === new Date(now).toDateString();
}

export const kg = (n: number) => n.toFixed(1);

/** "Today", "Yesterday" or "Mon 28 Dec". */
export function dayLabel(ms: number, now = Date.now()) {
  if (isToday(ms, now)) return 'Today';
  if (isToday(ms, now - 86_400_000)) return 'Yesterday';
  return new Date(ms).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** A change with a real minus sign: "−1.7", "+0.4", "0.0". */
export function signed(n: number) {
  const r = Math.round(n * 10) / 10;
  return r === 0 ? '0.0' : `${r > 0 ? '+' : '−'}${Math.abs(r).toFixed(1)}`;
}
