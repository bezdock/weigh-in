import type { StoredReading } from '../data/types.ts';

/** Health Connect record shapes we write. Kept local so this file stays pure and testable. */
export type HcRecord =
  | { recordType: 'Weight'; time: string; weight: { value: number; unit: 'kilograms' }; metadata: Meta }
  | { recordType: 'BodyFat'; time: string; percentage: number; metadata: Meta }
  | { recordType: 'LeanBodyMass'; time: string; mass: { value: number; unit: 'kilograms' }; metadata: Meta }
  | { recordType: 'BodyWaterMass'; time: string; mass: { value: number; unit: 'kilograms' }; metadata: Meta }
  | { recordType: 'BasalMetabolicRate'; time: string; basalMetabolicRate: { value: number; unit: 'kilocaloriesPerDay' }; metadata: Meta };

interface Meta {
  clientRecordId: string;
  clientRecordVersion: number;
  recordingMethod: number;
  device: { type: number };
}

export const RECORD_TYPES = ['Weight', 'BodyFat', 'LeanBodyMass', 'BodyWaterMass', 'BasalMetabolicRate'] as const;

/**
 * One reading becomes up to five records. clientRecordId makes a retry overwrite instead of duplicating,
 * and lets a delete in Orbit remove the same records from Health Connect.
 */
export function toRecords(r: StoredReading): HcRecord[] {
  const time = new Date(r.measuredAt).toISOString();
  const meta = (kind: string): Meta => ({
    clientRecordId: `orbit-${r.id}-${kind}`,
    clientRecordVersion: 1,
    // 1 = active (taken by a device), 3 = manual entry
    recordingMethod: r.source === 'manual' && r.impedanceOhm === undefined ? 3 : 1,
    device: { type: 5 }, // DEVICE_TYPE_SCALE
  });
  const out: HcRecord[] = [{ recordType: 'Weight', time, weight: { value: round(r.weightKg, 2), unit: 'kilograms' }, metadata: meta('weight') }];
  const c = r.comp;
  if (c.fatPercent !== undefined) out.push({ recordType: 'BodyFat', time, percentage: round(c.fatPercent, 1), metadata: meta('fat') });
  if (c.fatFreeMassKg !== undefined) out.push({ recordType: 'LeanBodyMass', time, mass: { value: round(c.fatFreeMassKg, 2), unit: 'kilograms' }, metadata: meta('lean') });
  if (c.waterPercent !== undefined) out.push({ recordType: 'BodyWaterMass', time, mass: { value: round((c.waterPercent / 100) * r.weightKg, 2), unit: 'kilograms' }, metadata: meta('water') });
  if (c.bmrKcal !== undefined) out.push({ recordType: 'BasalMetabolicRate', time, basalMetabolicRate: { value: Math.round(c.bmrKcal), unit: 'kilocaloriesPerDay' }, metadata: meta('bmr') });
  return out;
}

export function clientIdsFor(id: string) {
  return { Weight: `orbit-${id}-weight`, BodyFat: `orbit-${id}-fat`, LeanBodyMass: `orbit-${id}-lean`, BodyWaterMass: `orbit-${id}-water`, BasalMetabolicRate: `orbit-${id}-bmr` } as const;
}

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;
