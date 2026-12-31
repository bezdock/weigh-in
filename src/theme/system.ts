// Generated from design/ by tools/design/build-rn.mjs. Do not edit: change design/ through DesignHub, then run npm run design.
export const space = {
  "1": 4,
  "2": 8,
  "3": 12,
  "4": 16,
  "5": 20,
  "6": 24,
  "8": 32,
  "10": 40,
  "12": 48,
  half: 2,
  hairline: 2,
  text: 4,
  inline: 8,
  stack: 12,
  inset: 16,
  section: 24,
  screen: 20,
  ringLabel: 16,
  gapSm: 8
} as const;

export const radius = {
  "1": 4,
  "2": 8,
  "3": 12,
  "4": 16,
  "5": 20,
  "6": 24,
  "7": 28,
  full: 999,
  bar: 999,
  tile: 12,
  input: 16,
  stat: 20,
  card: 24,
  sheet: 28,
  control: 999
} as const;

export const size = {
  "4": 16,
  "5": 20,
  "6": 24,
  "7": 28,
  "8": 32,
  "10": 40,
  "12": 48,
  "13": 52,
  "14": 56,
  "16": 64,
  "18": 72,
  "25": 100,
  "62": 248,
  "75": 300,
  iconSm: 16,
  icon: 20,
  iconLg: 24,
  chip: 32,
  tile: 40,
  touch: 48,
  row: 52,
  button: 56,
  buttonSoft: 48,
  tab: 56,
  tabBar: 72,
  ring: 248,
  stroke: 16,
  illustration: 64,
  tabWidth: 100,
  ringLarge: 300
} as const;

export const type = {
  micro: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.2
  },
  caption: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0
  },
  label: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0
  },
  body: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0
  },
  subtitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: 0
  },
  title: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: 0
  },
  metric: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: 0
  },
  headline: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.6
  },
  numeral: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 52,
    lineHeight: 56,
    letterSpacing: -1.4
  },
  display: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 76,
    lineHeight: 80,
    letterSpacing: -2.2
  },
  button: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 17,
    lineHeight: 20,
    letterSpacing: 0
  }
} as const;

export const font = {
  head: {
    "500": "SpaceGrotesk_500Medium",
    "600": "SpaceGrotesk_600SemiBold",
    "700": "SpaceGrotesk_700Bold"
  },
  body: {
    "400": "Inter_400Regular",
    "500": "Inter_500Medium",
    "600": "Inter_600SemiBold"
  }
} as const;

export const duration = {
  "120": 120,
  "200": 200,
  "320": 320,
  "600": 600,
  "1600": 1600,
  "2400": 2400,
  "8000": 8000,
  micro: 120,
  short: 200,
  medium: 320,
  long: 600,
  loop: 1600,
  undoHold: 8000,
  scan: 2400
} as const;

export const ease = {
  standard: [
    0.2,
    0,
    0,
    1
  ],
  emphasised: [
    0.3,
    0,
    0,
    1
  ],
  sheet: [
    0.3,
    0,
    0,
    1
  ],
  ring: [
    0.3,
    0,
    0,
    1
  ],
  press: [
    0.2,
    0,
    0,
    1
  ]
} as const;

export const colors = {
  dark: {
    accent: "#D3420A",
    accentSoft: "#FF7A3D29",
    accentText: "#FF9C5E",
    bg: "#15171D",
    cardShadow: "#0000002E",
    danger: "#FF95A8",
    edge: "#FFFFFF1A",
    field: "#FFFFFF0A",
    flag: "#C1A6FF",
    focus: "#FF9C5E",
    glow1: "#D3420A33",
    glow2: "#506EAA33",
    grid: "#FFFFFF1A",
    hi: "#FFFFFF1F",
    ink: "#F4F5F7",
    ink2: "#D6DAE0",
    muted: "#B0B8C5",
    nav: "#20232CE0",
    navSolid: "#20232B",
    ok: "#34D3A0",
    onAccent: "#FFFFFF",
    onDanger: "#1A0F0A",
    scrim: "#00000080",
    seg: "#FFFFFF0F",
    shadow: "#00000073",
    surf: "#FFFFFF0F",
    tipBg: "#F4F5F7",
    tipInk: "#15171D",
    track: "#FFFFFF14"
  },
  light: {
    accent: "#D3420A",
    accentSoft: "#D3420A1A",
    accentText: "#B23A0A",
    bg: "#F4F1EC",
    cardShadow: "#0000002E",
    danger: "#C0263E",
    edge: "#FFFFFFF2",
    field: "#FFFFFFD9",
    flag: "#6D28D9",
    focus: "#B23A0A",
    glow1: "#D3420A1F",
    glow2: "#6E8CC829",
    grid: "#15161A1A",
    hi: "#FFFFFF",
    ink: "#15161A",
    ink2: "#3B3F46",
    muted: "#5F6570",
    nav: "#FFFFFFCC",
    navSolid: "#FFFDFA",
    ok: "#0F7A5A",
    onAccent: "#FFFFFF",
    onDanger: "#FFFFFF",
    scrim: "#00000080",
    seg: "#15161A0D",
    shadow: "#3C281424",
    surf: "#FFFFFFA8",
    tipBg: "#15161A",
    tipInk: "#F4F1EC",
    track: "#15161A14"
  }
} as const;

export type ColorName = keyof typeof colors.dark;
