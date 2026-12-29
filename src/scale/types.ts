/** What a scan saw, independent of the Bluetooth library. */
export interface Advertisement {
  id: string;
  name?: string;
  rssi: number;
  serviceUUIDs: string[];
  manufacturerHex?: string;
}

/** The one reading format every driver produces. Everything after the driver works only on this. */
export interface Reading {
  measuredAt: number;
  weightKg: number;
  /** Whole-body impedance in ohms, if the scale measured it. */
  impedanceOhm?: number;
  driverId: string;
}

export type DriverEvent =
  | { kind: 'live'; weightKg: number }
  | { kind: 'stable'; weightKg: number }
  | { kind: 'impedance'; ohm: number }
  | { kind: 'done'; reading: Reading }
  | { kind: 'unknown'; hex: string };

export interface DriverSession {
  /** Feed one notification packet; returns what it meant. */
  push(packet: Uint8Array, at: number): DriverEvent[];
  /** Called when the scale disconnects; may return a weight-only reading if one was stable. */
  finish(at: number): Reading | null;
}

export interface ScaleDriver {
  id: string;
  /** True when an advertisement looks like this scale. */
  matches(adv: Advertisement): boolean;
  link: 'gatt';
  service: string;
  notify: string;
  /** Seconds the native background capture listens for one weigh-in. */
  listenSeconds: number;
  session(): DriverSession;
}
