import { bmiRange, fatRange, waterRange, type BmiScale, type Profile } from '../body/composition.ts';
import type { StoredReading } from '../data/types.ts';

export type MetricKey = 'weight' | 'bmi' | 'fat' | 'muscle' | 'water' | 'lean' | 'bmr';

export interface MetricDef {
  key: MetricKey;
  label: string;
  unit: string;
  get(r: StoredReading): number | undefined;
  range?(p: Profile, bmi: BmiScale): [number, number];
  /** Where the bar’s scale starts and ends, for the zone strip. */
  scale?: [number, number];
  /** Lower is better for the trend colour. */
  lowerBetter?: boolean;
  about: string;
}

/** In lb mode, the kg metrics are converted for display. */
export function inUnit(m: MetricDef, unit: 'kg' | 'lb'): MetricDef {
  if (m.unit !== 'kg' || unit === 'kg') return m;
  const k = 2.2046226218;
  return { ...m, unit: 'lb', get: (r) => { const v = m.get(r); return v === undefined ? undefined : v * k; } };
}

export const METRICS: MetricDef[] = [
  { key: 'weight', label: 'Weight', unit: 'kg', get: (r) => r.weightKg, about: 'Weight swings up to a kilo in a day with food and water. The weekly trend is what counts.' },
  { key: 'bmi', label: 'BMI', unit: '', get: (r) => r.comp.bmi, range: (_p, b) => bmiRange(b), scale: [15, 35], lowerBetter: true, about: 'BMI only uses height and weight, so it reads high for muscular people. Body fat tells you more.' },
  { key: 'fat', label: 'Body fat', unit: '%', get: (r) => r.comp.fatPercent, range: (p) => fatRange(p), scale: [5, 40], lowerBetter: true, about: 'Body fat reads steadiest first thing in the morning, before food or water. Weigh in at the same time each day for the cleanest trend.' },
  { key: 'muscle', label: 'Muscle', unit: 'kg', get: (r) => r.comp.muscleKg, about: 'Skeletal muscle, estimated from impedance. Strength training and enough protein move it up.' },
  { key: 'water', label: 'Body water', unit: '%', get: (r) => r.comp.waterPercent, range: (p) => waterRange(p), scale: [40, 70], about: 'Water changes with what you drank and how much you sweated. Read it next to body fat, not alone.' },
  { key: 'lean', label: 'Lean mass', unit: 'kg', get: (r) => r.comp.fatFreeMassKg, about: 'Everything that is not fat: muscle, bone, organs and water.' },
  { key: 'bmr', label: 'Resting burn', unit: 'kcal', get: (r) => r.comp.bmrKcal, about: 'Calories your body burns at rest in a day (BMR). More muscle raises it.' },
];

export const fmt = (m: MetricDef, v: number) => (m.key === 'bmr' ? Math.round(v).toLocaleString('en-GB') : v.toFixed(1));
