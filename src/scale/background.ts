import ScaleCapture from '../../modules/scale-capture';
import { useOrbit } from '../data/store';
import { DEMO_APP } from '../demo/flag';
import { drivers } from './registry';

/**
 * Turns on closed-app capture for the paired scale with the filtered background scan (way 1).
 * The companion-device way (way 2) needs a system pairing dialog, so it stays in Scale test until
 * test results show which way the phone keeps alive.
 */
export function enableBackground(): boolean {
  const { settings, setAuto } = useOrbit.getState();
  // The demo's pretend scale needs no background scan.
  if (DEMO_APP) {
    setAuto('listening');
    return true;
  }
  if (!ScaleCapture || !settings.scaleId) return false;
  const d = drivers[0];
  ScaleCapture.setConfig(settings.scaleId, d.service, d.notify, d.listenSeconds);
  const ok = ScaleCapture.startScanWake();
  setAuto(ok ? 'listening' : 'off');
  return ok;
}

export function disableBackground() {
  if (!DEMO_APP) ScaleCapture?.stopScanWake();
  useOrbit.getState().setAuto('off');
}
