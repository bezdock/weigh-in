import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Row, Segmented, Toggle, TopBar } from '../components/parts';
import { useOrbit } from '../data/store';
import { useUnits } from '../features/units';
import { syncNow, useHealthOn } from '../health/sync';
import { DEMO_APP } from '../demo/flag';
import { disableBackground, enableBackground } from '../scale/background';
import { useTheme } from '../theme/ThemeProvider';
import { font, size, space } from '../theme/tokens';
import { Icon } from '../ui/icons';
import { Ground, SectionLabel, Soft, Txt, useScreenSpace } from '../ui/kit';
import { APP, INSTALLED } from '../brand';

const APPEARANCE = ['system', 'dark', 'light'] as const;

export default function Settings() {
  const { t, appearance, setAppearance } = useTheme();
  const s = useOrbit();
  const screen = useScreenSpace();
  const { unit, w } = useUnits();
  const health = useHealthOn();
  const p = s.settings.profile;
  const last = s.readings.findLast((r) => r.sync === 'synced');
  return (
    <Ground pad={false}>
      <ScrollView contentContainerStyle={{ paddingTop: screen.top, paddingHorizontal: space.screen, paddingBottom: screen.insets.bottom + space[12] }}>
        <TopBar title="Settings" />
        <SectionLabel>You</SectionLabel>
        <Soft style={{ paddingHorizontal: space[4] }}>
          <Row first label="Height" value={`${p.heightCm} cm`} />
          <Row label="Birth year" value={String(p.birthYear)} />
          <Row label="Sex" value={p.sex === 'male' ? 'Male' : 'Female'} />
          <Row label="Goal weight" value={s.settings.goalKg ? `${w(s.settings.goalKg)} ${unit}` : 'Add'} onPress={() => router.push('/goal')} />
          <View style={{ paddingVertical: space[3], gap: space[2], borderTopWidth: 1, borderTopColor: t.track }}>
            <Txt>BMI ranges</Txt>
            <Segmented items={['Asian', 'General']} value={(s.settings.bmiScale ?? 'asian') === 'asian' ? 0 : 1} onChange={(i) => s.setBmiScale(i === 0 ? 'asian' : 'who')} />
            <Txt v="caption" c="muted">
              {(s.settings.bmiScale ?? 'asian') === 'asian' ? 'Healthy BMI 18.5 to 22.9. WHO suggests this lower range for Asian adults, whose health risk starts at a lower BMI.' : 'Healthy BMI 18.5 to 24.9, the general WHO range.'}
            </Txt>
          </View>
        </Soft>

        <SectionLabel>Scale</SectionLabel>
        <Soft style={{ paddingHorizontal: space[4] }}>
          <Row first label="Smart scale" value={s.settings.scaleId ? 'Paired' : 'Not paired'} valueColor={s.settings.scaleId ? 'ok' : 'flag'} chevron={false} />
          <Pressable onPress={() => router.push('/onboarding/pair')} style={{ height: size.row, justifyContent: 'center', borderTopWidth: 1, borderTopColor: t.track }}>
            <Txt c="accentText" style={{ fontFamily: font.bodySemi }}>Change scale</Txt>
          </Pressable>
          <Pressable onPress={() => router.push(DEMO_APP ? '/demo' : '/lab')} style={{ height: size.row, justifyContent: 'center', borderTopWidth: 1, borderTopColor: t.track }}>
            <Txt c="ink2" style={{ fontFamily: font.bodySemi }}>{DEMO_APP ? 'Demo panel' : 'Scale test'}</Txt>
          </Pressable>
          <Pressable onPress={() => { disableBackground(); s.setScale(undefined); }} style={{ height: size.row, justifyContent: 'center', borderTopWidth: 1, borderTopColor: t.track }}>
            <Txt c="danger" style={{ fontFamily: font.bodySemi }}>Forget this scale</Txt>
          </Pressable>
        </Soft>

        <SectionLabel>Auto-add</SectionLabel>
        <Soft style={{ paddingHorizontal: space[4] }}>
          <View style={{ minHeight: size.row, flexDirection: 'row', alignItems: 'center', gap: space.stack, paddingVertical: space.inline }}>
            <Txt style={{ flex: 1 }}>Add readings automatically</Txt>
            <Toggle on={s.settings.autoAdd} onChange={(on) => { s.setAutoAdd(on); if (on) enableBackground(); else disableBackground(); }} />
          </View>
          <Row label="Background listening" value={s.auto === 'listening' ? 'Ready' : s.auto === 'off' ? 'Needs a fix' : 'Not possible'} valueColor={s.auto === 'listening' ? 'ok' : 'flag'} onPress={() => router.push(s.auto === 'unsupported' ? '/auto-unsupported' : '/auto-setup')} />
        </Soft>

        <SectionLabel>Health Connect</SectionLabel>
        <Soft style={{ paddingHorizontal: space[4] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3] }}>
            <Icon name="heart" color={t.ok} size={22} stroke={2} />
            <View style={{ flex: 1 }}>
              <Txt>{health ? 'Connected' : 'Off in the demo'}</Txt>
              <Txt v="label" c="muted" style={{ fontFamily: font.body }}>
                {last ? `Last sync ${new Date(last.measuredAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : 'Nothing synced yet'}
              </Txt>
            </View>
          </View>
          <Row label="Data shared" value="6 types" chevron={false} />
          <Pressable onPress={() => syncNow()} style={{ height: size.row, justifyContent: 'center', borderTopWidth: 1, borderTopColor: t.track }}>
            <Txt c="accentText" style={{ fontFamily: font.bodySemi }}>Sync now</Txt>
          </Pressable>
        </Soft>

        <SectionLabel>Appearance</SectionLabel>
        <Segmented items={['System', 'Dark', 'Light']} value={APPEARANCE.indexOf(appearance)} onChange={(i) => setAppearance(APPEARANCE[i])} />
        <SectionLabel>Units</SectionLabel>
        <Segmented items={['kg', 'lb']} value={s.settings.unit === 'kg' ? 0 : 1} onChange={(i) => s.setUnit(i ? 'lb' : 'kg')} />
        <Txt v="caption" c="muted" style={{ marginTop: space[5], textAlign: 'center' }}>
          {DEMO_APP ? `${INSTALLED}. Pretend readings, kept apart from the real app.` : `${APP} 1.0. Readings are saved on this phone and shared with Health Connect.`}
        </Txt>
      </ScrollView>
    </Ground>
  );
}
