import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { status } from '../body/composition';
import { TopBar } from '../components/parts';
import { useOrbit } from '../data/store';
import { time } from '../features/format';
import { fmt, inUnit, METRICS } from '../features/metrics';
import { useTheme } from '../theme/ThemeProvider';
import { font } from '../theme/tokens';
import { Ground, Soft, Txt, useScreenSpace } from '../ui/kit';

export default function AllMetrics() {
  const { t } = useTheme();
  const space = useScreenSpace();
  const cur = useOrbit((s) => s.readings.at(-1));
  const p = useOrbit((s) => s.settings.profile);
  const unit = useOrbit((s) => s.settings.unit);
  if (!cur) return null;
  const rows = METRICS.map((x) => inUnit(x, unit)).map((m) => ({ m, v: m.get(cur) })).filter((x) => x.v !== undefined) as { m: (typeof METRICS)[number]; v: number }[];
  return (
    <Ground pad={false}>
      <ScrollView contentContainerStyle={{ paddingTop: space.top, paddingHorizontal: 24, paddingBottom: space.insets.bottom + 40 }}>
        <TopBar title="All measurements" right={<Txt v="label" c="muted" style={{ fontFamily: font.body }}>Today, {time(cur.measuredAt)}</Txt>} />
        <Soft style={{ marginTop: 16, paddingHorizontal: 16 }}>
          {rows.map(({ m, v }, i) => {
            const r = m.range?.(p);
            const st = r ? status(v, r) : null;
            const sc = m.scale;
            const pos = sc ? Math.max(2, Math.min(98, ((v - sc[0]) / (sc[1] - sc[0])) * 100)) : null;
            const zone = sc && r ? [((r[0] - sc[0]) / (sc[1] - sc[0])) * 100, ((r[1] - r[0]) / (sc[1] - sc[0])) * 100] : null;
            const tone = st === 'in' ? t.ok : t.flag;
            return (
              <Pressable key={m.key} onPress={() => router.push(`/metric/${m.key}`)} style={{ paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: t.track }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{m.label}</Txt>
                    <Txt v="title" style={{ fontSize: 20 }}>
                      {fmt(m, v)}
                      <Txt v="label" c="muted">{m.unit ? ` ${m.unit}` : ''}</Txt>
                    </Txt>
                  </View>
                  {st ? (
                    <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: t.seg }}>
                      <Txt v="caption" style={{ color: tone, fontFamily: font.bodySemi }}>{st === 'in' ? 'In range' : st === 'above' ? 'Above range' : 'Below range'}</Txt>
                    </View>
                  ) : (
                    <Txt v="caption" c="muted">No range</Txt>
                  )}
                </View>
                {pos !== null && zone && (
                  <View style={{ height: 6, marginTop: 8, borderRadius: 3, backgroundColor: t.track }}>
                    <View style={{ position: 'absolute', left: `${zone[0]}%`, width: `${zone[1]}%`, top: 0, bottom: 0, borderRadius: 3, backgroundColor: t.seg }} />
                    <View style={{ position: 'absolute', left: `${pos}%`, top: -3, width: 12, height: 12, marginLeft: -6, borderRadius: 6, backgroundColor: tone }} />
                  </View>
                )}
              </Pressable>
            );
          })}
        </Soft>
      </ScrollView>
    </Ground>
  );
}
