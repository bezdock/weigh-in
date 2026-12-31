import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** Icons from the canvas Icons board: 24px grid, rounded strokes. */
const PATHS: Record<string, (c: string) => React.ReactNode> = {
  scale: (c) => (
    <>
      <Rect x="3" y="4" width="18" height="16" rx="4" stroke={c} />
      <Path d="M9 9a4 4 0 0 1 6 0M12 9.5V11" stroke={c} />
    </>
  ),
  bt: (c) => <Path d="M7 7l10 10-5 5V2l5 5L7 17" stroke={c} />,
  check: (c) => <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={c} />,
  alert: (c) => (
    <>
      <Circle cx="12" cy="12" r="9" stroke={c} />
      <Path d="M12 7.5v5.5M12 16.5v.01" stroke={c} />
    </>
  ),
  back: (c) => <Path d="M15 6l-6 6 6 6" stroke={c} />,
  close: (c) => <Path d="M6 6l12 12M18 6L6 18" stroke={c} />,
  chev: (c) => <Path d="M9 6l6 6-6 6" stroke={c} />,
  home: (c) => <Path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" stroke={c} />,
  trends: (c) => <Path d="M4 18l5-6 4 3 7-9" stroke={c} />,
  hist: (c) => <Path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" stroke={c} />,
  settings: (c) => (
    <>
      <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" stroke={c} />
      <Circle cx="16" cy="7" r="2" stroke={c} />
      <Circle cx="10" cy="17" r="2" stroke={c} />
    </>
  ),
  auto: (c) => (
    <>
      <Circle cx="12" cy="12" r="2" stroke={c} />
      <Path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8" stroke={c} />
    </>
  ),
  battery: (c) => (
    <>
      <Rect x="3" y="7" width="16" height="10" rx="2.5" stroke={c} />
      <Path d="M22 11v2M7 10.5v3M10.5 10.5v3" stroke={c} />
    </>
  ),
  heart: (c) => <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10zM8 12h2l1.5-2 2 4 1.5-2h1" stroke={c} />,
  target: (c) => <Path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" stroke={c} />,
  plus: (c) => <Path d="M12 5v14M5 12h14" stroke={c} />,
  minus: (c) => <Path d="M5 12h14" stroke={c} />,
  trash: (c) => <Path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" stroke={c} />,
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, color, size = 20, stroke = 1.9 }: { name: IconName; color: string; size?: number; stroke?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name](color)}
    </Svg>
  );
}
