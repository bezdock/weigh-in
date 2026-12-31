import { AppState, Platform } from 'react-native';
import BleManager from 'react-native-ble-manager';
import ScaleCapture from '../../modules/scale-capture';
import { useOrbit } from '../data/store';
import { syncNow } from '../health/sync';
import { DEMO_APP } from '../demo/flag';
import { applyEvents, clearLive, onConnected, saveFromScale } from './feed';
import { toAdvertisement } from '../lab/lab';
import { readingsFromCaptures } from './captures';
import { fullUuid } from './hex';
import { driverFor, drivers } from './registry';
import type { DriverSession, ScaleDriver } from './types';

/**
 * While Thulas is open: scan for the paired scale, connect when it wakes, show the live weight on Home
 * and save the reading when it finishes. Also pulls in readings the native worker caught while closed.
 */
let started = false;
let paused = false;
let busy = false;
let session: DriverSession | null = null;
let driver: ScaleDriver | null = null;
let lastImport = 0;

export function pauseListener(p: boolean) {
  if (DEMO_APP) return;
  paused = p;
  if (p) BleManager.stopScan().catch(() => {});
  else scanLoop();
}

export function startListener() {
  if (started || Platform.OS !== 'android') return;
  started = true;
  // The demo app has no Bluetooth: its pretend scale feeds the same events from src/demo/simScale.
  if (DEMO_APP) return;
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
      onConnected();
      await BleManager.startNotification(p.id, driver.service, driver.notify);
    } catch {
      end();
    }
  });
  BleManager.onDidUpdateValueForCharacteristic((e) => {
    if (!session || !driver || fullUuid(e.characteristic) !== driver.notify) return;
    const done = applyEvents(session.push(new Uint8Array(e.value), Date.now()));
    if (done) {
      save(done);
      BleManager.disconnect(e.peripheral).catch(() => {});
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

function save(r: Parameters<typeof saveFromScale>[0]) {
  session = null;
  saveFromScale(r);
}

function end() {
  session = null;
  busy = false;
  clearLive();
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
