/** Tokens of the Orbit visual style, matching the Colour board on the design canvas (colour update of 29 Dec). */
export const tokens = {
  dark: {
    bg: '#15171D',
    glow1: 'rgba(211,66,10,0.20)',
    glow2: 'rgba(80,110,170,0.20)',
    surf: 'rgba(255,255,255,0.06)',
    edge: 'rgba(255,255,255,0.10)',
    hi: 'rgba(255,255,255,0.12)',
    shadow: 'rgba(0,0,0,0.45)',
    ink: '#F4F5F7',
    ink2: '#C6CBD2',
    muted: '#8E96A2',
    accent: '#D3420A',
    acink: '#FFFFFF',
    actext: '#FF8A4C',
    acsoft: 'rgba(255,122,61,0.16)',
    track: 'rgba(255,255,255,0.08)',
    ok: '#34D3A0',
    flag: '#A78BFA',
    nav: 'rgba(32,35,44,0.88)',
    /** Opaque nav colour for things that sit over content without a blur, like the added toast. */
    navSolid: '#20232B',
    grid: 'rgba(255,255,255,0.10)',
    tipbg: '#F4F5F7',
    tipink: '#15171D',
    seg: 'rgba(255,255,255,0.06)',
    danger: '#FF6B81',
    dangerink: '#1A0F0A',
    field: 'rgba(255,255,255,0.04)',
  },
  light: {
    bg: '#F4F1EC',
    glow1: 'rgba(211,66,10,0.12)',
    glow2: 'rgba(110,140,200,0.16)',
    surf: 'rgba(255,255,255,0.66)',
    edge: 'rgba(255,255,255,0.95)',
    hi: 'rgba(255,255,255,1)',
    shadow: 'rgba(60,40,20,0.14)',
    ink: '#15161A',
    ink2: '#3B3F46',
    muted: '#5F6570',
    accent: '#D3420A',
    acink: '#FFFFFF',
    actext: '#B23A0A',
    acsoft: 'rgba(211,66,10,0.10)',
    track: 'rgba(21,22,26,0.08)',
    ok: '#0F7A5A',
    flag: '#6D28D9',
    nav: 'rgba(255,255,255,0.80)',
    navSolid: '#FFFDFA',
    grid: 'rgba(21,22,26,0.10)',
    tipbg: '#15161A',
    tipink: '#F4F1EC',
    seg: 'rgba(21,22,26,0.05)',
    danger: '#C0263E',
    dangerink: '#FFFFFF',
    field: 'rgba(255,255,255,0.85)',
  },
} as const;

export type Tokens = { [K in keyof (typeof tokens)['dark']]: string };

export const font = {
  head: 'SpaceGrotesk_600SemiBold',
  headBold: 'SpaceGrotesk_700Bold',
  headMedium: 'SpaceGrotesk_500Medium',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
};

/** Durations and curves from the Motion board. */
export const motion = {
  micro: 120,
  short: 200,
  medium: 320,
  long: 600,
  loop: 1600,
  standard: [0.2, 0, 0, 1] as const,
  emphasised: [0.3, 0, 0, 1] as const,
};

export const radius = { tile: 14, input: 16, stat: 20, card: 24, section: 28, full: 999 };
export const space = { screen: 24, gap: 12, section: 20 };
