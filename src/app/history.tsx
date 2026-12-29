import { Pressable, ScrollView, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Nav } from '../components/parts';
import { useOrbit } from '../data/store';
import { time } from '../features/format';
import { mass, massUnit, w } from '../features/units';
import { useTheme } from '../theme/ThemeProvider';
import { font } from '../theme/tokens';
import { Icon } from '../ui/icons';
import { Ground, SectionLabel, Soft, Txt } from '../ui/kit';

const DAY = 86_400_000;

export default function History() {
  const { t } = useTheme();
  const rs = useOrbit((s) => s.readings);
  const remove = useOrbit((s) => s.removeReading);
  useOrbit((s) => s.settings.unit);
  const newest = rs.at(-1)?.measuredAt ?? Date.now();
  const startOfWeek = (() => {
    const d = new Date(newest);
    const back = (d.getDay() + 6) % 7;
    d.setHours(0, 0, 0, 0);
    return d.getTime() - back * DAY;
  })();
  const list = [...rs].reverse();
  const groups: [string, typeof list][] = [
    ['This week', list.filter((r) => r.measuredAt >= startOfWeek)],
    ['Last week', list.filter((r) => r.measuredAt < startOfWeek && r.measuredAt >= startOfWeek - 7 * DAY)],
    ['Earlier', list.filter((r) => r.measuredAt < startOfWeek - 7 * DAY)],
  ];

  return (
    <Ground pad={false}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 140 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 44 }}>
          <Txt v="headline" style={{ fontSize: 28 }}>History</Txt>
          <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{rs.length} readings</Txt>
        </View>
        {groups.filter(([, g]) => g.length).map(([label, g]) => (
          <View key={label}>
            <SectionLabel>{label}</SectionLabel>
            <Soft style={{ paddingHorizontal: 16 }}>
              {g.map((r, i) => {
                const prev = rs[rs.indexOf(r) - 1];
                const d = prev ? Math.round((mass(r.weightKg) - mass(prev.weightKg)) * 10) / 10 : 0;
                const day = new Date(r.measuredAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
                const del = (progress: SharedValue<number>) => <DeleteAction progress={progress} label={day} onPress={() => remove(r.id)} />;
                return (
                  <Swipeable key={r.id} friction={2} rightThreshold={40} overshootRight={false} renderRightActions={del}>
                    <View style={{ height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: i ? 1 : 0, borderTopColor: t.track, backgroundColor: 'transparent' }}>
                      <Txt>
                        {day}, {time(r.measuredAt)}
                      </Txt>
                      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 14 }}>
                        <Txt v="title" style={{ fontSize: 17 }}>
                          {w(r.weightKg)}
                          <Txt v="caption" c="muted"> {massUnit()}</Txt>
                        </Txt>
                        <Txt v="label" c="muted" style={{ width: 36, textAlign: 'right', fontFamily: font.body }}>
                          {d === 0 ? '0.0' : `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`}
                        </Txt>
                      </View>
                    </View>
                  </Swipeable>
                );
              })}
            </Soft>
          </View>
        ))}
        <Txt v="label" c="muted" style={{ marginTop: 14, fontFamily: font.body }}>
          Swipe a reading left to delete it. It’s removed from Samsung Health too.
        </Txt>
      </ScrollView>
      <Nav active="history" />
    </Ground>
  );
}

/** The Delete pill behind a row. Hidden until the row moves, since the glass row can't cover it. */
function DeleteAction({ progress, label, onPress }: { progress: SharedValue<number>; label: string; onPress: () => void }) {
  const { t } = useTheme();
  const style = useAnimatedStyle(() => ({ opacity: progress.value > 0.02 ? 1 : 0 }));
  return (
    <Animated.View style={[{ justifyContent: 'center', paddingLeft: 8 }, style]}>
      <Pressable accessibilityLabel={`Delete ${label} reading`} onPress={onPress} style={{ height: 40, width: 96, borderRadius: 20, backgroundColor: t.danger, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Icon name="trash" color={t.dangerink} size={16} stroke={2.2} />
        <Txt v="label" c="dangerink" style={{ fontFamily: font.bodySemi, fontSize: 14 }}>Delete</Txt>
      </Pressable>
    </Animated.View>
  );
}
