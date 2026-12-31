/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yourScale } from './drivers/yourScale.ts';
import { fromHex, xorSum } from './hex.ts';

/** Builds a packet with a valid trailing XOR checksum. */
function pkt(bytes: number[]): Uint8Array {
  const b = new Uint8Array([...bytes, 0]);
  b[b.length - 1] = xorSum(b, b.length - 1);
  return b;
}
const weight = (kg: number, status: number) => {
  const raw = Math.round(kg * 100);
  return pkt([0xcf, 0x00, 0x00, raw & 0xff, raw >> 8, 0, 0, 0, 0, status]);
};

test('matches by name or service', () => {
  assert.ok(yourScale.matches({ id: 'a', name: 'CULT-SCALE', rssi: -50, serviceUUIDs: [] }));
  assert.ok(yourScale.matches({ id: 'a', rssi: -50, serviceUUIDs: ['FFF0'] }));
  assert.ok(!yourScale.matches({ id: 'a', name: 'Watch', rssi: -50, serviceUUIDs: ['180d'] }));
});

test('weight only: stable without a body measurement finishes at once', () => {
  const s = yourScale.session();
  assert.deepEqual(s.push(weight(72.3, 0x01), 1), [{ kind: 'live', weightKg: 72.3 }]);
  const ev = s.push(weight(72.4, 0x00), 2);
  assert.equal(ev.at(-1)!.kind, 'done');
  assert.equal(s.finish(3), null);
});

test('full measurement: weight, impedance, then four result packets', () => {
  const s = yourScale.session();
  s.push(weight(72.4, 0x08), 1);
  const imp = pkt([0xbe, 0x00, 0x33, 0x0b, 0xc5, 0x0b, 0xe0, 0x01, 0x58, 0x0b, 0x6c, 0x0a]);
  assert.deepEqual(s.push(imp, 2), [{ kind: 'impedance', ohm: 480 }]);
  const res = new Uint8Array(17).fill(0xdf);
  let last: ReturnType<typeof s.push> = [];
  for (let i = 0; i < 4; i++) last = s.push(res, 3 + i);
  assert.deepEqual(last, [{ kind: 'done', reading: { measuredAt: 6, weightKg: 72.4, impedanceOhm: 480, driverId: 'your-scale' } }]);
});

test('bad checksum is reported, not trusted', () => {
  const s = yourScale.session();
  const bad = weight(72.4, 0x00);
  bad[10] ^= 0xff;
  assert.equal(s.push(bad, 1)[0].kind, 'unknown');
});

test('hex round trip', () => {
  assert.deepEqual([...fromHex('cf00ff')], [0xcf, 0x00, 0xff]);
});
