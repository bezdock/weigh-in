import { useCallback, useEffect, useState } from 'react';
import { AppState, PermissionsAndroid, Platform, View } from 'react-native';
import ScaleCapture from '../../modules/scale-capture';
import { BottomActions, IconTile, TopBar } from '../components/parts';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius, size, space, type } from '../theme/tokens';
import { Icon, type IconName } from '../ui/icons';
import { Button, Ground, SectionLabel, Soft, Txt } from '../ui/kit';
import { APP } from '../brand';

interface Check {
  bluetooth: boolean;
  nearby: boolean;
  battery: boolean;
  tested: boolean;
}

async function readChecks(): Promise<Check> {
  const nearby =
    Platform.OS !== 'android' || Number(Platform.Version) < 31
      ? true
      : (await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN)) && (await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT));
  return {
    bluetooth: true,
    nearby,
    battery: ScaleCapture?.isIgnoringBatteryOptimizations() ?? false,
    tested: (ScaleCapture?.readCaptures() ?? '').includes('"source":"scan-wake"') || (ScaleCapture?.readCaptures() ?? '').includes('"source":"companion"'),
  };
}

/** Samsung phones have their own "Sleeping apps" list; other phones use Android's battery optimisation. */
const SAMSUNG = Platform.OS === 'android' && /samsung/i.test(String((Platform.constants as { Manufacturer?: string }).Manufacturer ?? ''));

/** What background listening needs, with a fix for the first thing missing. Sample state on the web preview. */
export default function AutoSetup() {
  const { t } = useTheme();
  const [c, setC] = useState<Check>({ bluetooth: true, nearby: true, battery: false, tested: true });
  const refresh = useCallback(() => {
    if (ScaleCapture) readChecks().then(setC);
  }, []);
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);
  const allGood = c.bluetooth && c.nearby && c.battery;

  const row = (icon: IconName, title: string, sub: string, ok: boolean, okText: string, fix?: () => void, first = false) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderTopWidth: first ? 0 : 1, borderTopColor: t.track }}>
      <View style={{ width: size.tile, height: size.tile, borderRadius: radius.tile, backgroundColor: t.seg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color={t.ink2} stroke={2} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.bodySemi }}>{title}</Txt>
        <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{sub}</Txt>
      </View>
      {ok ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
          <Icon name="check" color={t.ok} size={14} stroke={2.6} />
          <Txt v="label" c="ok" style={{ fontFamily: font.bodySemi }}>{okText}</Txt>
        </View>
      ) : (
        <Button label="Fix" onPress={fix} style={{ height: size.tile, paddingHorizontal: space[4], borderRadius: radius.full }} />
      )}
    </View>
  );

  return (
    <Ground>
      <TopBar title="Auto-add" />
      <Soft style={{ marginTop: space[4], padding: space[4], flexDirection: 'row', gap: space[4], alignItems: 'center' }}>
        <IconTile icon={allGood ? 'check' : 'alert'} tone={allGood ? 'accent' : 'flag'} />
        <View style={{ flex: 1 }}>
          <Txt style={{ ...type.subtitle, fontFamily: font.bodySemi }}>{allGood ? 'Auto-add is on' : 'Auto-add is paused'}</Txt>
          <Txt v="label" c="muted" style={{ marginTop: space[1], fontFamily: font.body }}>
            {allGood ? 'Step on the scale any time. Readings add themselves.' : `Your phone put ${APP} to sleep, so readings only come in while it\u2019s open.`}
          </Txt>
        </View>
      </Soft>
      <SectionLabel>What {APP} needs</SectionLabel>
      <Soft style={{ paddingHorizontal: space[4] }}>
        {row('bt', 'Bluetooth', 'Turned on', c.bluetooth, 'On', undefined, true)}
        {row('auto', 'Nearby devices', `Lets ${APP} hear the scale`, c.nearby, 'Allowed', () => PermissionsAndroid.requestMultiple([PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT]).then(refresh))}
        {SAMSUNG
          ? row('battery', 'Never sleeping apps', c.battery ? `${APP} can run in the background` : `${APP} is in Sleeping apps`, c.battery, 'Done', () => ScaleCapture?.openNeverSleepingApps())
          : row('battery', 'Battery', c.battery ? `${APP} can run in the background` : `Android may pause ${APP} to save battery`, c.battery, 'Done', () => ScaleCapture?.openNeverSleepingApps())}
        {row('scale', 'Your scale', 'Heard with the app closed', c.tested, 'Tested')}
      </Soft>
      <SectionLabel>Until it’s fixed</SectionLabel>
      <Soft style={{ padding: space[4] }}>
        <Txt c="ink2" style={{ ...type.body }}>
          Open {APP}, then step on. It starts reading by itself. Add on the History tab weighs you in by hand.
        </Txt>
      </Soft>
      {!c.battery && (
        <BottomActions>
          <Button label="Fix battery setting" onPress={() => ScaleCapture?.openNeverSleepingApps()} />
        </BottomActions>
      )}
    </Ground>
  );
}
