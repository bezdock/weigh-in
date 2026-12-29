import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';

const C = 150;
const R = 124;

/** Point on the 270° ring at fraction f (0 = bottom left, 1 = bottom right). */
function at(f: number) {
  const a = ((135 + 270 * f) * Math.PI) / 180;
  return { x: C + R * Math.cos(a), y: C + R * Math.sin(a) };
}

export function arcPath(f: number) {
  const s = at(0);
  const e = at(Math.max(0.0001, Math.min(1, f)));
  const large = 270 * f > 180 ? 1 : 0;
  return `M${s.x.toFixed(2)} ${s.y.toFixed(2)} A${R} ${R} 0 ${large} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
}

/** The signature ring: a track, an orange arc and an optional end dot. */
export function Dial({ fraction, dot = false, size = 300, children, top = 18 }: { fraction?: number; dot?: boolean; size?: number; children?: ReactNode; top?: number }) {
  const { t } = useTheme();
  const end = fraction !== undefined ? at(fraction) : null;
  return (
    <View style={{ width: size, height: size, alignSelf: 'center', marginTop: top }}>
      <Svg width={size} height={size} viewBox="0 0 300 300" style={{ position: 'absolute' }}>
        <Path d={arcPath(1)} fill="none" stroke={t.track} strokeWidth={16} strokeLinecap="round" />
        {fraction !== undefined && fraction > 0 && <Path d={arcPath(fraction)} fill="none" stroke={t.accent} strokeWidth={16} strokeLinecap="round" />}
        {dot && end && <Circle cx={end.x} cy={end.y} r={5} fill={t.acink} />}
      </Svg>
      {children}
    </View>
  );
}
