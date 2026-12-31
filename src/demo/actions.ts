import { router } from 'expo-router';
import { composition } from '../body/composition';
import { sampleReadings } from '../data/sample';
import { useOrbit } from '../data/store';
import type { StoredReading } from '../data/types';
import { connectHealth, healthOn, syncNow } from '../health/sync';
import { nextWeight } from './simScale';
import { useDemo } from './state';

const DAY = 86_400_000;
const syncState = (): StoredReading['sync'] => (healthOn() ? 'pending' : 'off');

/** 30 days of sample readings ending yesterday morning, so a step-on today lands as today's reading. */
export function seedHistory() {
  const st = useOrbit.getState();
  const end = new Date(Date.now() - DAY);
  end.setHours(7, 42, 0, 0);
  const sample = sampleReadings();
  const shift = end.getTime() - sample.at(-1)!.measuredAt;
  const seeded: StoredReading[] = sample.map((r) => {
    const measuredAt = r.measuredAt + shift;
    return { ...r, id: `${measuredAt}-${Math.round(r.weightKg * 100)}`, measuredAt, comp: composition(r.weightKg, r.impedanceOhm, st.settings.profile, new Date(measuredAt)), sync: syncState(), source: 'open' };
  });
  const keep = st.readings.filter((r) => !seeded.some((x) => x.id === r.id));
  useOrbit.setState({ readings: [...keep, ...seeded].sort((a, b) => a.measuredAt - b.measuredAt) });
  syncNow();
}

/** Two readings as if the scale was used while Thulas was closed: last night and this morning. */
export function addWhileClosed() {
  const st = useOrbit.getState();
  const last = st.readings.at(-1)?.weightKg;
  const now = Date.now();
  const lastNight = new Date(now - DAY);
  lastNight.setHours(21, 5, 0, 0);
  const a = nextWeight(last);
  st.addReading({ measuredAt: lastNight.getTime(), weightKg: a, impedanceOhm: 484, driverId: 'your-scale' }, 'background');
  st.addReading({ measuredAt: now - 40 * 60_000, weightKg: nextWeight(a), impedanceOhm: 481, driverId: 'your-scale' }, 'background');
  syncNow();
}

export function clearReadings() {
  useOrbit.setState({ readings: [], unseenBackground: [], justAdded: undefined });
}

export function startOver() {
  const initial = useOrbit.getInitialState().settings;
  const keepHealth = useOrbit.getState().settings.demoHealth;
  useOrbit.setState({ readings: [], unseenBackground: [], justAdded: undefined, live: undefined, auto: 'listening', syncPaused: false, settings: { ...initial, scaleId: undefined, demoHealth: keepHealth } });
  useDemo.getState().set({ bluetoothOff: false, scaleMissing: false });
  router.replace('/onboarding');
}

export function resetScreens() {
  useOrbit.setState({ auto: 'listening', syncPaused: false, unseenBackground: [] });
  useOrbit.getState().setAutoAdd(true);
  useDemo.getState().set({ bluetoothOff: false, scaleMissing: false });
}

/** Turning Health Connect on asks Health Connect, then sends the demo readings that stayed on the phone. */
export async function setDemoHealth(on: boolean): Promise<boolean> {
  const st = useOrbit.getState();
  if (!on) {
    useOrbit.setState({ settings: { ...st.settings, demoHealth: false } });
    return true;
  }
  const ok = await connectHealth().catch(() => false);
  if (!ok) return false;
  useOrbit.setState({
    settings: { ...useOrbit.getState().settings, demoHealth: true },
    readings: useOrbit.getState().readings.map((r) => (r.sync === 'off' ? { ...r, sync: 'pending' as const } : r)),
  });
  await syncNow();
  return true;
}
