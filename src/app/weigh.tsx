import { useEffect, useRef, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { bmiRange, fatRange, status, waterRange } from '../body/composition';
import { Dial } from '../components/Dial';
import { MessageScreen } from '../components/MessageScreen';
import { RangeChip } from '../components/parts';
import { DEMO, useOrbit } from '../data/store';
import { changeSince, kg } from '../features/format';
import { useUnits } from '../features/units';
import { DEMO_APP } from '../demo/flag';
import { stepOn } from '../demo/simScale';
import { useDemo } from '../demo/state';
import { useTheme } from '../theme/ThemeProvider';
import { font, motion, radius, size, space, type } from '../theme/tokens';
import { Icon } from '../ui/icons';
import { BottomActions } from '../components/parts';
import { Button, Ground, Soft, Txt } from '../ui/kit';
import { APP } from '../brand';

type Phase = 'btoff' | 'searching' | 'reading' | 'done' | 'error';

function StepRow({ state, title, sub, first, progress }: { state: 'done' | 'busy' | 'wait'; title: string; sub: string; first?: boolean; progress?: number }) {
  const { t } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderTopWidth: first ? 0 : 1, borderTopColor: t.track }}>
      {state === 'done' ? (
        <View style={{ width: size[8], height: size[8], borderRadius: radius.full, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check" color={t.onAccent} size={16} stroke={3} />
        </View>
      ) : state === 'busy' ? (
        <View style={{ width: size[8], height: size[8], borderRadius: radius.full, borderWidth: 2, borderColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 10, height: 10, borderRadius: radius.full, backgroundColor: t.accent }} />
        </View>
      ) : (
        <View style={{ width: size[8], height: size[8], borderRadius: radius.full, borderWidth: 2, borderColor: t.track }} />
      )}
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.bodySemi }}>{title}</Txt>
        <Txt v="label" c="muted" style={{ marginTop: space.half, fontFamily: font.body }}>{sub}</Txt>
        {progress !== undefined && (
          <View style={{ height: 6, marginTop: space[2], borderRadius: radius.full, backgroundColor: t.track }}>
            <View style={{ width: `${Math.round(progress * 100)}%`, height: 6, borderRadius: radius.bar, backgroundColor: t.accent }} />
          </View>
        )}
      </View>
    </View>
  );
}

function Shell({ title, status: st, okStatus, children }: { title: string; status: string; okStatus?: boolean; children: React.ReactNode }) {
  const { t } = useTheme();
  return (
    <Ground>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: size.touch, gap: space[3] }}>
        <Txt v="title" numberOfLines={1} style={{ flexShrink: 1 }}>{title}</Txt>
        <Soft r={999} style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], paddingVertical: space[2], paddingHorizontal: space[3] }}>
          <Icon name={okStatus ? 'check' : 'bt'} color={okStatus ? t.ok : t.ink2} size={14} stroke={okStatus ? 2.6 : 2} />
          <Txt v="label" c="ink2" style={{ fontFamily: font.body }}>{st}</Txt>
        </Soft>
      </View>
      {children}
    </Ground>
  );
}

