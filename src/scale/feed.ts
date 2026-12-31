import { useOrbit } from '../data/store';
import { syncNow } from '../health/sync';
import type { DriverEvent, Reading } from './types';

/**
 * Turns driver events into what Home and Weigh in show: the live weight, a progress ring that keeps
 * moving while the body measurement runs, then the saved reading. Used by the real scale and the
 * demo's pretend scale alike, so both run the same path.
 */
export function onConnected() {
  useOrbit.getState().setLive({ weightKg: 0, progress: 0.05 });
}

export function applyEvents(events: DriverEvent[]): Reading | null {
  const st = useOrbit.getState();
  const p = st.live?.progress ?? 0.05;
  for (const ev of events) {
    if (ev.kind === 'live') st.setLive({ weightKg: ev.weightKg, progress: Math.min(0.45, Math.max(0.1, p + 0.04)) });
    if (ev.kind === 'stable') st.setLive({ weightKg: ev.weightKg, progress: Math.min(0.78, Math.max(0.5, p + 0.03)) });
    if (ev.kind === 'impedance') st.setLive({ weightKg: st.live?.weightKg ?? 0, progress: Math.max(0.8, p) });
    if (ev.kind === 'done') return ev.reading;
  }
  return null;
}

export function saveFromScale(r: Reading) {
  const st = useOrbit.getState();
  st.setLive(undefined);
  st.addReading(r, 'open');
  syncNow();
}

export function clearLive() {
  useOrbit.getState().setLive(undefined);
}
