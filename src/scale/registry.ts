import { yourScale } from './drivers/yourScale.ts';
import type { Advertisement, ScaleDriver } from './types.ts';

/** v1 has one driver. Another scale would be one more entry here. */
export const drivers: ScaleDriver[] = [yourScale];

export function driverFor(adv: Advertisement): ScaleDriver | null {
  return drivers.find((d) => d.matches(adv)) ?? null;
}