export default function Weigh({ state }: { state?: Phase } = {}) {
  const { t } = useTheme();
  const params = useLocalSearchParams<{ state?: Phase }>();
  const q = { state: state ?? params.state };
  const s = useOrbit();
  const { unit, mass, w } = useUnits();
  // while the scale is talking, the steps card and Cancel have to fit under the ring without scrolling
  const ring = useWindowDimensions().height < 800 ? size.ring : size.ringLarge;
  const startCount = useRef(s.readings.length);
  const [phase, setPhase] = useState<Phase>(q.state ?? 'searching');
  const spin = useSharedValue(0);
  useEffect(() => {
    spin.value = withRepeat(withTiming(360, { duration: motion.loop, easing: Easing.linear }), -1);
  }, [spin]);
  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));

  useEffect(() => {
    // Demo app: the pretend scale answers, or a forced scenario from the demo panel shows instead.
    if (q.state || !DEMO_APP) return;
    const d = useDemo.getState();
    if (d.bluetoothOff) return setPhase('btoff');
    const timer = setTimeout(() => (d.scaleMissing ? setPhase('error') : stepOn()), d.scaleMissing ? 5000 : 1800);
    return () => clearTimeout(timer);
  }, [q.state]);

  useEffect(() => {
    if (q.state || DEMO || DEMO_APP || Platform.OS !== 'android') return;
    let timer: ReturnType<typeof setTimeout>;
    (async () => {
      const { default: BleManager } = await import('react-native-ble-manager');
      const st = await BleManager.checkState().catch(() => 'unknown');
      if (st === 'off') return setPhase('btoff');
      const { pauseListener } = await import('../scale/listener');
      pauseListener(false);
      timer = setTimeout(() => setPhase((p) => (p === 'searching' ? 'error' : p)), 30_000);
    })();
    return () => clearTimeout(timer);
  }, [q.state]);

  useEffect(() => {
    if (q.state) return;
    if (s.live && phase === 'searching') setPhase('reading');
    if (s.readings.length > startCount.current) setPhase('done');
  }, [s.live, s.readings.length, phase, q.state]);

  const cur = s.readings.at(-1);
  const prev = s.readings.at(-2);
  const p = s.settings.profile;
  const bmiScale = s.settings.bmiScale ?? 'asian';

  if (phase === 'btoff')
    return (
      <MessageScreen
        title="Weigh in"
        icon="bt"
        heading="Bluetooth is off"
        sub={`${APP} listens to your scale over Bluetooth. Turn it on to weigh in.`}
        primary={{
          label: 'Turn on Bluetooth',
          onPress: async () => {
            if (DEMO_APP) {
              useDemo.getState().set({ bluetoothOff: false });
              return router.replace('/weigh');
            }
            const { default: BleManager } = await import('react-native-ble-manager');
            await BleManager.enableBluetooth().catch(() => {});
            setPhase('searching');
          },
        }}
        secondary={{ label: 'Not now', onPress: () => router.replace('/') }}
      />
    );
  if (phase === 'error')
    return (
      <MessageScreen
        title="Weigh in"
        icon="alert"
        heading="Couldn’t find your scale"
        sub={`${APP} looked for 30 seconds and heard nothing.`}
        tips={['Step on the scale to wake it, then tap Try again.', "Close the scale maker’s own app, it can hold on to the scale.", "Check the scale’s batteries if its screen stays dark."]}
        primary={{ label: 'Try again', onPress: () => router.replace('/weigh') }}
        secondary={{ label: 'Pair a different scale', onPress: () => router.push('/onboarding/pair') }}
      />
    );

  if (phase === 'searching')
    return (
      <Shell title="Weigh in" status="Searching">
        <Dial
          size={ring}
          top={space.stack}
          overlay={
            <Animated.View style={[{ position: 'absolute', width: ring, height: ring }, spinStyle]}>
              <Svg width={ring} height={ring} viewBox="0 0 300 300">
                <Path d="M62.32 237.68 A124 124 0 0 1 62.32 62.32" fill="none" stroke={t.accent} strokeWidth={size.stroke} strokeLinecap="round" />
              </Svg>
            </Animated.View>
          }
          below={<Txt c="ink2" style={{ textAlign: 'center' }}>Bare feet, stand still</Txt>}
        >
          <View style={{ width: size.button, height: size.button, borderRadius: radius.stat, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="scale" color={t.accentText} size={size[7]} stroke={2} />
          </View>
          <Txt v="title" maxScale={1.15} style={{ textAlign: 'center' }}>Step on your scale</Txt>
        </Dial>
        <Soft r={28} style={{ marginTop: space[6], paddingHorizontal: space[5], paddingVertical: space[1] }}>
          <StepRow first state="busy" title="Finding your scale" sub="Looking for your smart scale" />
          <StepRow state="wait" title="Weight" sub="Locks in when you stand still" />
          <StepRow state="wait" title="Body composition" sub="Read through your feet" />
        </Soft>
        <BottomActions>
          <Button kind="text" label="Cancel" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </BottomActions>
      </Shell>
    );

  if (phase === 'reading') {
    const live = s.live ?? { weightKg: 72.4, progress: 0.62 };
    const locked = live.progress >= 0.5;
    const pct = Math.round(live.progress * 100);
    return (
      <Shell title="Weigh in" status="Scale connected">
        <Dial
          fraction={live.progress}
          size={ring}
          top={space.stack}
          below={
            <>
              <Txt c="ink2" style={{ textAlign: 'center' }}>Stay barefoot and still</Txt>
              <Txt v="label" c="muted" style={{ fontFamily: font.body, textAlign: 'center' }}>Reading {pct}%</Txt>
            </>
          }
        >
          <View accessibilityLiveRegion="polite">
            <Txt v={ring === size.ringLarge ? 'display' : 'numeral'} maxScale={1.15}>
              {w(live.weightKg)}
              <Txt v={ring === size.ringLarge ? 'title' : 'subtitle'} c="muted" maxScale={1.15} style={{ fontFamily: font.headMedium }}> {unit}</Txt>
            </Txt>
          </View>
        </Dial>
        <Soft r={28} style={{ marginTop: space[6], paddingHorizontal: space[5], paddingVertical: space[1] }}>
          <StepRow first state={locked ? 'done' : 'busy'} title="Weight" sub={locked ? `${w(live.weightKg)} ${unit}, locked in` : 'Locks in when you stand still'} />
          <StepRow state={locked ? 'busy' : 'wait'} title="Body composition" sub="Reading through your feet" progress={locked ? live.progress : undefined} />
          <StepRow state="wait" title="Save to Health Connect" sub="Right after the reading finishes" />
        </Soft>
        <BottomActions>
          <Button kind="soft" label="Cancel" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </BottomActions>
      </Shell>
    );
  }

  // done
  if (!cur) return null;
  const tiles: [string, number | undefined, string, [number, number] | null][] = [
    ['Body fat', cur.comp.fatPercent, ' %', fatRange(p)],
    ['Muscle', cur.comp.muscleKg === undefined ? undefined : mass(cur.comp.muscleKg), ` ${unit}`, null],
    ['Water', cur.comp.waterPercent, ' %', waterRange(p)],
    ['BMI', cur.comp.bmi, '', bmiRange(bmiScale)],
  ];
  const change = changeSince(cur, prev, unit);
  return (
    <Shell title="Done" status="Reading saved" okStatus>
      <Dial
        fraction={1}
        size={size.ringLarge}
        top={space.stack}
        below={
          change && (
            <View style={{ paddingHorizontal: space.stack, paddingVertical: space.text, borderRadius: radius.control, backgroundColor: t.accentSoft }}>
              <Txt v="label" c="accentText" style={{ fontFamily: font.bodySemi }}>{change}</Txt>
            </View>
          )
        }
      >
        <Txt v="display" maxScale={1.15}>
          {w(cur.weightKg)}
          <Txt v="title" c="muted" maxScale={1.15} style={{ fontFamily: font.headMedium }}> {unit}</Txt>
        </Txt>
      </Dial>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.stack, marginTop: space.section }}>
        {tiles
          .filter(([, v]) => v !== undefined)
          .map(([l, v, u, r]) => (
            <Soft key={l} r={20} style={{ flexGrow: 1, flexBasis: '40%', paddingVertical: space[3], paddingHorizontal: space[4] }}>
              <Txt v="caption" c="muted">{l}</Txt>
              <Txt v="title" style={{ ...type.metric, marginTop: space.half }}>
                {kg(v as number)}
                <Txt v="label" c="muted">{u}</Txt>
              </Txt>
              <View style={{ marginTop: space[2] }}>
                <RangeChip range={r ? status(v as number, r) : 'none'} />
              </View>
            </Soft>
          ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space[2], marginTop: space[4] }}>
        <Icon name="check" color={t.ok} size={14} stroke={2.6} />
        <Txt v="label" c="ink2" style={{ fontFamily: font.body }}>{cur.sync === 'synced' || DEMO ? 'Saved to Health Connect' : 'Saved on this phone'}</Txt>
      </View>
      <BottomActions>
        <Button label="Done" onPress={() => router.replace('/')} />
      </BottomActions>
    </Shell>
  );
}
