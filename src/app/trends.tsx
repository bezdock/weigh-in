import { useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Nav } from '../components/parts';
import { TrendChart } from '../components/TrendChart';
import { useOrbit } from '../data/store';
import type { StoredReading } from '../data/types';
import { shortDate, signed } from '../features/format';
import { smooth } from '../features/trend';
import { useUnits } from '../features/units';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius, size, space, type } from '../theme/tokens';
import { Ground, Soft, Txt, useScreenSpace } from '../ui/kit';

const DAY = 86_400_000;
const RANGES = [{ label: '1M', days: 30 }, { label: '3M', days: 90 }, { label: '1Y', days: 365 }, { label: 'All', days: 0 }];
const MEASURES = [
  { label: 'Weight', mass: true, get: (r: StoredReading) => r.weightKg },
  { label: 'Body fat', mass: false, unit: '%', get: (r: StoredReading) => r.comp.fatPercent },
  { label: 'Muscle', mass: true, get: (r: StoredReading) => r.comp.muscleKg },
  { label: 'BMI', mass: false, unit: '', get: (r: StoredReading) => r.comp.bmi },
];

/** One chart: daily readings as dots, the smoothed trend as the line, the goal as a dashed line. Three numbers under it. */
export default function Trends() {
  const { t } = useTheme();
  const rs = useOrbit((s) => s.readings);
  const goalKg = useOrbit((s) => s.settings.goalKg);
  const [range, setRange] = useState(0);
  const [measure, setMeasure] = useState(0);
  const { unit, mass, w } = useUnits();
  const screen = useScreenSpace();
  const { width } = useWindowDimensions();
  const m = MEASURES[measure];
  const u = m.mass ? unit : (m.unit ?? '');
  const last = rs.at(-1)?.measuredAt ?? Date.now();
  const days = RANGES[range].days;
  const since = days ? last - (days - 1) * DAY - 3_600_000 : 0;
  const all = rs.map((r) => ({ t: r.measuredAt, v: m.get(r) })).filter((p): p is { t: number; v: number } => p.v !== undefined).map((p) => ({ t: p.t, v: m.mass ? mass(p.v) : p.v }));
  // The trend runs over all readings, so the line at the start of a short range is already settled.
  const tr = smooth(all.map((p) => p.v));
  const startIdx = all.findIndex((p) => p.t >= since);
  const pts = startIdx < 0 ? [] : all.slice(startIdx);
  const trIn = startIdx < 0 ? [] : tr.slice(startIdx);
  const goal = measure === 0 && goalKg !== undefined ? mass(goalKg) : undefined;
  const fmt = (v: number) => v.toFixed(1);
  const now = trIn.at(-1);
  const change = trIn.length > 1 ? trIn[trIn.length - 1] - trIn[0] : undefined;
  const firstInRange = pts[0];
  const startedLate = firstInRange && rs.length && rs[0].measuredAt > since && days !== 0;

  const chip = (label: string, on: boolean, onPress: () => void) => (
    <Pressable key={label} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={onPress} style={{ minHeight: size.tile, paddingHorizontal: space[4], borderRadius: radius.full, justifyContent: 'center', backgroundColor: on ? t.accentSoft : t.seg }}>
      <Txt v="label" c={on ? 'accentText' : 'ink2'} style={{ ...type.body, fontFamily: font.bodySemi }}>{label}</Txt>
    </Pressable>
  );

  return (
    <Ground pad={false}>
      <ScrollView contentContainerStyle={{ paddingTop: screen.top, paddingHorizontal: space.screen, paddingBottom: screen.tabs }} showsVerticalScrollIndicator={false}>
        <Txt v="headline" style={{ ...type.metric, marginTop: space[2] }}>Trends</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: space[4] }}>{MEASURES.map((mm, i) => chip(mm.label, i === measure, () => setMeasure(i)))}</View>
        <View style={{ flexDirection: 'row', gap: space[1], padding: space[1], borderRadius: radius.card, backgroundColor: t.seg, marginTop: space[3] }}>
          {RANGES.map((r, i) => (
            <Pressable key={r.label} accessibilityRole="radio" accessibilityState={{ selected: i === range }} onPress={() => setRange(i)} style={{ flex: 1, minHeight: size.tile, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: i === range ? t.surf : 'transparent' }}>
              <Txt v="label" c={i === range ? 'ink' : 'muted'} style={{ ...type.body, fontFamily: i === range ? font.bodySemi : font.bodyMedium }}>{r.label}</Txt>
            </Pressable>
          ))}
        </View>
        {pts.length > 1 ? (
          <>
            <View style={{ marginTop: space[4] }} accessible accessibilityLabel={`${m.label}${change !== undefined ? ` changed by ${signed(change)} ${u}` : ''}`}>
              <TrendChart points={pts} trend={trIn} width={Math.max(240, (width || 390) - 40)} height={200} goal={goal} goalLabel={goal !== undefined ? `Goal ${w(goalKg!)}` : undefined} axis />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space[1] }}>
              <Txt v="caption" c="muted">{shortDate(pts[0].t)}</Txt>
              <Txt v="caption" c="muted">{shortDate(pts[pts.length - 1].t)}</Txt>
            </View>
          </>
        ) : (
          <Soft style={{ marginTop: space[4], padding: space[4] }}>
            <Txt c="ink2" style={{ ...type.body }}>Not enough {m.label.toLowerCase()} readings in this range yet.</Txt>
          </Soft>
        )}
        {now !== undefined && (
          <Soft style={{ marginTop: space[4], paddingHorizontal: space[4], paddingVertical: space[2] }}>
            <Stat label="Trend now" value={fmt(now)} unit={u} />
            {change !== undefined && <Stat label={startedLate ? `Change since ${shortDate(firstInRange.t)}` : `Change over ${RANGES[range].label === 'All' ? 'all readings' : RANGES[range].label === '1M' ? 'the month' : RANGES[range].label === '3M' ? '3 months' : 'the year'}`} value={signed(change)} unit={u} />}
            {goal !== undefined && <Stat label="To your goal" value={fmt(Math.abs(now - goal))} unit={u} />}
          </Soft>
        )}
        <Txt v="caption" c="muted" style={{ marginTop: space[3] }}>
          The orange line smooths out daily ups and downs from water and food, so a heavy Monday does not hide a good month.
        </Txt>
      </ScrollView>
      <Nav active="trends" />
    </Ground>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space[3], minHeight: size.tile, paddingVertical: space[2] }}>
      <Txt v="label" c="muted" style={{ flex: 1, fontFamily: font.body }}>{label}</Txt>
      <Txt v="title" style={{ ...type.subtitle }}>
        {value}
        {unit ? <Txt v="caption" c="muted"> {unit}</Txt> : null}
      </Txt>
    </View>
  );
}
