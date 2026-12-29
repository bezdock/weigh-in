import { useEffect, type ReactNode } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bmiNote, fatRange, status } from '../body/composition';
import { Dial } from '../components/Dial';
import { Nav, RoundButton } from '../components/parts';
import { TrendChart } from '../components/TrendChart';
import { useOrbit } from '../data/store';
import type { StoredReading } from '../data/types';
import { dayLabel, isToday, longDate, signed, time } from '../features/format';
import { smooth, spanLabel, trendSummary } from '../features/trend';
import { useUnits } from '../features/units';
import { DEMO_APP } from '../demo/flag';
import { useHealthOn } from '../health/sync';
import { useTheme } from '../theme/ThemeProvider';
import { font } from '../theme/tokens';
import { Icon } from '../ui/icons';
import { Ground, Soft, Txt, useScreenSpace } from '../ui/kit';
import { APP } from '../brand';

const DAY = 86_400_000;
const RING = 248;

/**
 * Home answers two questions: what do I weigh, and am I on track. Everything else is one tap away.
 * Today's reading is the big number, as the scale showed it; the change under it is the smoothed trend,
 * because daily weight moves with water and food.
 */
export default function Home() {
  const s = useOrbit();
  const { unit, w, mass } = useUnits();
  const space = useScreenSpace();
  const rs = s.readings;
  const cur = rs.at(-1);

  useEffect(() => {
    if (!s.justAdded) return;
    const id = setTimeout(() => s.clearJustAdded(), 4000);
    return () => clearTimeout(id);
  }, [s.justAdded]);

  if (!s.settings.onboarded) return <Redirect href="/onboarding" />;

  const live = s.live;
  const goal = s.settings.goalKg;
  const trend = trendSummary(rs);

  // The ring fills from where the goal was set towards the goal, losing or gaining.
  let fraction: number | undefined;
  let reached = false;
  if (cur && goal !== undefined) {
    const start = s.settings.goalFromKg ?? rs.find((r) => r.measuredAt >= (s.settings.goalSetAt ?? 0))?.weightKg ?? rs[0].weightKg;
    const losing = goal < start;
    reached = losing ? cur.weightKg <= goal : goal > start ? cur.weightKg >= goal : true;
    fraction = reached ? 1 : Math.max(0.03, Math.min(1, (start - cur.weightKg) / (start - goal || 1)));
  }

  let centre: ReactNode;
  let under: ReactNode = null;
  if (live) {
    centre = (
      <>
        <Txt v="label" c="actext" style={{ fontFamily: font.bodySemi }}>Reading you now</Txt>
        <Weight value={w(live.weightKg)} unit={unit} />
        <Txt c="ink2" style={{ marginTop: 6, fontSize: 14 }}>Stay barefoot and still</Txt>
      </>
    );
    under = <Txt v="label" c="muted" style={{ fontFamily: font.body }}>Body composition {Math.round(live.progress * 100)}%</Txt>;
  } else if (!cur) {
    centre = (
      <>
        <Txt v="label" c="muted" style={{ fontFamily: font.body }}>No readings yet</Txt>
        <Txt v="display" c="muted" maxScale={1.2} style={{ fontSize: 48, lineHeight: 56 }}>––</Txt>
        <Txt c="ink2" style={{ fontSize: 14 }}>Step on your scale</Txt>
      </>
    );
  } else {
    const chipText = reached ? 'Goal reached' : trend ? `${signed(mass(trend.change))} ${unit} in ${spanLabel(trend.spanDays)}` : rs.length === 1 ? 'First reading' : null;
    centre = (
      <>
        <Weight value={w(cur.weightKg)} unit={unit} />
        {chipText && <Chip text={chipText} muted={!trend && !reached} />}
      </>
    );
    if (goal === undefined) {
      under = <SetGoal />;
    } else if (reached) {
      const past = Math.abs(cur.weightKg - goal);
      under = (
        <>
          <Txt style={{ fontFamily: font.bodySemi, fontSize: 14, textAlign: 'center' }}>{past < 0.05 ? `Right on your ${w(goal)} ${unit} goal` : `${w(past)} ${unit} past your ${w(goal)} ${unit} goal`}</Txt>
          <Txt v="caption" c="muted" style={{ textAlign: 'center' }}>Tap to keep it or set a new one</Txt>
        </>
      );
    } else {
      under = (
        <>
          <Txt style={{ fontFamily: font.bodySemi, fontSize: 15, textAlign: 'center' }}>{w(Math.abs(cur.weightKg - goal))} {unit} to go</Txt>
          <Txt v="caption" c="muted" style={{ textAlign: 'center' }}>Goal {w(goal)} {unit} · tap to change</Txt>
        </>
      );
    }
  }

  const ringLabel = !cur || live ? undefined : goal === undefined ? `${w(cur.weightKg)} ${unit} today. Set a goal` : `${w(cur.weightKg)} ${unit} today. ${reached ? 'Goal reached.' : `${w(Math.abs(cur.weightKg - goal))} ${unit} to your ${w(goal)} ${unit} goal.`} Change goal`;

  return (
    <Ground pad={false}>
      {s.justAdded && cur && <AddedToast weight={w(cur.weightKg)} />}
      <ScrollView contentContainerStyle={{ paddingTop: space.top, paddingHorizontal: 20, paddingBottom: space.tabs }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}>
          <View style={{ flex: 1 }}>
            <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{longDate(Date.now())}</Txt>
            <Txt v="title" style={{ marginTop: 2 }}>{cur ? `${dayLabel(cur.measuredAt)}, ${time(cur.measuredAt)}` : 'Welcome'}</Txt>
          </View>
          <RoundButton icon="settings" label="Settings" href="/settings" />
        </View>

        <Pressable
          accessibilityRole={ringLabel ? 'button' : undefined}
          accessibilityLabel={ringLabel}
          accessibilityLiveRegion="polite"
          disabled={!ringLabel}
          onPress={() => router.push('/goal')}
          style={{ alignSelf: 'center', marginTop: 8 }}
        >
          <Dial fraction={live ? live.progress : fraction} dot={!live && fraction !== undefined} size={RING} top={0}>
            <View style={{ position: 'absolute', left: 30, right: 30, top: 20, height: RING * 0.72, alignItems: 'center', justifyContent: 'center', gap: 6 }}>{centre}</View>
            <View style={{ position: 'absolute', left: 0, right: 0, top: RING * 0.8, alignItems: 'center', gap: 2 }}>{under}</View>
          </Dial>
        </Pressable>

        <StatusLine />

        {cur && !live && (trend ? <TrendCard rs={rs} goal={goal} /> : <FirstTrendCard one={rs.length === 1} />)}
        {cur && <BodyCard cur={cur} rs={rs} />}
        {!cur && <EmptyCard />}
      </ScrollView>
      <Nav active="home" />
    </Ground>
  );
}

