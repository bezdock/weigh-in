import { useEffect } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BMI_RANGE, fatRange, status, waterRange } from '../body/composition';
import { Dial } from '../components/Dial';
import { MetricCard, Nav, RoundButton } from '../components/parts';
import { useOrbit } from '../data/store';
import { changeSince, isToday, kg, longDate, time } from '../features/format';
import { useUnits } from '../features/units';
import { DEMO_APP } from '../demo/flag';
import { StepOnBar } from '../demo/DemoUI';
import { useHealthOn } from '../health/sync';
import { useTheme } from '../theme/ThemeProvider';
import { font } from '../theme/tokens';
import { Icon } from '../ui/icons';
import { Ground, Pill, Soft, Txt, useScreenSpace } from '../ui/kit';

function Dot() {
  const { t } = useTheme();
  return <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.ok }} />;
}

export default function Home() {
  const { t } = useTheme();
  const s = useOrbit();
  const { unit, w } = useUnits();
  const health = useHealthOn();
  const space = useScreenSpace();
  const rs = s.readings;
  const cur = rs.at(-1);
  const prev = rs.at(-2);

  useEffect(() => {
    if (!s.justAdded) return;
    const id = setTimeout(() => s.clearJustAdded(), 4000);
    return () => clearTimeout(id);
  }, [s.justAdded]);

  if (!s.settings.onboarded) return <Redirect href="/onboarding" />;
  if (!cur) return <FirstRun />;

  const p = s.settings.profile;
  const goal = s.settings.goalKg;
  const start = rs[0].weightKg;
  const fraction = goal && start !== goal ? Math.max(0.02, Math.min(1, (start - cur.weightKg) / (start - goal))) : 0.5;
  const live = s.live;
  const change = changeSince(cur, prev, unit);
  // One bar per calendar day, the day's last reading; days without one show an empty slot.
  const today0 = new Date();
  today0.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const from = today0.getTime() - (6 - i) * 86_400_000;
    return { from, r: rs.findLast((x) => x.measuredAt >= from && x.measuredAt < from + 86_400_000) };
  });
  const last7 = days.flatMap((d) => (d.r ? [d.r] : []));
  const lo = Math.min(...last7.map((r) => r.weightKg));
  const hi = Math.max(...last7.map((r) => r.weightKg));
  const away = s.unseenBackground.length;

  let status_: React.ReactNode;
  if (live) {
    status_ = (
      <Row>
        <Pill lead={<Dot />}>Scale connected</Pill>
        <Pill color="muted">Saves on its own</Pill>
      </Row>
    );
  } else if (away > 0) {
    status_ = (
      <Pressable onPress={() => { s.markBackgroundSeen(); router.push('/history'); }}>
        <Soft r={20} style={{ marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingLeft: 8, paddingRight: 14 }}>
          <View style={{ width: 32, height: 32, borderRadius: 12, backgroundColor: t.acsoft, alignItems: 'center', justifyContent: 'center' }}>
            <Txt v="title" c="actext" style={{ fontFamily: font.headBold, fontSize: 16 }}>{away}</Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="label" style={{ fontFamily: font.bodySemi, fontSize: 14 }}>Added while Orbit was closed</Txt>
            <Txt v="label" c="muted" style={{ fontFamily: font.body }} numberOfLines={1}>
              {awayLine(s.readings.filter((r) => s.unseenBackground.includes(r.id)))}
            </Txt>
          </View>
          <Txt v="label" c="actext" style={{ fontFamily: font.bodySemi, fontSize: 14 }}>See</Txt>
        </Soft>
      </Pressable>
    );
  } else if (s.syncPaused) {
    status_ = (
      <Row>
        <Pill color="flag" lead={<Icon name="alert" color={t.flag} size={16} stroke={2.2} />} onPress={() => router.push('/settings')}>
          Samsung Health sync paused, tap to fix
        </Pill>
      </Row>
    );
  } else if (s.auto !== 'listening' || !s.settings.autoAdd) {
    status_ = (
      <Row>
        <Pill color="flag" lead={<Icon name="alert" color={t.flag} size={16} stroke={2.2} />} onPress={() => router.push(s.auto === 'unsupported' ? '/auto-unsupported' : '/auto-setup')}>
          Auto-add is off, readings need Orbit open
        </Pill>
      </Row>
    );
  } else {
    status_ = (
      <Row>
        <Pill lead={<Dot />} onPress={() => router.push('/auto-setup')}>Listening for your scale</Pill>
        {health ? (
          <Pill lead={<Icon name="check" color={t.ok} size={14} stroke={2.6} />}>In Samsung Health</Pill>
        ) : (
          <Pill color="muted" onPress={() => router.push('/demo')}>Samsung Health off</Pill>
        )}
      </Row>
    );
  }

  const fat = cur.comp.fatPercent;
  const water = cur.comp.waterPercent;
  const series = (f: (r: (typeof rs)[number]) => number | undefined) => last7.map(f).filter((x): x is number => x !== undefined);

  return (
    <Ground pad={false}>
      {s.justAdded && <AddedToast weight={w(cur.weightKg)} />}
      <ScrollView contentContainerStyle={{ paddingTop: space.top, paddingHorizontal: 24, paddingBottom: space.tabs + (DEMO_APP ? 64 : 0) }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
          <View style={{ flex: 1 }}>
            <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{longDate(Date.now())}</Txt>
            <Txt v="title" style={{ marginTop: 2 }}>{greeting()}</Txt>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <RoundButton icon="scale" label="Weigh in manually" href="/weigh" />
            <RoundButton icon="settings" label="Settings" href="/settings" />
          </View>
        </View>

        <Dial fraction={live ? live.progress : fraction} dot={!live} top={away ? 6 : 18}>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 78, alignItems: 'center' }} accessibilityLiveRegion="polite">
            <Txt v="label" c={live ? 'actext' : 'muted'} style={{ fontFamily: live ? font.bodySemi : font.body }}>
              {live ? 'Reading you now' : s.justAdded ? `Just now, ${time(cur.measuredAt)}` : `Today, ${time(cur.measuredAt)}`}
            </Txt>
            <Txt v="display" style={{ marginTop: 4 }}>
              {w(live ? live.weightKg : cur.weightKg)}
              <Txt v="title" c="muted" style={{ fontFamily: font.headMedium, letterSpacing: 0 }}> {unit}</Txt>
            </Txt>
            {live ? (
              <Txt c="ink2" style={{ marginTop: 12, fontSize: 14 }}>Stay barefoot and still</Txt>
            ) : change ? (
              <View style={{ marginTop: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: t.acsoft }}>
                <Txt v="label" c="actext" style={{ fontFamily: font.bodySemi, fontSize: 14 }}>{change}</Txt>
              </View>
            ) : null}
          </View>
          <Txt v="label" c="muted" style={{ position: 'absolute', bottom: 18, left: 0, right: 0, textAlign: 'center', fontFamily: font.body }}>
            {live ? `Body composition ${Math.round(live.progress * 100)}%` : goal ? `${w(Math.abs(cur.weightKg - goal))} ${unit} to your ${w(goal)} ${unit} goal` : 'Set a goal in Settings'}
          </Txt>
        </Dial>

        {status_}

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: away ? 14 : 22 }}>
          <Txt v="title" style={{ fontSize: 18 }}>Your body today</Txt>
          <Pressable onPress={() => router.push('/metrics')}>
            <Txt v="label" c="ink2" style={{ fontSize: 14, fontFamily: font.body }}>All 7</Txt>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -24, marginTop: -2, opacity: live ? 0.45 : 1 }} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 14, paddingBottom: 18, gap: 12 }}>
          {fat !== undefined && (
            <MetricCard label="Body fat" value={kg(fat)} unit=" %" range={status(fat, fatRange(p))} points={series((r) => r.comp.fatPercent)} onPress={() => router.push('/metric/fat')} />
          )}
          {cur.comp.muscleKg !== undefined && (
            <MetricCard label="Muscle" value={w(cur.comp.muscleKg)} unit={` ${unit}`} range="none" points={series((r) => r.comp.muscleKg)} />
          )}
          {water !== undefined && (
            <MetricCard label="Water" value={kg(water)} unit=" %" range={status(water, waterRange(p))} points={series((r) => r.comp.waterPercent)} />
          )}
          {fat === undefined && <MetricCard label="BMI" value={kg(cur.comp.bmi)} unit="" range={status(cur.comp.bmi, BMI_RANGE)} points={series((r) => r.comp.bmi)} />}
        </ScrollView>

        <Soft style={{ marginTop: 2, paddingVertical: 14, paddingHorizontal: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt v="label" c="muted" style={{ fontFamily: font.body }}>Last 7 days</Txt>
            <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{last7.length} of 7 days</Txt>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', height: 52, marginTop: 10 }}>
            {days.map((d, i) => (
              <View
                key={d.from}
                style={{ flex: 1, height: d.r ? 20 + ((d.r.weightKg - lo) / (hi - lo || 1)) * 26 : 6, borderRadius: d.r ? 8 : 3, backgroundColor: d.r ? (i === 6 ? t.accent : t.seg) : t.track }}
              />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            {days.map((d, i) => (
              <Txt key={d.from} v="caption" c={i === 6 ? 'ink' : 'muted'} style={{ flex: 1, textAlign: 'center', fontFamily: i === 6 ? font.bodySemi : font.body }}>
                {new Date(d.from).toLocaleDateString('en-GB', { weekday: 'narrow' })}
              </Txt>
            ))}
          </View>
        </Soft>
      </ScrollView>
      <StepOnBar />
      <Nav active="home" />
    </Ground>
  );
}

function awayLine(rs: { measuredAt: number; sync: string }[]) {
  const now = Date.now();
  const when = (ms: number) => (isToday(ms, now) ? `today ${time(ms)}` : `${new Date(ms).toLocaleDateString('en-GB', { weekday: 'short' })} ${time(ms)}`);
  const list = rs.map((r) => when(r.measuredAt));
  const text = list.length > 2 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list.join(' and ');
  const synced = rs.every((r) => r.sync === 'synced');
  const tail = synced ? (rs.length === 2 ? 'both synced' : rs.length === 1 ? 'synced' : 'all synced') : 'syncing';
  return `${text[0].toUpperCase()}${text.slice(1)}, ${tail}`;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function Row({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 6 }}>{children}</View>;
}

function AddedToast({ weight }: { weight: string }) {
  const { t } = useTheme();
  const s = useOrbit();
  const { unit } = useUnits();
  const health = useHealthOn();
  const insets = useSafeAreaInsets();
  return (
    <View testID="overlay-toast" style={{ position: 'absolute', left: 16, right: 16, top: insets.top + (DEMO_APP ? 20 : 12), zIndex: 2 }} accessibilityRole="alert">
      <Soft r={22} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingLeft: 16, backgroundColor: t.navSolid }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check" color={t.acink} size={16} stroke={2.6} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontFamily: font.bodySemi }}>{weight} {unit} added</Txt>
          <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{health ? 'Saved to Samsung Health' : 'Saved on this phone'}</Txt>
        </View>
        <Pressable onPress={() => { if (s.justAdded) s.removeReading(s.justAdded); s.clearJustAdded(); }} style={{ height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: t.seg, justifyContent: 'center' }}>
          <Txt v="label" style={{ fontFamily: font.bodySemi, fontSize: 14 }}>Not me</Txt>
        </Pressable>
      </Soft>
    </View>
  );
}

function FirstRun() {
  const { t } = useTheme();
  const goal = useOrbit((s) => s.settings.goalKg);
  const live = useOrbit((s) => s.live);
  const { unit, w } = useUnits();
  const space = useScreenSpace();
  return (
    <Ground pad={false}>
      <ScrollView contentContainerStyle={{ paddingTop: space.top, paddingHorizontal: 24, paddingBottom: space.tabs + (DEMO_APP ? 64 : 0) }} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
        <View style={{ flex: 1 }}>
          <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{longDate(Date.now())}</Txt>
          <Txt v="title" style={{ marginTop: 2 }}>Welcome to Orbit</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <RoundButton icon="scale" label="Weigh in manually" href="/weigh" />
          <RoundButton icon="settings" label="Settings" href="/settings" />
        </View>
      </View>
      <Dial fraction={live?.progress}>
        <View style={{ position: 'absolute', left: 20, right: 20, top: 84, alignItems: 'center' }} accessibilityLiveRegion="polite">
          <Txt v="label" c={live ? 'actext' : 'muted'} style={{ fontFamily: live ? font.bodySemi : font.body }}>{live ? 'Reading you now' : 'No readings yet'}</Txt>
          {live ? (
            <Txt v="display" style={{ marginTop: 6 }}>
              {w(live.weightKg)}
              <Txt v="title" c="muted" style={{ fontFamily: font.headMedium, letterSpacing: 0 }}> {unit}</Txt>
            </Txt>
          ) : (
            <Txt v="display" c="muted" style={{ marginTop: 6 }}>––</Txt>
          )}
          <Txt c="ink2" style={{ marginTop: 14, fontSize: 14 }}>{live ? 'Stay barefoot and still' : 'Step on your scale to start'}</Txt>
        </View>
      </Dial>
      <Soft style={{ marginTop: 22, padding: 16, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: 22, backgroundColor: t.acsoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="scale" color={t.actext} size={30} stroke={2} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontFamily: font.bodySemi }}>Your first reading sets the start</Txt>
          <Txt v="label" c="muted" style={{ marginTop: 4, fontFamily: font.body }}>Step on the scale and it shows up here by itself, with body fat and muscle.</Txt>
        </View>
      </Soft>
      {!goal && (
        <Pressable onPress={() => router.push('/settings')}>
          <Soft r={22} style={{ marginTop: 12, height: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt style={{ fontSize: 15 }}>Set a goal weight</Txt>
            <Txt c="actext" style={{ fontFamily: font.bodySemi, fontSize: 15 }}>Add</Txt>
          </Soft>
        </Pressable>
      )}
      </ScrollView>
      <StepOnBar />
      <Nav active="home" />
    </Ground>
  );
}

