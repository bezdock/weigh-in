import { fullUuid, toHex, u16le, xorSum } from '../hex.ts';
import type { Advertisement, DriverEvent, DriverSession, Reading, ScaleDriver } from '../types.ts';

/**
 * Driver for the supported scale, written for Thulas from the packet layout below.
 * Layout, as observed for this scale family (and to be confirmed on the real scale in the test build):
 *  - service 0xFFF0, notifications on 0xFFF4; switching notifications on starts the stream
 *  - 0xCF, 11 bytes: weight u16 LE at [3..4] in 1/100 kg, status at [9]
 *      status 0x01 settling, 0x00 stable (no body measurement), 0x08 measuring, 0x05 stable with measurement
 *  - 0xBE, 13 bytes: five u16 LE impedances at [2..11]; packet index at [1]; the third value of packet 0 is whole-body
 *  - 0xDF, 17 bytes: the scale's own body result, encrypted; counted to know the measurement finished
 *  - last byte of each packet is an XOR checksum of the bytes before it
 */
const SERVICE = fullUuid('fff0');
const NOTIFY = fullUuid('fff4');

export const yourScale: ScaleDriver = {
  id: 'your-scale',
  link: 'gatt',
  service: SERVICE,
  notify: NOTIFY,
  listenSeconds: 30,

  matches(adv: Advertisement) {
    const name = (adv.name ?? '').toUpperCase();
    const hasService = adv.serviceUUIDs.some((u) => fullUuid(u) === SERVICE);
    return name.startsWith('CULT') || hasService;
  },

  session(): DriverSession {
    let weight = 0;
    let impedance: number | undefined;
    let resultPackets = 0;
    let measuring = false;
    let done = false;

    const reading = (at: number, withImpedance: boolean): Reading => ({
      measuredAt: at,
      weightKg: weight,
      impedanceOhm: withImpedance ? impedance : undefined,
      driverId: 'your-scale',
    });

    return {
      push(p, at) {
        const out: DriverEvent[] = [];
        if (p.length === 0) return out;
        const type = p[0];
        if (type === 0xcf && p.length >= 11 && xorSum(p, 10) === p[10]) {
          const kg = u16le(p, 3) / 100;
          const status = p[9];
          if (kg <= 0 || status === 0x01) {
            if (kg > 0) out.push({ kind: 'live', weightKg: kg });
          } else if (status === 0x00) {
            weight = kg;
            out.push({ kind: 'stable', weightKg: kg });
            if (!measuring && !done) {
              done = true;
              out.push({ kind: 'done', reading: reading(at, false) });
            }
          } else {
            weight = kg;
            measuring = true;
            out.push({ kind: 'stable', weightKg: kg });
          }
        } else if (type === 0xbe && p.length >= 13 && xorSum(p, 12) === p[12]) {
          if (p[1] === 0x00) {
            impedance = u16le(p, 6);
            out.push({ kind: 'impedance', ohm: impedance });
          }
        } else if (type === 0xdf && p.length >= 17) {
          resultPackets++;
          if (resultPackets >= 4 && impedance && weight > 0 && !done) {
            done = true;
            out.push({ kind: 'done', reading: reading(at, true) });
          }
        } else {
          out.push({ kind: 'unknown', hex: toHex(p) });
        }
        return out;
      },
      finish(at) {
        if (done || weight <= 0) return null;
        done = true;
        return reading(at, !!impedance);
      },
    };
  },
};