function Weight({ value, unit }: { value: string; unit: string }) {
  return (
    <Txt v="display" maxScale={1.15} style={{ fontSize: 52, lineHeight: 58, letterSpacing: -1.4 }}>
      {value}
      <Txt v="title" c="muted" maxScale={1.15} style={{ fontFamily: font.headMedium, letterSpacing: 0, fontSize: 18 }}> {unit}</Txt>
    </Txt>
  );
}

function Chip({ text, muted }: { text: string; muted?: boolean }) {
  const { t } = useTheme();
  return (
    <View style={{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, backgroundColor: muted ? t.seg : t.acsoft, maxWidth: '100%' }}>
      <Txt v="label" c={muted ? 'ink2' : 'actext'} maxScale={1.2} numberOfLines={1} style={{ fontFamily: font.bodySemi, fontSize: 13 }}>{text}</Txt>
    </View>
  );
}

function SetGoal() {
  const { t } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: t.seg }}>
      <Icon name="target" color={t.actext} size={18} stroke={2} />
      <Txt v="label" c="actext" style={{ fontFamily: font.bodySemi, fontSize: 14 }}>Set a goal</Txt>
    </View>
  );
}

/** One quiet line while all is well; a tappable row only when something needs the person. */
function StatusLine() {
  const { t } = useTheme();
  const s = useOrbit();
  const health = useHealthOn();
  const away = s.unseenBackground.length;
  if (s.live) return null;
  if (away > 0) {
    return (
      <Problem
        lead={<Txt v="title" c="actext" style={{ fontFamily: font.headBold, fontSize: 16 }}>{away}</Txt>}
        title={`Added while ${APP} was closed`}
        sub={awayLine(s.readings.filter((r) => s.unseenBackground.includes(r.id)))}
        action="See"
        onPress={() => { s.markBackgroundSeen(); router.push('/history'); }}
      />
    );
  }
  if (s.syncPaused) {
    return <Problem lead={<Icon name="alert" color={t.flag} size={18} stroke={2.2} />} title="Health Connect sync paused" sub="New readings wait on this phone" action="Fix" onPress={() => router.push('/settings')} />;
  }
  if (s.auto !== 'listening' || !s.settings.autoAdd) {
    return (
      <Problem
        lead={<Icon name="alert" color={t.flag} size={18} stroke={2.2} />}
        title="Auto-add is off"
        sub={`Readings need ${APP} open`}
        action="Fix"
        onPress={() => router.push(s.auto === 'unsupported' ? '/auto-unsupported' : '/auto-setup')}
      />
    );
  }
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push('/auto-setup')} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 6, minHeight: 32, marginTop: 4 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.ok }} />
      <Txt v="label" c="muted" style={{ fontFamily: font.body }}>Listening for your scale</Txt>
      <Txt v="label" c="muted" style={{ fontFamily: font.body }}>·</Txt>
      <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{health ? 'Health Connect on' : 'Health Connect off'}</Txt>
    </Pressable>
  );
}

