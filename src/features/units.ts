import { useOrbit } from '../data/store';

/** Weights are stored in kg; these show them in the unit picked in Settings. */
export const LB_PER_KG = 2.2046226218;
export const massUnit = () => useOrbit.getState().settings.unit;
export const mass = (kg: number) => (massUnit() === 'lb' ? kg * LB_PER_KG : kg);
/** A weight as text with one decimal, in the chosen unit. */
export const w = (kg: number) => mass(kg).toFixed(1);
