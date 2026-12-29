import BleManager, { type Peripheral } from 'react-native-ble-manager';
import { driverFor } from '../scale/registry';
import { fullUuid, toHex } from '../scale/hex';
import type { Advertisement, DriverEvent, ScaleDriver } from '../scale/types';

export interface LogLine {
  t: number;
  text: string;
}

export function toAdvertisement(p: Peripheral): Advertisement {
  const m = p.advertising?.manufacturerRawData?.bytes ?? Object.values(p.advertising?.manufacturerData ?? {})[0]?.bytes;
  return {
    id: p.id,
    name: p.name ?? p.advertising?.localName,
    rssi: p.rssi,
    serviceUUIDs: p.advertising?.serviceUUIDs ?? [],
    manufacturerHex: m ? toHex(m) : undefined,
  };
}

export function describe(ev: DriverEvent): string {
  switch (ev.kind) {
    case 'live':
      return `settling ${ev.weightKg.toFixed(2)} kg`;
    case 'stable':
      return `stable ${ev.weightKg.toFixed(2)} kg`;
    case 'impedance':
      return `impedance ${ev.ohm} ohm`;
    case 'done':
      return `reading ${ev.reading.weightKg.toFixed(2)} kg${ev.reading.impedanceOhm ? `, ${ev.reading.impedanceOhm} ohm` : ', weight only'}`;
    case 'unknown':
      return 'not decoded';
  }
}

export interface Connected {
  id: string;
  driver: ScaleDriver | null;
  characteristics: { service: string; characteristic: string; props: string[] }[];
}

/** Connects, lists every characteristic and switches on notifications on all that can notify. */
export async function connectAndListen(adv: Advertisement, log: (s: string) => void): Promise<Connected> {
  await BleManager.connect(adv.id);
  log(`connected to ${adv.id}`);
  const info = await BleManager.retrieveServices(adv.id);
  const chars = (info.characteristics ?? []).map((c) => ({
    service: fullUuid(c.service),
    characteristic: fullUuid(c.characteristic),
    props: Object.keys(c.properties ?? {}),
  }));
  for (const c of chars) log(`char ${c.characteristic} in ${c.service} [${c.props.join(', ')}]`);
  for (const c of chars) {
    if (c.props.includes('Notify') || c.props.includes('Indicate')) {
      try {
        await BleManager.startNotification(adv.id, c.service, c.characteristic);
        log(`listening on ${c.characteristic}`);
      } catch (e) {
        log(`could not listen on ${c.characteristic}: ${String(e)}`);
      }
    }
  }
  return { id: adv.id, driver: driverFor(adv), characteristics: chars };
}
