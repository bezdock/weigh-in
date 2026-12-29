import { useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Polyline, Stop } from 'react-native-svg';
import { Nav, Segmented } from '../components/parts';
import { useOrbit } from '../data/store';
import type { StoredReading } from '../data/types';
import { kg, shortDate } from '../features/format';
import { useUnits } from '../features/units';
import { useTheme } from '../theme/ThemeProvider';
import { font } from '../theme/tokens';
import { Ground, Soft, Txt, useScreenSpace } from '../ui/kit';

const RANGES = [7, 30, 90, 365];
const MEASURES = [
  { label: 'Weight', unit: 'kg', get: (r: StoredReading) => r.weightKg },
  { label: 'Body fat', unit: '%', get: (r: StoredReading) => r.comp.fatPercent },
  { label: 'Muscle', unit: 'kg', get: (r: StoredReading) => r.comp.muscleKg },
  { label: 'Water', unit: '%', get: (r: StoredReading) => r.comp.waterPercent },
];

export default function Trends() {
  const { t, mode } = useTheme();
  const rs = useOrbit((s) => s.readings);
  const [range, setRange] = useState(1);
  const [measure, setMeasure] = useState(0);
  const { unit, mass } = useUnits();
  const m0 = MEASURES[measure];
  const isMass = m0.unit === 'kg';
  const m = { ...m0, unit: isMass ? unit : m0.unit, get: (r: StoredReading) => { const v = m0.get(r); return v !== undefined && isMass ? mass(v) : v; } };
  const since = (rs.at(-1)?.measuredAt ?? Date.now()) - (RANGES[range] - 1) * 86_400_000;
  const pts = rs.filter((r) => r.measuredAt >= since - 3_600_000).map((r) => ({ r, v: m.get(r) })).filter((x): x is { r: StoredReading; v: number } => x.v !== undefined);

  const space = useScreenSpace();
  const { width: screenW } = useWindowDimensions();
  // The chart fills the content width, minus a gutter on the right for the axis labels.
  const GUTTER = 30;
  const W = Math.max(200, screenW - 48 - GUTTER);
  const H = 190;
  const vals = pts.map((p) => p.v);
  const lo = Math.floor(Math.min(...vals) - 0.3);
  const hi = Math.ceil(Math.max(...vals) + 0.3);
  const step = Math.max(1, Math.ceil((hi - lo) / 3));
  const ticks = Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => hi - i * step);
  const x = (i: number) => (pts.length < 2 ? W / 2 : (i * W) / (pts.length - 1));
  const y = (v: number) => 16 + ((hi - v) / (hi - lo || 1)) * 160;
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const area = pts.length ? `M${pts.map((p, i) => `${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' L')} L${W} ${H} L0 ${H} Z` : '';
  const first = pts[0];
  const last = pts.at(-1);
  const delta = first && last ? Math.round((last.v - first.v) * 10) / 10 : 0;
  const lowest = pts.reduce((a, p) => (p.v < a ? p.v : a), Infinity);
  const avg = vals.reduce((a, v) => a + v, 0) / (vals.length || 1);
  const pick = Math.max(0, pts.length - 8);
  const sel = pts[pick];

  const fatDelta = first && last && first.r.comp.fatMassKg !== undefined && last.r.comp.fatMassKg !== undefined ? mass(last.r.comp.fatMassKg) - mass(first.r.comp.fatMassKg) : undefined;
  const leanDelta = first && last && first.r.comp.fatFreeMassKg !== undefined && last.r.comp.fatFreeMassKg !== undefined ? mass(last.r.comp.fatFreeMassKg) - mass(first.r.comp.fatFreeMassKg) : undefined;
  const total = Math.abs(fatDelta ?? 0) + Math.abs(leanDelta ?? 0) || 1;
  const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}`;

  return (
    <Ground pad={false}>
      <ScrollView contentContainerStyle={{ paddingTop: space.top, paddingHorizontal: 24, paddingBottom: space.tabs }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
          <Txt v="headline" style={{ fontSize: 28 }}>Trends</Txt>
          {first && last && <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{shortDate(first.r.measuredAt)} to {shortDate(last.r.measuredAt)}</Txt>}
        </View>
        <View style={{ marginTop: 14 }}>
          <Segmented items={['W', 'M', '3M', 'Y']} value={range} onChange={setRange} />
        </View>
        <Txt v="headline" c="actext" style={{ marginTop: 20, fontSize: 44, lineHeight: 46 }}>
          {signed(delta)}
          <Txt v="title" c="actext"> {m.unit}</Txt>
        </Txt>
        <Txt c="muted" style={{ marginTop: 6, fontSize: 14 }}>
          {rs.length && rs[0].measuredAt > since ? `${m.label} since ${shortDate(rs[0].measuredAt)}, your first reading` : `${m.label} over the last ${RANGES[range]} days`}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
          {MEASURES.map((mm, i) => (
            <Pressable key={mm.label} accessibilityRole="button" accessibilityState={{ selected: i === measure }} onPress={() => setMeasure(i)} style={{ flexGrow: 1 }}>
              {i === measure ? (
                <View style={{ minHeight: 36, paddingHorizontal: 10, borderRadius: 18, backgroundColor: t.ink, alignItems: 'center', justifyContent: 'center' }}>
                  <Txt v="label" numberOfLines={1} style={{ color: t.bg, fontSize: 14 }}>{mm.label}</Txt>
                </View>
              ) : (
                <Soft r={18} style={{ minHeight: 36, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' }}>
                  <Txt v="label" c="ink2" numberOfLines={1} style={{ fontSize: 14 }}>{mm.label}</Txt>
                </Soft>
              )}
            </Pressable>
          ))}
        </View>
        <View style={{ marginTop: 18, height: H }}>
          <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} accessibilityLabel={`${m.label} changed by ${signed(delta)} ${m.unit}`}>
            <Defs>
              <LinearGradient id={`fill-${mode}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={t.accent} stopOpacity={0.3} />
                <Stop offset="1" stopColor={t.accent} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {ticks.map((v) => (
              <Line key={v} x1={0} y1={y(v)} x2={W} y2={y(v)} stroke={t.grid} strokeDasharray="3 5" />
            ))}
            {area ? <Path d={area} fill={`url(#fill-${mode})`} /> : null}
            <Polyline points={line} fill="none" stroke={t.accent} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
            {sel && (
              <>
                <Line x1={x(pick)} y1={40} x2={x(pick)} y2={H} stroke={t.muted} strokeDasharray="3 4" />
                <Circle cx={x(pick)} cy={y(sel.v)} r={7} fill={t.bg} stroke={t.accent} strokeWidth={3} />
              </>
            )}
          </Svg>
          {ticks.slice(0, -1).map((v) => (
            <Txt key={v} v="caption" c="muted" style={{ position: 'absolute', left: W + 6, top: y(v) - 8, fontSize: 11 }}>
              {m.unit !== '' ? Math.round(v) : v}
            </Txt>
          ))}
          {sel && (
            <View style={{ position: 'absolute', top: 0, left: Math.min(Math.max(x(pick) - 80, 0), W - 160), width: 160, paddingVertical: 6, borderRadius: 12, backgroundColor: t.tipbg, alignItems: 'center' }}>
              <Txt v="label" numberOfLines={1} style={{ color: t.tipink, fontFamily: font.bodySemi }}>
                {kg(sel.v)} {m.unit} on {shortDate(sel.r.measuredAt)}
              </Txt>
            </View>
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          {[
            ['Lowest', Number.isFinite(lowest) ? kg(lowest) : '–', ` ${m.unit}`],
            ['Average', kg(avg), ` ${m.unit}`],
            ['Weigh-ins', String(pts.length), ''],
          ].map(([l, v, u]) => (
            <Soft key={l} r={20} style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 14 }}>
              <Txt v="caption" c="muted">{l}</Txt>
              <Txt v="title" style={{ marginTop: 4, fontSize: 22 }}>
                {v}
                <Txt v="label" c="muted">{u}</Txt>
              </Txt>
            </Soft>
          ))}
        </View>
        {measure === 0 && fatDelta !== undefined && leanDelta !== undefined && (
          <Soft style={{ marginTop: 14, paddingVertical: 12, paddingHorizontal: 16 }}>
            <Txt v="label" c="muted" style={{ marginBottom: 4, fontFamily: font.body }}>Where the {kg(Math.abs(delta))} {m.unit} came from</Txt>
            {[
              ['Fat', fatDelta, t.accent],
              ['Muscle and lean', leanDelta, t.flag],
            ].map(([l, v, c]) => (
              <View key={l as string} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 36 }}>
                <Txt c="ink2" style={{ flexShrink: 0, fontSize: 14 }}>{l as string}</Txt>
                <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: t.track }}>
                  <View style={{ width: `${(Math.abs(v as number) / total) * 100}%`, height: 8, borderRadius: 4, backgroundColor: c as string }} />
                </View>
                <Txt v="title" numberOfLines={1} style={{ minWidth: 70, textAlign: 'right', fontSize: 15 }}>{signed(v as number)} {m.unit}</Txt>
              </View>
            ))}
          </Soft>
        )}
      </ScrollView>
      <Nav active="trends" />
    </Ground>
  );
}