function Problem({ lead, title, sub, action, onPress }: { lead: ReactNode; title: string; sub: string; action: string; onPress: () => void }) {
  const { t } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ marginTop: 8 }}>
      <Soft r={20} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingLeft: 8, paddingRight: 14, minHeight: 56 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: t.acsoft, alignItems: 'center', justifyContent: 'center' }}>{lead}</View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt v="label" style={{ fontFamily: font.bodySemi, fontSize: 14 }}>{title}</Txt>
          <Txt v="label" c="muted" style={{ fontFamily: font.body }} numberOfLines={2}>{sub}</Txt>
        </View>
        <Txt v="label" c="actext" style={{ fontFamily: font.bodySemi, fontSize: 14 }}>{action}</Txt>
      </Soft>
    </Pressable>
  );
}

function TrendCard({ rs, goal }: { rs: StoredReading[]; goal?: number }) {
  const { t } = useTheme();
  const { unit, w, mass } = useUnits();
  const { width } = useWindowDimensions();
  const last = rs[rs.length - 1].measuredAt;
  const month = rs.filter((r) => r.measuredAt >= last - 30 * DAY);
  const trend = trendSummary(rs);
  const pts = month.map((r) => ({ t: r.measuredAt, v: mass(r.weightKg) }));
  const all = smooth(rs.map((r) => mass(r.weightKg)));
  const tr = all.slice(all.length - pts.length);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Last 30 days. Open trends" onPress={() => router.replace('/trends')} style={{ marginTop: 16 }}>
      <Soft style={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt v="label" c="muted" style={{ fontFamily: font.body }}>Last 30 days</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 }}>
              <Txt v="title" style={{ fontSize: 17 }}>Trend {trend ? w(trend.now) : w(rs[rs.length - 1].weightKg)} {unit}</Txt>
              {goal !== undefined && <Txt v="label" c="muted" style={{ fontFamily: font.body }}>goal {w(goal)}</Txt>}
            </View>
          </View>
          <Icon name="chev" color={t.muted} size={20} stroke={2} />
        </View>
        <View style={{ marginTop: 12 }}>
          <TrendChart points={pts} trend={tr} width={Math.max(200, (width || 390) - 40 - 34)} height={92} goal={goal !== undefined ? mass(goal) : undefined} goalLabel={goal !== undefined ? `Goal ${w(goal)}` : undefined} />
        </View>
        <Txt v="caption" c="muted" style={{ marginTop: 10, lineHeight: 17 }}>The line is the smoothed trend. Dots are daily readings, which can move a kilo with water and food.</Txt>
      </Soft>
    </Pressable>
  );
}

function FirstTrendCard({ one }: { one: boolean }) {
  return (
    <Soft style={{ marginTop: 16, padding: 16 }}>
      <Txt style={{ fontFamily: font.bodySemi }}>Your trend starts here</Txt>
      <Txt v="label" c="ink2" style={{ marginTop: 6, lineHeight: 19, fontFamily: font.body }}>
        {one ? 'Weigh in on a few more mornings' : 'A few more mornings'} and a smoothed line shows which way you are really heading, without the day-to-day bounce.
      </Txt>
    </Soft>
  );
}

