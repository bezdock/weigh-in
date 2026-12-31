import { Platform } from 'react-native';
import { useOrbit } from '../data/store';
import { saveReading } from '../data/db';
import { DEMO_APP } from '../demo/flag';
import { clientIdsFor, RECORD_TYPES, toRecords } from './records';

type HC = typeof import('react-native-health-connect');
let hc: HC | null | undefined;
async function lib(): Promise<HC | null> {
  if (hc !== undefined) return hc;
  if (Platform.OS !== 'android') return (hc = null);
  try {
    hc = await import('react-native-health-connect');
    const ok = await hc.initialize();
    if (!ok) hc = null;
  } catch {
    hc = null;
  }
  return hc;
}

export const PERMISSIONS = [
  ...RECORD_TYPES.map((recordType) => ({ accessType: 'write' as const, recordType })),
  { accessType: 'read' as const, recordType: 'Weight' as const },
];

/** SDK status 3 means Health Connect is installed and ready. */
export async function healthAvailable() {
  if (Platform.OS !== 'android') return false;
  try {
    const { getSdkStatus, SdkAvailabilityStatus } = await import('react-native-health-connect');
    return (await getSdkStatus()) === SdkAvailabilityStatus.SDK_AVAILABLE;
  } catch {
    return false;
  }
}

export async function connectHealth(): Promise<boolean> {
  const h = await lib();
  if (!h) return false;
  const granted = await h.requestPermission(PERMISSIONS);
  return granted.some((g) => g.accessType === 'write' && g.recordType === 'Weight');
}

/** The record types the person allowed Thulas to write. Health Connect lets them untick any one. */
async function writable(h: HC) {
  const g = await h.getGrantedPermissions();
  return new Set(g.filter((p) => p.accessType === 'write' && 'recordType' in p).map((p) => (p as { recordType: string }).recordType));
}

/** Sends every pending reading. Safe to call often: clientRecordId turns repeats into updates. */
/** Whether readings go to Health Connect. Always in Thulas; in the demo app only after the demo switch. */
export const healthOn = () => !DEMO_APP || !!useOrbit.getState().settings.demoHealth;
/** The same as a hook, for screens, so they re-render when the demo switch changes. */
export function useHealthOn() {
  const on = useOrbit((s) => s.settings.demoHealth);
  return !DEMO_APP || !!on;
}

export async function syncNow(): Promise<number> {
  const s = useOrbit.getState();
  if (!healthOn()) {
    // Demo with Health Connect off: pretend readings stay in Thulas.
    if (s.readings.some((r) => r.sync === 'pending')) {
      const readings = s.readings.map((r) => (r.sync === 'pending' ? { ...r, sync: 'off' as const } : r));
      useOrbit.setState({ readings });
      for (const r of readings) if (r.sync === 'off') saveReading(r);
    }
    return 0;
  }
  const pending = s.readings.filter((r) => r.sync === 'pending');
  const h = await lib();
  const allowed = h ? await writable(h) : new Set<string>();
  if (!h || !allowed.has('Weight')) {
    if (pending.length) useOrbit.setState({ syncPaused: true });
    return 0;
  }
  let sent = 0;
  for (const r of pending) {
    try {
      // A batch with one type that isn't allowed fails whole, so send only the allowed ones.
      const recs = toRecords(r, s.settings.profile.heightCm).filter((x) => allowed.has(x.recordType));
      await h.insertRecords(recs as Parameters<HC['insertRecords']>[0]);
      const done = { ...r, sync: 'synced' as const };
      useOrbit.setState((st) => ({ readings: st.readings.map((x) => (x.id === r.id ? done : x)) }));
      await saveReading(done);
      sent++;
    } catch {
      useOrbit.setState({ syncPaused: true });
      return sent;
    }
  }
  useOrbit.setState({ syncPaused: false });
  return sent;
}

/**
 * Demo app only: deletes every record this app wrote to Health Connect. Health Connect limits a time-range
 * delete to the calling app's own records, so nothing from Thulas or any other app is touched.
 */
export async function removeAllOwnRecords(): Promise<boolean> {
  if (!DEMO_APP) return false;
  const h = await lib();
  if (!h) return false;
  const range = { operator: 'between' as const, startTime: '2000-01-01T00:00:00.000Z', endTime: new Date(Date.now() + 86_400_000).toISOString() };
  try {
    for (const t of RECORD_TYPES) await h.deleteRecordsByTimeRange(t, range);
  } catch {
    return false;
  }
  const readings = useOrbit.getState().readings.map((r) => (r.sync === 'synced' ? { ...r, sync: 'off' as const } : r));
  useOrbit.setState({ readings });
  for (const r of readings) saveReading(r);
  return true;
}

/** Removes a deleted reading's records from Health Connect. */
export async function unsyncReading(id: string) {
  const h = await lib();
  if (!h) return;
  const ids = clientIdsFor(id);
  for (const t of RECORD_TYPES) {
    try {
      await h.deleteRecordsByUuids(t, [], [ids[t]]);
    } catch {
      // Nothing there for that type.
    }
  }
}
