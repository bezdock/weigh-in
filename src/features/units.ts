import { useOrbit } from '../data/store';
import type { Settings } from '../data/types';

/** Weights are stored in kg and shown in the unit picked in Settings. */
export const LB_PER_KG = 2.2046226218;
export const toUnit = (kg: number, unit: Settings['unit']) => (unit === 'lb' ? kg * LB_PER_KG : kg);

/**
 * The unit as a hook, so screens re-render when it changes. (A plain getter is invisible to the React
 * Compiler, which kept showing "kg" next to a converted number.)
 */
export function useUnits() {
  const unit = useOrbit((s) => s.settings.unit);
  return { unit, mass: (kg: number) => toUnit(kg, unit), w: (kg: number) => toUnit(kg, unit).toFixed(1) };
}
