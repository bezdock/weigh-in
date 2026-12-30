import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bmiRange, healthyWeight } from '../body/composition';
import { useOrbit } from '../data/store';
import { LB_PER_KG, useUnits } from '../features/units';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius, size, space, type } from '../theme/tokens';
import { Icon } from '../ui/icons';
import { Button, Soft, Txt } from '../ui/kit';

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

/**
 * The goal sheet, over Home. Big steppers sit low, in thumb reach; the healthy range for the person's
 * height sits beside the number so the goal is set with it in view.
 */
export default function GoalSheet() {
  const { t } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useOrbit();
  const { unit, w } = useUnits();
  const scale = s.settings.bmiScale ?? 'asian';
  const h = s.settings.profile.heightCm;
  const [lo, hi] = healthyWeight(h, scale);
  const [blo, bhi] = bmiRange(scale);
  const cur = s.readings.at(-1)?.weightKg;
  const startKg = s.settings.goalKg ?? (cur !== undefined ? Math.min(Math.max(cur, lo), hi) : hi);
  const step = unit === 'lb' ? 1 / LB_PER_KG : 0.5;
  // Kept in kg, snapped to the step in the shown unit, so 0.5 kg or 1 lb at a time.
  const snap = (kg: number) => (unit === 'lb' ? Math.round(kg * LB_PER_KG) / LB_PER_KG : Math.round(kg * 2) / 2);
  const [goal, setGoal] = useState(snap(startKg));
  const diff = cur !== undefined ? cur - goal : undefined;
  const pos = Math.max(0, Math.min(100, ((goal - (lo - 12)) / (hi + 12 - (lo - 12))) * 100));
  const zone = [((12) / (hi - lo + 24)) * 100, ((hi - lo) / (hi - lo + 24)) * 100];

  const stepper = (icon: 'minus' | 'plus', label: string, d: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => setGoal((g) => snap(Math.min(250, Math.max(30, g + d))))}
      style={({ pressed }) => ({ width: size.button, height: size.button, borderRadius: radius.control, backgroundColor: t.seg, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}
    >
      <Icon name={icon} color={t.ink} size={22} stroke={2.2} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Pressable accessibilityLabel="Close" onPress={close} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: t.scrim }} />
      <View accessibilityViewIsModal style={{ backgroundColor: t.navSolid, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingHorizontal: space[5], paddingTop: space[3], paddingBottom: insets.bottom + space[5] }}>
        <View style={{ alignSelf: 'center', width: size.tile, height: 4, borderRadius: radius.full, backgroundColor: t.track, marginBottom: space[4] }} />
        <Txt v="title">Goal weight</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space[5] }}>
          {stepper('minus', `Lower by ${unit === 'lb' ? '1 lb' : '0.5 kg'}`, -step)}
          <Txt v="display" maxScale={1.15} style={{ ...type.numeral }}>
            {w(goal)}
            <Txt v="title" c="muted" maxScale={1.15} style={{ ...type.subtitle, fontFamily: font.headMedium }}> {unit}</Txt>
          </Txt>
          {stepper('plus', `Raise by ${unit === 'lb' ? '1 lb' : '0.5 kg'}`, step)}
        </View>
        {diff !== undefined && (
          <Txt v="label" c="muted" style={{ textAlign: 'center', marginTop: space[2], fontFamily: font.body }}>
            {Math.abs(diff) < 0.05 ? 'Same as today' : `${w(Math.abs(diff))} ${unit} ${diff > 0 ? 'below' : 'above'} today`}
          </Txt>
        )}
        <Soft r={radius.input} style={{ marginTop: space.inset, padding: space.inset, gap: space.inline }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space[2] }}>
            <Txt v="label" c="ink2" style={{ fontFamily: font.body }}>Healthy for {h} cm</Txt>
            <Txt v="label" style={{ fontFamily: font.bodySemi }}>{w(lo)} to {w(hi)} {unit}</Txt>
          </View>
          <View style={{ height: 14, justifyContent: 'center' }}>
            <View style={{ height: 4, borderRadius: radius.full, backgroundColor: t.track }} />
            <View style={{ position: 'absolute', left: `${zone[0]}%`, width: `${zone[1]}%`, height: 4, borderRadius: radius.bar, backgroundColor: t.ok, opacity: 0.45 }} />
            <View style={{ position: 'absolute', left: `${pos}%`, width: 10, height: 10, borderRadius: radius.bar, transform: [{ translateX: -5 }], backgroundColor: t.ink }} />
          </View>
          <Txt v="caption" c="muted">
            BMI {blo} to {bhi}, {scale === 'asian' ? 'the range WHO suggests for Asian adults' : 'the general WHO range'}. You can switch ranges in Settings.
          </Txt>
        </Soft>
        <Button
          label="Save goal"
          style={{ marginTop: space[5] }}
          onPress={() => {
            s.setGoal(goal);
            close();
          }}
        />
        {s.settings.goalKg !== undefined && (
          <Button
            kind="text"
            label="Remove goal"
            style={{ marginTop: space[1], height: size.touch }}
            onPress={() => {
              s.setGoal(undefined);
              close();
            }}
          />
        )}
      </View>
    </View>
  );
}
