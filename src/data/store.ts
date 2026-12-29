import { create } from 'zustand';
import { composition, type Profile } from '../body/composition.ts';
import type { Reading } from '../scale/types.ts';
import { sampleProfile, sampleReadings } from './sample.ts';
import type { AutoState, Settings, StoredReading } from './types.ts';

interface State {
  settings: Settings;
  readings: StoredReading[];
  auto: AutoState;
  /** Readings that came in while the app was closed and haven't been seen yet. */
  unseenBackground: string[];
  /** Set when a reading has just arrived with the app open, for the toast. */
  justAdded?: string;
  live?: { weightKg: number; progress: number };
  syncPaused: boolean;
  addReading(r: Reading, source: StoredReading['source']): StoredReading;
  removeReading(id: string): void;
  setProfile(p: Profile): void;
  setGoal(kg?: number): void;
  setBmiScale(b: Settings['bmiScale']): void;
  setAuto(a: AutoState): void;
  setAutoAdd(on: boolean): void;
  setScale(id?: string): void;
  setUnit(u: Settings['unit']): void;
  finishOnboarding(): void;
  setLive(l?: State['live']): void;
  clearJustAdded(): void;
  markBackgroundSeen(): void;
  load(readings: StoredReading[], settings?: Settings): void;
}

/** Sample readings show only in the preview build (EXPO_PUBLIC_DEMO=1), never on a real install. */
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';

const DEMO_SETTINGS: Settings = { profile: sampleProfile, goalKg: 70, unit: 'kg', autoAdd: true, onboarded: true, scaleId: 'demo' };

export const useOrbit = create<State>((set, get) => ({
  settings: DEMO
    ? DEMO_SETTINGS
    : { profile: { heightCm: 170, birthYear: 1995, sex: 'male' }, unit: 'kg', autoAdd: true, onboarded: false },
  readings: DEMO ? sampleReadings() : [],
  auto: 'listening',
  unseenBackground: [],
  syncPaused: false,
  addReading(r, source) {
    const s = get();
    const stored: StoredReading = {
      id: `${r.measuredAt}-${Math.round(r.weightKg * 100)}`,
      measuredAt: r.measuredAt,
      weightKg: r.weightKg,
      impedanceOhm: r.impedanceOhm,
      comp: composition(r.weightKg, r.impedanceOhm, s.settings.profile, new Date(r.measuredAt)),
      sync: 'pending',
      source,
    };
    set({
      readings: [...s.readings.filter((x) => x.id !== stored.id), stored].sort((a, b) => a.measuredAt - b.measuredAt),
      justAdded: source === 'open' ? stored.id : s.justAdded,
      unseenBackground: source === 'background' ? [...s.unseenBackground, stored.id] : s.unseenBackground,
    });
    return stored;
  },
  removeReading(id) {
    set({ readings: get().readings.filter((r) => r.id !== id) });
  },
  setProfile(p) {
    set({ settings: { ...get().settings, profile: p } });
  },
  setGoal(kg) {
    const s = get();
    const from = s.readings.at(-1)?.weightKg;
    set({ settings: { ...s.settings, goalKg: kg, goalFromKg: kg === undefined ? undefined : from, goalSetAt: kg === undefined ? undefined : Date.now() } });
  },
  setBmiScale(b) {
    set({ settings: { ...get().settings, bmiScale: b } });
  },
  setAuto(a) {
    set({ auto: a });
  },
  setAutoAdd(on) {
    set({ settings: { ...get().settings, autoAdd: on } });
  },
  setScale(id) {
    set({ settings: { ...get().settings, scaleId: id } });
  },
  setUnit(u) {
    set({ settings: { ...get().settings, unit: u } });
  },
  finishOnboarding() {
    set({ settings: { ...get().settings, onboarded: true } });
  },
  setLive(l) {
    set({ live: l });
  },
  clearJustAdded() {
    set({ justAdded: undefined });
  },
  markBackgroundSeen() {
    set({ unseenBackground: [] });
  },
  load(readings, settings) {
    set({ readings, ...(settings ? { settings } : {}) });
  },
}));

export const latest = (rs: StoredReading[]) => rs.at(-1);
export const previous = (rs: StoredReading[]) => rs.at(-2);

/** Preview build only: puts the store in one of the designed states, keyed by URL, for the screenshot checks. */
export function applyDemoState(path: string) {
  if (!DEMO) return;
  const readings = sampleReadings();
  const last = readings.at(-1)!;
  const base: Pick<State, 'settings' | 'readings' | 'live' | 'justAdded' | 'unseenBackground' | 'auto' | 'syncPaused'> = { settings: DEMO_SETTINGS, readings, live: undefined, justAdded: undefined, unseenBackground: [], auto: 'listening', syncPaused: false };
  const variant: Record<string, Partial<typeof base>> = {
    '/preview/live': { live: { weightKg: 72.4, progress: 0.62 } },
    '/preview/added': { justAdded: last.id },
    '/preview/away': { unseenBackground: readings.slice(-2).map((r) => r.id) },
    '/preview/autooff': { auto: 'off' },
    '/preview/sync': { syncPaused: true },
    '/preview/empty': { readings: [], settings: { ...DEMO_SETTINGS, goalKg: undefined } },
  };
  const patch = { ...base, ...(variant[path] ?? {}) };
  if (path.startsWith('/onboarding')) patch.settings = { ...DEMO_SETTINGS, onboarded: false };
  // Zustand serves its initial state object during server rendering, so the preview patches that too.
  Object.assign(useOrbit.getInitialState(), patch);
  useOrbit.setState(patch);
}
