import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Headline, Steps, TopBar } from '../../components/parts';
import { DEMO, useOrbit } from '../../data/store';
import { DEMO_APP } from '../../demo/flag';
import { useDemo } from '../../demo/state';
import { askBluetoothPermissions } from '../../lab/permissions';
import { driverFor } from '../../scale/registry';
import { pauseListener } from '../../scale/listener';
import { useTheme } from '../../theme/ThemeProvider';
import { font, motion, radius, size, space, type } from '../../theme/tokens';
import { Icon } from '../../ui/icons';
import { Ground, Soft, Txt } from '../../ui/kit';
import { APP } from '../../brand';

type Found = { id: string; recognised: boolean };

export default function Pair() {
  const { t } = useTheme();
  const setScale = useOrbit((s) => s.setScale);
  const onboarded = useOrbit((s) => s.settings.onboarded);
  const [found, setFound] = useState<Found | null>(DEMO || Platform.OS === 'web' ? { id: 'demo', recognised: true } : null);
  const [misses, setMisses] = useState(0);
  const spin = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    spin.value = withRepeat(withTiming(360, { duration: motion.scan, easing: Easing.linear }), -1);
  }, [spin]);
  const sweep = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));

  useEffect(() => {
    // Demo app: the pretend scale shows up a moment after the screen opens, or an unknown one if the demo says so.
    if (!DEMO_APP) return;
    const missing = useDemo.getState().scaleMissing;
    const id = setTimeout(() => setFound(missing ? { id: 'other-scale', recognised: false } : { id: 'demo-scale', recognised: true }), 2500);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android' || DEMO || DEMO_APP) return;
    let alive = true;
    let sub: { remove(): void } | undefined;
    (async () => {
      pauseListener(true);
      if (!(await askBluetoothPermissions())) return;
      const { default: BleManager } = await import('react-native-ble-manager');
      const { toAdvertisement } = await import('../../lab/lab');
      await BleManager.start({ showAlert: false }).catch(() => {});
      let unknown: string | null = null;
      sub = BleManager.onDiscoverPeripheral((p) => {
        const a = toAdvertisement(p);
        if (driverFor(a)) {
          if (alive) setFound({ id: a.id, recognised: true });
          BleManager.stopScan().catch(() => {});
        } else if (a.serviceUUIDs.some((u) => /fff0|181b|181d/i.test(u))) unknown = a.id;
      });
      const round = async () => {
        await BleManager.scan({ seconds: 12 }).catch(() => {});
        timer.current = setTimeout(() => {
          if (!alive) return;
          setFound((f) => {
            if (!f) {
              setMisses((m) => m + 1);
              if (unknown) return { id: unknown, recognised: false };
              round();
            }
            return f;
          });
        }, 12_500);
      };
      round();
    })();
    return () => {
      alive = false;
      clearTimeout(timer.current);
      sub?.remove();
      pauseListener(false);
    };
  }, []);

  useEffect(() => {
    if (misses >= 3 && !found) router.replace('/onboarding/unsupported');
  }, [misses, found]);

  const pair = () => {
    if (!found) return;
    setScale(found.id);
    if (onboarded) router.replace('/settings');
    else router.push('/onboarding/auto');
  };

  return (
    <Ground>
      <TopBar />
      {!onboarded && <Steps n={3} />}
      {/* designhub-ignore-next-line[hardcoded-size]: the radar drawing is 240 tall, sized to its circles */}
      <View style={{ height: 240, marginTop: space[2], alignItems: 'center' }}>
        <Svg width={342} height={240} viewBox="-21 0 342 240" style={{ position: 'absolute' }}>
          {[
            [110, 0.15],
            [80, 0.3],
            [50, 0.55],
          ].map(([r, o]) => (
            <Circle key={r} cx={150} cy={120} r={r} fill="none" stroke={t.accent} strokeOpacity={o} strokeWidth={1.5} />
          ))}
        </Svg>
        {/* designhub-ignore-next-line[hardcoded-size]: the sweep turns inside the 220 radar circle */}
        <Animated.View style={[{ position: 'absolute', top: 10, width: 220, height: 220 }, sweep]} pointerEvents="none">
          <Svg width={220} height={220} viewBox="40 10 220 220">
            <Path d="M150 120 L150 10" stroke={t.accent} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </Animated.View>
        <View style={{ position: 'absolute', top: 92, width: size.button, height: size.button, borderRadius: radius.stat, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="scale" color={t.onAccent} size={28} stroke={2} />
        </View>
      </View>
      <Headline top={0} title="Step on your scale" sub={`That wakes it up so ${APP} can find it.`} />
      <Soft style={{ marginTop: space[5], paddingHorizontal: space[4] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3] }}>
          <View style={{ width: size.tile, height: size.tile, borderRadius: radius.tile, backgroundColor: found?.recognised ? t.accentSoft : t.seg, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="scale" color={found?.recognised ? t.accentText : t.muted} stroke={2} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt style={{ fontFamily: font.bodySemi }}>{found ? 'Smart scale' : 'Looking for your scale'}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space[2], marginTop: space[1] }}>
              {found && <Txt v="label" c={found.recognised ? 'ok' : 'flag'} style={{ fontFamily: font.bodySemi }}>{found.recognised ? 'Recognised' : 'Not recognised'}</Txt>}
              <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{found ? 'Found nearby' : 'Step on it now'}</Txt>
            </View>
          </View>
          {found && (
            <Pressable
              accessibilityRole="button"
              onPress={found.recognised ? pair : () => router.push('/onboarding/unsupported')}
              hitSlop={6}
              style={{ minHeight: size.tile, paddingHorizontal: space[4], borderRadius: radius.full, backgroundColor: found.recognised ? t.accent : t.seg, justifyContent: 'center' }}
            >
              <Txt v="label" c={found.recognised ? 'onAccent' : 'ink'} style={{ ...type.body, fontFamily: font.headBold }}>{found.recognised ? 'Pair' : 'Why'}</Txt>
            </Pressable>
          )}
        </View>
      </Soft>
      <Txt v="label" c="muted" style={{ marginTop: space[4], fontFamily: font.body }}>
        Close the scale maker’s own app while pairing, so the scale talks to {APP}.{' '}
        <Txt v="label" c="accentText" style={{ fontFamily: font.bodySemi }} onPress={() => router.push('/onboarding/unsupported')}>
          Not finding it?
        </Txt>
      </Txt>
    </Ground>
  );
}
