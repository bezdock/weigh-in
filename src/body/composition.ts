/**
 * Body composition from weight, height, age, sex and whole-body impedance, using published equations:
 *  - fat-free mass and total body water: Sun et al., Am J Clin Nutr 2003;77:331-40 (NHANES III)
 *  - skeletal muscle mass: Janssen et al., J Appl Physiol 2000;89:465-71
 *  - basal metabolic rate: Katch-McArdle, from fat-free mass
 *  - healthy body fat ranges: Gallagher et al., Am J Clin Nutr 2000;72:694-701
 * Numbers will differ from the scale maker's app, whose formulas are not public. Trends matter more.
 */
export type Sex = 'male' | 'female';

export interface Profile {
  heightCm: number;
  birthYear: number;
  sex: Sex;
}

export interface Composition {
  bmi: number;
  fatPercent?: number;
  fatMassKg?: number;
  fatFreeMassKg?: number;
  waterPercent?: number;
  muscleKg?: number;
  bmrKcal?: number;
}

export function ageAt(profile: Profile, at: Date): number {
  return at.getFullYear() - profile.birthYear;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function composition(weightKg: number, impedanceOhm: number | undefined, p: Profile, at = new Date()): Composition {
  const h = p.heightCm;
  const bmi = round1(weightKg / (h / 100) ** 2);
  if (!impedanceOhm || impedanceOhm < 100 || impedanceOhm > 1500) return { bmi };

  const male = p.sex === 'male';
  const ri = (h * h) / impedanceOhm;
  const ffm = male
    ? -10.68 + 0.65 * ri + 0.26 * weightKg + 0.02 * impedanceOhm
    : -9.53 + 0.69 * ri + 0.17 * weightKg + 0.02 * impedanceOhm;
  const tbw = male ? 1.2 + 0.45 * ri + 0.18 * weightKg : 3.75 + 0.45 * ri + 0.11 * weightKg;
  const age = ageAt(p, at);
  const muscle = 0.401 * ri + (male ? 3.825 : 0) - 0.071 * age + 5.102;

  const clampedFfm = Math.min(Math.max(ffm, weightKg * 0.4), weightKg * 0.97);
  const fatKg = weightKg - clampedFfm;
  return {
    bmi,
    fatFreeMassKg: round1(clampedFfm),
    fatMassKg: round1(fatKg),
    fatPercent: round1((fatKg / weightKg) * 100),
    waterPercent: round1(Math.min(Math.max((tbw / weightKg) * 100, 30), 80)),
    muscleKg: round1(Math.max(muscle, 0)),
    bmrKcal: Math.round(370 + 21.6 * clampedFfm),
  };
}

export type RangeStatus = 'below' | 'in' | 'above';

export function fatRange(p: Profile, at = new Date()): [number, number] {
  const age = ageAt(p, at);
  if (p.sex === 'male') return age < 40 ? [8, 19] : age < 60 ? [11, 21] : [13, 24];
  return age < 40 ? [21, 32] : age < 60 ? [23, 33] : [24, 35];
}

/**
 * BMI ranges. 'asian' is the default: the WHO expert consultation (Lancet 2004;363:157-63) kept the
 * international cut-offs but named 23 and 27.5 as public health action points for Asian populations,
 * whose health risk rises at a lower BMI. 'who' is the general international range.
 */
export type BmiScale = 'asian' | 'who';
export function bmiRange(scale: BmiScale = 'asian'): [number, number] {
  return scale === 'who' ? [18.5, 24.9] : [18.5, 22.9];
}

/** The weights that give a healthy BMI at this height. */
export function healthyWeight(heightCm: number, scale: BmiScale = 'asian'): [number, number] {
  const [lo, hi] = bmiRange(scale);
  const m2 = (heightCm / 100) ** 2;
  return [round1(lo * m2), round1(hi * m2)];
}

/** One plain, neutral sentence about where a BMI sits. Numbers first; no weight labels. */
export function bmiNote(bmi: number, scale: BmiScale = 'asian'): string {
  const [lo, hi] = bmiRange(scale);
  const r = `${lo} to ${hi}`;
  if (bmi < lo) return bmi >= lo - 1 ? `A little below ${r}` : `Below ${r}`;
  if (bmi > hi) return bmi <= hi + 2 ? `A little above ${r}` : `Above ${r}`;
  return `In the healthy range, ${r}`;
}

export function waterRange(p: Profile): [number, number] {
  return p.sex === 'male' ? [50, 65] : [45, 60];
}

export function status(value: number, [lo, hi]: [number, number]): RangeStatus {
  return value < lo ? 'below' : value > hi ? 'above' : 'in';
}
