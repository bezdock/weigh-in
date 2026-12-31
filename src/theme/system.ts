// The design system's values in the shape the app uses. Every number and colour comes from
// design/generated/tokens.ts, which DesignHub writes for React Native (manifest target "react-native").
// Change design/ through DesignHub, then run npm run design. The one thing added here is the Expo font
// name for each family and weight, because DesignHub writes the family ("Inter") and weight ("500")
// separately, while the app loads one named face per weight from @expo-google-fonts.
import * as dh from '../../design/generated/tokens';

const FONT = {
  'Space Grotesk': { 500: 'SpaceGrotesk_500Medium', 600: 'SpaceGrotesk_600SemiBold', 700: 'SpaceGrotesk_700Bold' },
  Inter: { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold' },
} as const;
type Family = keyof typeof FONT;

function face(family: string, weight: string): string {
  const f = FONT[family as Family] as Record<string, string> | undefined;
  const name = f?.[weight];
  if (!name) throw new Error(`no loaded font for ${family} ${weight}`);
  return name;
}

export const space = dh.space;
export const radius = dh.radius;
export const size = dh.size;

type Style = { fontFamily: string; fontSize: number; lineHeight: number; letterSpacing: number };
// DesignHub also lists the bare families here (familyBody, familyHead); only the text styles are kept.
type StyleName = { [K in keyof typeof dh.type]: (typeof dh.type)[K] extends { fontSize: number } ? K : never }[keyof typeof dh.type];
type Raw = { fontFamily: string; fontWeight: string; fontSize: number; lineHeight: number; letterSpacing: number };
const styles = Object.entries(dh.type as Record<string, Raw | string>).filter((e): e is [string, Raw] => typeof e[1] === 'object');
export const type = Object.fromEntries(
  styles.map(([k, v]) => [k, { fontFamily: face(v.fontFamily, v.fontWeight), fontSize: v.fontSize, lineHeight: v.lineHeight, letterSpacing: v.letterSpacing }]),
) as { [K in StyleName]: Style };

export const font = { head: FONT['Space Grotesk'], body: FONT.Inter } as const;

const pick = <P extends string>(prefix: P) =>
  Object.fromEntries(Object.entries(dh.motion).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k[prefix.length].toLowerCase() + k.slice(prefix.length + 1), v]));
type Strip<T, P extends string> = { [K in keyof T as K extends `${P}${infer R}` ? Uncapitalize<R> : never]: T[K] };
export const duration = pick('duration') as Strip<typeof dh.motion, 'duration'>;
export const ease = pick('ease') as Strip<typeof dh.motion, 'ease'>;

export const colors = dh.color;

export type ColorName = keyof typeof colors.dark;
