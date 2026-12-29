import { AppState, Platform } from 'react-native';
import BleManager from 'react-native-ble-manager';
import ScaleCapture from '../../modules/scale-capture';
import { useOrbit } from '../data/store';
import { syncNow } from '../health/sync';
import { toAdvertisement } from '../lab/lab';
import { readingsFromCaptures } from './captures';
import { fullUuid } from './hex';
import { driverFor, drivers } from './registry';
import type { DriverSession, ScaleDriver } from './types';

/**
 * While Orbit is open: scan for the paired scale, connect when it wakes, show the live weight on Home
 * and save the reading when it finishes. Also pulls in readings the native worker caught while closed.
 */
let started = false;
let paused = false;
let busy = false;
let session: DriverSession | null = null;
let driver: ScaleDriver | null = null;
let lastImport = 0;

export function pauseListener(p: boolean) {
  paused = p;
  if (p) BleManager.stopScan().catch(() => {});
  else scanLoop();
}

export function startListener() {
  if (started || Platform.OS !== 'android') return;
  started = true;
  BleManager.start({ showAlert: false }).catch(() => {});
  BleManager.onDiscoverPeripheral(async (p) => {
    const { scaleId } = useOrbit.getState().settings;
    if (paused || busy || !scaleId || p.id !== scaleId) return;
    driver = driverFor(toAdvertisement(p)) ?? drivers[0];
    busy = true;
    await BleManager.stopScan().catch(() => {});
    try {
      await BleManager.connect(p.id);
      await BleManager.retrieveServices(p.id);
      session = driver.session();
      useOrbit.getState().setLive({ weightKg: 0, progress: 0.05 });
      await BleManager.startNotification(p.id, driver.service, driver.notify);
    } catch {
      end();
    }
  });
  BleManager.onDidUpdateValueForCharacteristic((e) => {
    if (!session || !driver || fullUuid(e.characteristic) !== driver.notify) return;
    const st = useOrbit.getState();
    for (const ev of session.push(new Uint8Array(e.value), Date.now())) {
      if (ev.kind === 'live') st.setLive({ weightKg: ev.weightKg, progress: 0.2 });
      if (ev.kind === 'stable') st.setLive({ weightKg: ev.weightKg, progress: 0.5 });
      if (ev.kind === 'impedance') st.setLive({ weightKg: st.live?.weightKg ?? 0, progress: 0.8 });
      if (ev.kind === 'done') {
        save(ev.reading);
        BleManager.disconnect(e.peripheral).catch(() => {});
      }
    }
  });
  BleManager.onDisconnectPeripheral(() => {
    const r = session?.finish(Date.now());
    if (r) save(r);
    end();
  });
  AppState.addEventListener('change', (s) => {
    if (s === 'active') {
      importBackground();
      scanLoop();
    } else BleManager.stopScan().catch(() => {});
  });
  importBackground();
  scanLoop();
}

function save(r: Parameters<ReturnType<typeof useOrbit.getState>['addReading']>[0]) {
  session = null;
  const st = useOrbit.getState();
  st.setLive(undefined);
  st.addReading(r, 'open');
  syncNow();
}

function end() {
  session = null;
  busy = false;
  useOrbit.getState().setLive(undefined);
  setTimeout(scanLoop, 1500);
}

async function scanLoop() {
  const st = useOrbit.getState();
  if (paused || busy || !st.settings.scaleId || AppState.currentState !== 'active') return;
  try {
    // 20 s windows; onStopScan is not needed, the next foreground or end() restarts it.
    await BleManager.scan({ seconds: 20 });
    setTimeout(scanLoop, 21_000);
  } catch {
    // Bluetooth off or no permission; Home shows Auto-add as off.
  }
}

function importBackground() {
  if (!ScaleCapture) return;
  const st = useOrbit.getState();
  const after = Math.max(lastImport, st.readings.at(-1)?.measuredAt ?? 0);
  const found = readingsFromCaptures(ScaleCapture.readCaptures(), drivers[0], after);
  lastImport = Date.now();
  for (const r of found) st.addReading(r, 'background');
  if (found.length) syncNow();
}
