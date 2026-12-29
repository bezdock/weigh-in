import { Platform } from 'react-native';
import { useOrbit } from '../data/store';
import { saveReading } from '../data/db';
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
  { accessType: 'write' as const, recordType: 'Height' as const },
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

async function canWrite(h: HC) {
  const g = await h.getGrantedPermissions();
  return g.some((p) => p.accessType === 'write' && 'recordType' in p && p.recordType === 'Weight');
}

/** Sends every pending reading. Safe to call often: clientRecordId turns repeats into updates. */
export async function syncNow(): Promise<number> {
  const s = useOrbit.getState();
  const pending = s.readings.filter((r) => r.sync === 'pending');
  const h = await lib();
  if (!h || !(await canWrite(h))) {
    if (pending.length) useOrbit.setState({ syncPaused: true });
    return 0;
  }
  let sent = 0;
  for (const r of pending) {
    try {
      await h.insertRecords(toRecords(r) as Parameters<HC['insertRecords']>[0]);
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
