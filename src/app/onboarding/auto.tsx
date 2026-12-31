import { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import ScaleCapture from '../../../modules/scale-capture';
import { BottomActions, Headline, IconTile, Steps, TopBar } from '../../components/parts';
import { useOrbit } from '../../data/store';
import { useTheme } from '../../theme/ThemeProvider';
import { font, radius, size, space, type } from '../../theme/tokens';
import { Icon, type IconName } from '../../ui/icons';
import { Button, Ground, Soft, Txt } from '../../ui/kit';
import { enableBackground } from '../../scale/background';
import { APP } from '../../brand';

export default function OnbAuto() {
  const { t } = useTheme();
  const finish = useOrbit((s) => s.finishOnboarding);
  const [battery, setBattery] = useState(false);
  const refresh = useCallback(() => setBattery(ScaleCapture?.isIgnoringBatteryOptimizations() ?? false), []);
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  const row = (icon: IconName, title: string, sub: string, right: React.ReactNode, first = false) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderTopWidth: first ? 0 : 1, borderTopColor: t.track }}>
      <View style={{ width: size.tile, height: size.tile, borderRadius: radius.tile, backgroundColor: t.seg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color={t.ink2} stroke={2} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.bodySemi }}>{title}</Txt>
        <Txt v="label" c="muted" style={{ marginTop: space.half, fontFamily: font.body }}>{sub}</Txt>
      </View>
      {right}
    </View>
  );
  const ok = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
      <Icon name="check" color={t.ok} size={14} stroke={2.6} />
      <Txt v="label" c="ok" style={{ fontFamily: font.bodySemi }}>Allowed</Txt>
    </View>
  );
  const done = () => {
    enableBackground();
    finish();
    router.replace('/');
  };

  return (
    <Ground>
      <TopBar />
      <Steps n={4} />
      <View style={{ marginTop: space[5] }}>
        <IconTile icon="auto" />
      </View>
      <Headline top={16} title="Let readings add themselves" sub={`Two settings let ${APP} hear your scale even when the app is closed.`} />
      <Soft style={{ marginTop: space[4], paddingHorizontal: space[4] }}>
        {row('bt', 'Nearby devices', `So ${APP} can hear the scale`, ok, true)}
        {row(
          'battery',
          'Never sleeping apps',
          `So battery saving can’t pause ${APP}`,
          battery ? (
            ok
          ) : (
            <Pressable onPress={() => ScaleCapture?.openNeverSleepingApps()} style={{ height: size.tile, paddingHorizontal: space[4], borderRadius: radius.full, backgroundColor: t.accentSoft, justifyContent: 'center' }}>
              <Txt v="label" c="accentText" style={{ ...type.body, fontFamily: font.bodySemi }}>Open</Txt>
            </Pressable>
          ),
        )}
      </Soft>
      <Txt v="label" c="muted" style={{ marginTop: space[4], fontFamily: font.body }}>
        Your first reading checks this works with your scale. If it can’t, {APP} tells you and you open the app before stepping on.
      </Txt>
      <BottomActions>
        <Button label="Done" onPress={done} />
        <Button kind="text" label="Skip for now" onPress={() => { finish(); router.replace('/'); }} />
      </BottomActions>
    </Ground>
  );
}
