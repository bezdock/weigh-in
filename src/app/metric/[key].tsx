import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Svg, { Polyline } from 'react-native-svg';
import { status } from '../../body/composition';
import { RangeChip, TopBar } from '../../components/parts';
import { useOrbit } from '../../data/store';
import { shortDate, time } from '../../features/format';
import { fmt, inUnit, METRICS } from '../../features/metrics';
import { useUnits } from '../../features/units';
import { useTheme } from '../../theme/ThemeProvider';
import { font, radius, space, type } from '../../theme/tokens';
import { Ground, Soft, Txt, useScreenSpace } from '../../ui/kit';

export default function MetricDetail() {
  const { t } = useTheme();
  const screen = useScreenSpace();
  const { key } = useLocalSearchParams<{ key: string }>();
  const { unit: u, w } = useUnits();
  const m = inUnit(METRICS.find((x) => x.key === key) ?? METRICS[2], u);
  const rs = useOrbit((s) => s.readings);
  const p = useOrbit((s) => s.settings.profile);
  const bmiScale = useOrbit((s) => s.settings.bmiScale ?? 'asian');
  const cur = rs.at(-1);
  const v = cur ? m.get(cur) : undefined;
  if (!cur || v === undefined) return null;
  const month = rs.filter((r) => r.measuredAt >= cur.measuredAt - 29 * 86_400_000).map((r) => ({ r, v: m.get(r) })).filter((x): x is { r: typeof cur; v: number } => x.v !== undefined);
  const first = month[0];
  const delta = first ? v - first.v : 0;
  const good = m.lowerBetter ? delta <= 0 : delta >= 0;
  const r = m.range?.(p, bmiScale);
  const sc = m.scale;
  const lo = Math.min(...month.map((x) => x.v));
  const hi = Math.max(...month.map((x) => x.v));
  const pts = month.map((x, i) => `${((i * 342) / Math.max(1, month.length - 1)).toFixed(1)},${(8 + ((hi - x.v) / (hi - lo || 1)) * 54).toFixed(1)}`).join(' ');
  const unit = m.unit ? ` ${m.unit}` : '';
  const second = m.key === 'fat' && cur.comp.fatMassKg !== undefined ? ['Fat mass', w(cur.comp.fatMassKg), ` ${u}`] : m.key === 'weight' ? ['BMI', cur.comp.bmi.toFixed(1), ''] : null;

  return (
    <Ground pad={false}>
      <ScrollView contentContainerStyle={{ paddingTop: screen.top, paddingHorizontal: space.screen, paddingBottom: screen.insets.bottom + space[10] }}>
        <TopBar title={m.label} right={<Txt v="label" c="muted" style={{ fontFamily: font.body }}>Today, {time(cur.measuredAt)}</Txt>} />
        <Soft r={28} style={{ marginTop: space[4], padding: space[5] }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <Txt v="display" style={{ ...type.numeral }}>
              {fmt(m, v)}
              <Txt v="title" c="muted">{unit}</Txt>
            </Txt>
            {r && <RangeChip range={status(v, r)} />}
          </View>
          {r && sc && (
            <>
              <View style={{ flexDirection: 'row', gap: space[1], height: 12, marginTop: space[5] }}>
                <View style={{ flex: r[0] - sc[0], borderTopLeftRadius: radius[2], borderBottomLeftRadius: radius[2], borderRadius: radius.full, backgroundColor: t.seg }} />
                <View style={{ flex: r[1] - r[0], borderRadius: radius.full, backgroundColor: t.ok, opacity: 0.55 }} />
                <View style={{ flex: sc[1] - r[1], borderTopRightRadius: radius[2], borderBottomRightRadius: radius[2], borderRadius: radius.full, backgroundColor: t.seg }} />
                <View style={{ position: 'absolute', left: `${Math.max(2, Math.min(98, ((v - sc[0]) / (sc[1] - sc[0])) * 100))}%`, top: -5, width: 22, height: 22, borderRadius: radius.bar, transform: [{ translateX: -11 }], backgroundColor: status(v, r) === 'in' ? t.ok : t.flag, borderWidth: 3, borderColor: t.bg }} />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space[2] }}>
                <Txt v="caption" c="muted">Low</Txt>
                <Txt v="caption" c="muted">Healthy, {r[0]} to {r[1]}{m.unit === '%' ? '%' : ''}</Txt>
                <Txt v="caption" c="muted">High</Txt>
              </View>
            </>
          )}
        </Soft>
        <View style={{ flexDirection: 'row', gap: space[3], marginTop: space[3] }}>
          {second && (
            <Soft r={20} style={{ flex: 1, paddingVertical: space[3], paddingHorizontal: space[4] }}>
              <Txt v="caption" c="muted">{second[0]}</Txt>
              <Txt v="title" style={{ ...type.metric, marginTop: space.half }}>
                {second[1]}
                <Txt v="label" c="muted">{second[2]}</Txt>
              </Txt>
            </Soft>
          )}
          <Soft r={20} style={{ flex: 1, paddingVertical: space[3], paddingHorizontal: space[4] }}>
            <Txt v="caption" c="muted">Last 30 days</Txt>
            <Txt v="title" c={good ? 'ok' : 'flag'} style={{ ...type.metric, marginTop: space.half }}>
              {delta > 0 ? '+' : delta < 0 ? '−' : ''}
              {fmt(m, Math.abs(delta))}
              <Txt v="label" c={good ? 'ok' : 'flag'}>{unit}</Txt>
            </Txt>
          </Soft>
        </View>
        {first && (
          <Soft style={{ marginTop: space[3], paddingVertical: space[4], paddingHorizontal: space[4] }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{shortDate(first.r.measuredAt)}</Txt>
              <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{fmt(m, first.v)}{m.unit === '%' ? '%' : unit} to {fmt(m, v)}{m.unit === '%' ? '%' : unit}</Txt>
              <Txt v="label" c="muted" style={{ fontFamily: font.body }}>Today</Txt>
            </View>
            <Svg width={310} height={70} viewBox="0 0 342 70" preserveAspectRatio="none" style={{ marginTop: space[3] }} accessibilityLabel={`${m.label} went from ${fmt(m, first.v)} to ${fmt(m, v)} over 30 days`}>
              <Polyline points={pts} fill="none" stroke={t.accent} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Soft>
        )}
        <Soft style={{ marginTop: space[3], paddingVertical: space[4], paddingHorizontal: space[4] }}>
          <Txt style={{ fontFamily: font.bodySemi }}>What this means</Txt>
          <Txt c="ink2" style={{ ...type.body, marginTop: space[2] }}>{m.about}</Txt>
        </Soft>
      </ScrollView>
    </Ground>
  );
}
