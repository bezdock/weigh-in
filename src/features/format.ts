import type { StoredReading } from '../data/types.ts';
import { mass, massUnit } from './units';

const weekday = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short' });
export const time = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
export const longDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
export const shortDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** "−0.4 kg since Sun", with a real minus sign. */
export function changeSince(cur: StoredReading, prev?: StoredReading): string | null {
  if (!prev) return null;
  const d = Math.round((mass(cur.weightKg) - mass(prev.weightKg)) * 10) / 10;
  const s = d === 0 ? '0.0' : `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`;
  return `${s} ${massUnit()} since ${weekday(new Date(prev.measuredAt))}`;
}

export function isToday(ms: number, now: number) {
  return new Date(ms).toDateString() === new Date(now).toDateString();
}

export const kg = (n: number) => n.toFixed(1);
