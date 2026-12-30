import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { bmiNote, bmiRange, fatRange, healthyWeight, status, waterRange } from '../body/composition';
import { TopBar } from '../components/parts';
import { useOrbit } from '../data/store';
import { dayLabel, time } from '../features/format';
import { spanLabel, trendSummary } from '../features/trend';
import { useUnits } from '../features/units';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius, size, space, type } from '../theme/tokens';
import { Ground, SectionLabel, Soft, Txt, useScreenSpace } from '../ui/kit';

/** Your body: every measurement in two groups, each with one plain sentence and, where there is one, its range. */
export default function AllMetrics() {
  const { t } = useTheme();
  const screen = useScreenSpace();
  const rs = useOrbit((s) => s.readings);
  const p = useOrbit((s) => s.settings.profile);
  const goal = useOrbit((s) => s.settings.goalKg);
  const scale = useOrbit((s) => s.settings.bmiScale ?? 'asian');
  const { unit, w } = useUnits();
  const cur = rs.at(-1);
  if (!cur) return null;
  const c = cur.comp;
  const trend = trendSummary(rs);
  const [hlo, hhi] = healthyWeight(p.heightCm, scale);
  const muscle = trendSummary(rs, (r) => r.comp.muscleKg);


  const [blo, bhi] = bmiRange(scale);
  const fr = fatRange(p);
  const wr = waterRange(p);
  return (
    <Ground pad={false}>
      <ScrollView contentContainerStyle={{ paddingTop: screen.top, paddingHorizontal: space.screen, paddingBottom: screen.insets.bottom + space[10] }}>
        <TopBar />
        <Txt v="headline" style={{ ...type.metric, marginTop: space[2] }}>Your body</Txt>
        <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{dayLabel(cur.measuredAt)}, {time(cur.measuredAt)}</Txt>

        <SectionLabel>Weight and BMI</SectionLabel>
        <Soft style={{ paddingHorizontal: space[4] }}>
          <Row k="weight" first name="Weight" value={w(cur.weightKg)} u={unit} note={[trend ? `Trend ${w(trend.now)} ${unit}.` : null, goal !== undefined ? `Goal ${w(goal)} ${unit}.` : null].filter(Boolean).join(' ') || 'Your trend shows after a few mornings.'} />
          <Row
            k="bmi"
            name="BMI"
            value={c.bmi.toFixed(1)}
            u=""
            note={`${bmiNote(c.bmi, scale)}. Healthy for your height: ${w(hlo)} to ${w(hhi)} ${unit}.`}
            bar={[blo, bhi, c.bmi, [15, 35]]}
          />
        </Soft>

        {c.fatPercent !== undefined && (
          <>
            <SectionLabel>Body composition</SectionLabel>
            <Soft style={{ paddingHorizontal: space[4] }}>
              <Row k="fat" first name="Body fat" value={c.fatPercent.toFixed(1)} u="%" note={`Usual range for your age and sex: ${fr[0]} to ${fr[1]} %.`} bar={[fr[0], fr[1], c.fatPercent, [3, 40]]} />
              {c.muscleKg !== undefined && (
                <Row
                  k="muscle"
                  name="Muscle"
                  value={w(c.muscleKg)}
                  u={unit}
                  note={!muscle ? 'Skeletal muscle.' : Math.abs(muscle.change) < 0.2 ? `Skeletal muscle. Steady over ${spanLabel(muscle.spanDays)}.` : `Skeletal muscle. ${muscle.change > 0 ? 'Up' : 'Down'} ${w(Math.abs(muscle.change))} ${unit} in ${spanLabel(muscle.spanDays)}.`}
                />
              )}
              {c.waterPercent !== undefined && <Row k="water" name="Body water" value={c.waterPercent.toFixed(1)} u="%" note={`Usual range: ${wr[0]} to ${wr[1]} %.`} bar={[wr[0], wr[1], c.waterPercent, [35, 75]]} />}
              {c.fatFreeMassKg !== undefined && <Row k="lean" name="Lean mass" value={w(c.fatFreeMassKg)} u={unit} note="Everything that is not fat." />}
              {c.bmrKcal !== undefined && <Row k="bmr" name="Resting burn" value={Math.round(c.bmrKcal).toLocaleString('en-GB')} u="kcal" note="Calories a day at rest (BMR)." />}
            </Soft>
          </>
        )}
        <Txt v="caption" c="muted" style={{ marginTop: space[3] }}>
          Body fat, muscle and water are estimates from your scale. Use them for direction, not as exact numbers.
        </Txt>
      </ScrollView>
    </Ground>
  );
}

function Row({ k, name, value, u, note, bar, first }: { k: string; name: string; value: string; u: string; note: string; bar?: [number, number, number, [number, number]]; first?: boolean }) {
  const { t } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/metric/${k}`)} style={{ paddingVertical: space[3], borderTopWidth: first ? 0 : 1, borderTopColor: t.track }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space[3] }}>
        <Txt style={{ flex: 1 }}>{name}</Txt>
        <Txt v="title" style={{ ...type.subtitle }}>
          {value}
          {u ? <Txt v="caption" c="muted"> {u}</Txt> : null}
        </Txt>
      </View>
      <Txt v="caption" c="ink2" style={{ marginTop: space.half }}>{note}</Txt>
      {bar && <RangeBar lo={bar[0]} hi={bar[1]} v={bar[2]} scale={bar[3]} />}
    </Pressable>
  );
}

function RangeBar({ lo, hi, v, scale }: { lo: number; hi: number; v: number; scale: [number, number] }) {
  const { t } = useTheme();
  const at = (x: number) => Math.max(0, Math.min(100, ((x - scale[0]) / (scale[1] - scale[0])) * 100));
  const inside = status(v, [lo, hi]) === 'in';
  return (
    <View style={{ height: 14, marginTop: space[2], justifyContent: 'center' }}>
      <View style={{ height: 4, borderRadius: radius.full, backgroundColor: t.track }} />
      <View style={{ position: 'absolute', left: `${at(lo)}%`, width: `${at(hi) - at(lo)}%`, height: 4, borderRadius: radius.bar, backgroundColor: t.ok, opacity: 0.45 }} />
      <View style={{ position: 'absolute', left: `${at(v)}%`, width: 10, height: 10, borderRadius: radius.bar, transform: [{ translateX: -5 }], backgroundColor: inside ? t.ok : t.ink }} />
    </View>
  );
}
