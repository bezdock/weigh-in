/**
 * The app's view of the design system. Every value comes from src/theme/system.ts, which is generated from
 * DesignHub's design/ folder (tools/design/build-rn.mjs). Orbit is the name of the visual style.
 */
import { colors, duration, ease, font as families, radius, size, space, type } from './system';

export const tokens = colors;
export type Tokens = { [K in keyof (typeof colors)['dark']]: string };

/** Loaded font faces by role. Text styles in `type` already pick one; these are for a weight change on top. */
export const font = {
  head: families.head[600],
  headBold: families.head[700],
  headMedium: families.head[500],
  body: families.body[400],
  bodyMedium: families.body[500],
  bodySemi: families.body[600],
};

export const motion = { ...duration, standard: ease.standard, emphasised: ease.emphasised, sheet: ease.sheet, ring: ease.ring, press: ease.press };

export { radius, size, space, type };
