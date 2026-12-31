import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { size as sizes, space } from '../theme/tokens';

// The ring is drawn in a 300 unit box and scaled to its size: centre 150, radius 124, a 270° arc open at the bottom.
const VB = 300;
const C = VB / 2;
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

/**
 * Where text may go around a ring of this size, in its own pixels. The dial contract in design/ sets the rules:
 * text under the ring starts below the end caps plus space.ringLabel, and text inside keeps space.ringLabel
 * from the stroke.
 */
export function ringGeometry(size: number) {
  const k = size / VB;
  const stroke = sizes.stroke * k;
  const centre = size / 2;
  const capBottom = (C + R * Math.SQRT1_2) * k + stroke / 2;
  const inner = R * k - stroke / 2 - space.ringLabel;
  return { stroke, centre, capBottom, inner, belowTop: capBottom + space.ringLabel };
}

/**
 * The signature ring: a track, an orange arc and an optional end dot. `children` sit in the middle, inside the
 * circle; `below` sits under the ring, clear of the end caps; `overlay` draws over the ring (pulse, guides).
 */
export function Dial({
  fraction,
  dot = false,
  size = sizes.ring,
  children,
  below,
  overlay,
  top = 0,
}: {
  fraction?: number;
  dot?: boolean;
  size?: number;
  children?: ReactNode;
  below?: ReactNode;
  overlay?: ReactNode;
  top?: number;
}) {
  const { t } = useTheme();
  const g = ringGeometry(size);
  const end = fraction !== undefined ? at(fraction) : null;
  const sw = sizes.stroke;
  return (
    <View style={{ alignSelf: 'stretch', alignItems: 'center', marginTop: top }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`} style={{ position: 'absolute' }}>
          <Path d={arcPath(1)} fill="none" stroke={t.track} strokeWidth={sw} strokeLinecap="round" />
          {fraction !== undefined && fraction > 0 && <Path d={arcPath(fraction)} fill="none" stroke={t.accent} strokeWidth={sw} strokeLinecap="round" />}
          {dot && end && <Circle cx={end.x} cy={end.y} r={sw / 3} fill={t.onAccent} />}
        </Svg>
        {overlay}
        {children && (
          // A box centred on the circle and inside its inner edge; content is centred in it, line by line.
          <View
            pointerEvents="box-none"
            style={{ position: 'absolute', left: g.centre - g.inner, top: g.centre - g.inner, width: g.inner * 2, height: g.inner * 2, alignItems: 'center', justifyContent: 'center', gap: space.text }}
          >
            {children}
          </View>
        )}
      </View>
      {below && <View style={{ marginTop: g.belowTop - size, alignItems: 'center', gap: space.text, alignSelf: 'stretch' }}>{below}</View>}
    </View>
  );
}
