import { composition, type Profile } from '../body/composition.ts';
import type { StoredReading } from './types.ts';

/** Sample data matching the design canvas: 30 days ending Monday 28 December 2026 at 7:42. */
export const sampleProfile: Profile = { heightCm: 176, birthYear: 1995, sex: 'male' };

const WEIGHTS = [74.6, 74.6, 74.6, 74.4, 74.3, 74.3, 74.0, 74.1, 74.1, 74.0, 73.7, 73.7, 73.5, 73.8, 73.6, 73.3, 73.6, 73.5, 73.3, 73.2, 72.9, 72.8, 72.9, 72.7, 72.6, 72.6, 72.4, 72.5, 72.8, 72.4];
const END = new Date('2026-12-28T07:42:00').getTime();
const DAY = 86_400_000;

export function sampleReadings(): StoredReading[] {
  return WEIGHTS.map((w, i) => {
    const measuredAt = END - (WEIGHTS.length - 1 - i) * DAY + ((i * 7) % 23) * 60_000 - 11 * 60_000;
    const impedance = Math.round(505 - i * 0.9);
    return {
      id: `s${i}`,
      measuredAt: i === WEIGHTS.length - 1 ? END : measuredAt,
      weightKg: w,
      impedanceOhm: impedance,
      comp: composition(w, impedance, sampleProfile, new Date(measuredAt)),
      sync: 'synced',
      source: i === WEIGHTS.length - 2 ? 'background' : 'open',
    };
  });
}
