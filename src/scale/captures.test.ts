/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readingsFromCaptures } from './captures.ts';
import { yourScale } from './drivers/yourScale.ts';
import { toHex, xorSum } from './hex.ts';

const weightHex = (kg: number, status: number) => {
  const raw = Math.round(kg * 100);
  const b = new Uint8Array([0xcf, 0, 0, raw & 0xff, raw >> 8, 0, 0, 0, 0, status, 0]);
  b[10] = xorSum(b, 10);
  return toHex(b);
};
const char = '0000fff4-0000-1000-8000-00805f9b34fb';

test('decodes background captures and skips old ones', () => {
  const lines = [
    { t: 100, source: 'scan-wake', address: 'AA', packets: [{ t: 90, char, hex: weightHex(72.1, 0) }] },
    { t: 200, source: 'companion', address: 'AA', packets: [{ t: 190, char, hex: weightHex(71.9, 1) }, { t: 195, char, hex: weightHex(72.0, 0) }] },
    { t: 300, source: 'scan-wake', address: 'AA', packets: [{ t: 290, char: '00002a19-0000-1000-8000-00805f9b34fb', hex: '64' }] },
  ]
    .map((l) => JSON.stringify(l))
    .join('\n');
  const rs = readingsFromCaptures(lines + '\nnot json\n', yourScale, 100);
  assert.equal(rs.length, 1);
  assert.equal(rs[0].weightKg, 72);
  assert.equal(rs[0].measuredAt, 195);
});
