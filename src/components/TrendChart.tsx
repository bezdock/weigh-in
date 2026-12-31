import { View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { font, size, space, type } from '../theme/tokens';
import { Txt } from '../ui/kit';
import { smooth } from '../features/trend';

/**
 * Daily readings as faint dots, the smoothed trend as one orange line, and the goal as a dashed line.
 * x follows the reading times, so gaps between weigh-ins show as gaps.
 */
export function TrendChart({ points, trend, width, height, goal, goalLabel, axis = false }: { points: { t: number; v: number }[]; trend?: number[]; width: number; height: number; goal?: number; goalLabel?: string; axis?: boolean }) {
  const { t } = useTheme();
  if (points.length < 2) return <View style={{ width, height }} />;
  const vals = points.map((p) => p.v);
  const tr = trend && trend.length === points.length ? trend : smooth(vals);
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  if (goal !== undefined) {
    lo = Math.min(lo, goal);
    hi = Math.max(hi, goal);
  }
  const pad = Math.max(0.3, (hi - lo) * 0.08);
  lo -= pad;
  hi += pad;
  const t0 = points[0].t;
  const t1 = points[points.length - 1].t;
  // with an axis, the plot starts after a gutter wide enough for the labels at their largest (1.2x)
  const L = axis ? size.tile : space.text;
  const X = (tm: number) => L + ((tm - t0) / (t1 - t0 || 1)) * (width - L - space.inline);
  const Y = (v: number) => space.inline + ((hi - v) / (hi - lo || 1)) * (height - 2 * space.inline);
  const line = points.map((p, i) => `${X(p.t).toFixed(1)},${Y(tr[i]).toFixed(1)}`).join(' ');
  const end = points[points.length - 1];
  const gy = goal !== undefined ? Y(goal) : 0;
  const goalAbove = goal !== undefined && gy > 22;
  return (
    <View style={{ width, height }} accessible={false}>
      <Svg width={width} height={height}>
        {goal !== undefined && <Line x1={L} y1={gy} x2={width} y2={gy} stroke={t.ok} strokeWidth={1.5} strokeDasharray="4 5" />}
        {points.map((p) => (
          <Circle key={p.t} cx={X(p.t)} cy={Y(p.v)} r={2.2} fill={t.muted} fillOpacity={0.6} />
        ))}
        <Polyline points={line} fill="none" stroke={t.accent} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={X(end.t)} cy={Y(tr[tr.length - 1])} r={4.5} fill={t.accent} />
      </Svg>
      {goal !== undefined && goalLabel ? (
        <Txt v="caption" c="ok" maxScale={1.2} style={{ ...type.micro, position: 'absolute', right: 0, top: goalAbove ? gy - 18 : gy + 4, fontFamily: font.bodySemi }}>
          {goalLabel}
        </Txt>
      ) : null}
      {axis ? (
        <>
          <Txt v="caption" c="muted" maxScale={1.2} style={{ ...type.micro, position: 'absolute', left: 0, top: 0 }}>{hi.toFixed(1)}</Txt>
          <Txt v="caption" c="muted" maxScale={1.2} style={{ ...type.micro, position: 'absolute', left: 0, bottom: 0 }}>{lo.toFixed(1)}</Txt>
        </>
      ) : null}
    </View>
  );
}