function EmptyCard() {
  return (
    <Soft style={{ marginTop: 16, padding: 16 }}>
      <Txt style={{ fontFamily: font.bodySemi }}>Readings add themselves</Txt>
      <Txt v="label" c="ink2" style={{ marginTop: 6, lineHeight: 19, fontFamily: font.body }}>
        Step on barefoot and stand still for a few seconds. {APP} saves it, works out body fat and muscle, and shares it with Health Connect.
      </Txt>
      <Txt v="label" c="muted" style={{ marginTop: 6, lineHeight: 19, fontFamily: font.body }}>Same time each morning gives the steadiest trend.</Txt>
    </Soft>
  );
}

function BodyCard({ cur, rs }: { cur: StoredReading; rs: StoredReading[] }) {
  const { t } = useTheme();
  const { unit, w } = useUnits();
  const p = useOrbit((s) => s.settings.profile);
  const scale = useOrbit((s) => s.settings.bmiScale ?? 'asian');
  const rows: { name: string; value: string; unit: string; note: string; ok?: boolean }[] = [];
  const fat = cur.comp.fatPercent;
  if (fat !== undefined) {
    const [lo, hi] = fatRange(p);
    const st = status(fat, [lo, hi]);
    rows.push({ name: 'Body fat', value: fat.toFixed(1), unit: '%', note: st === 'in' ? 'In the usual range for your age' : `${st === 'above' ? 'Above' : 'Below'} the usual ${lo} to ${hi} %`, ok: st === 'in' });
  }
  if (cur.comp.muscleKg !== undefined) {
    const m = trendSummary(rs, (r) => r.comp.muscleKg);
    const note = !m ? 'Skeletal muscle' : Math.abs(m.change) < 0.2 ? `Steady over ${spanLabel(m.spanDays)}` : `${m.change > 0 ? 'Up' : 'Down'} ${w(Math.abs(m.change))} ${unit} in ${spanLabel(m.spanDays)}`;
    rows.push({ name: 'Muscle', value: w(cur.comp.muscleKg), unit, note });
  }
  rows.push({ name: 'BMI', value: cur.comp.bmi.toFixed(1), unit: '', note: bmiNote(cur.comp.bmi, scale) });
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Your body. All measurements" onPress={() => router.push('/metrics')} style={{ marginTop: 12 }}>
      <Soft style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt v="label" c="muted" style={{ fontFamily: font.body }}>Your body</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Txt v="label" c="ink2" style={{ fontFamily: font.bodySemi }}>All 7</Txt>
            <Icon name="chev" color={t.muted} size={16} stroke={2} />
          </View>
        </View>
        {rows.map((r, i) => (
          <View key={r.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8, borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderBottomColor: t.track }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt>{r.name}</Txt>
              <Txt v="caption" c={r.ok ? 'ok' : 'ink2'}>{r.note}</Txt>
            </View>
            <Txt v="title" style={{ fontSize: 17 }}>
              {r.value}
              {r.unit ? <Txt v="caption" c="muted"> {r.unit}</Txt> : null}
            </Txt>
          </View>
        ))}
      </Soft>
    </Pressable>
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

function AddedToast({ weight }: { weight: string }) {
  const { t } = useTheme();
  const s = useOrbit();
  const { unit } = useUnits();
  const health = useHealthOn();
  const insets = useSafeAreaInsets();
  return (
    <View testID="overlay-toast" style={{ position: 'absolute', left: 12, right: 12, top: insets.top + (DEMO_APP ? 22 : 8), zIndex: 2 }} accessibilityRole="alert">
      <Soft r={22} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingLeft: 14, backgroundColor: t.navSolid }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check" color={t.acink} size={16} stroke={2.6} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt style={{ fontFamily: font.bodySemi }}>{weight} {unit} added</Txt>
          <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{health ? 'Saved to Health Connect' : 'Saved on this phone'}</Txt>
        </View>
        <Pressable onPress={() => { if (s.justAdded) s.removeReading(s.justAdded); s.clearJustAdded(); }} style={{ minHeight: 48, paddingHorizontal: 14, borderRadius: 24, justifyContent: 'center' }}>
          <Txt v="label" style={{ fontFamily: font.bodySemi, fontSize: 14 }}>Not me</Txt>
        </Pressable>
      </Soft>
    </View>
  );
}
