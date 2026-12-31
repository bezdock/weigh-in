/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toRecords } from './records.ts';

const base = { id: 'a1', measuredAt: Date.UTC(2026, 11, 28, 2, 12), weightKg: 72.4, sync: 'pending' as const, source: 'open' as const };

test('weight only when there is no body composition', () => {
  const rs = toRecords({ ...base, comp: { bmi: 23.4 } });
  assert.equal(rs.length, 1);
  assert.equal(rs[0].recordType, 'Weight');
  assert.equal(rs[0].time, '2026-12-28T02:12:00.000Z');
  assert.equal(rs[0].metadata.clientRecordId, 'thulas-a1-weight');
});

test('full reading gives five records with stable ids and water as mass', () => {
  const rs = toRecords({ ...base, impedanceOhm: 500, comp: { bmi: 23.4, fatPercent: 18.24, fatMassKg: 13.2, fatFreeMassKg: 59.2, waterPercent: 55, muscleKg: 31, bmrKcal: 1688.6 } });
  assert.deepEqual(rs.map((r) => r.recordType), ['Weight', 'BodyFat', 'LeanBodyMass', 'BodyWaterMass', 'BasalMetabolicRate']);
  const water = rs.find((r) => r.recordType === 'BodyWaterMass');
  assert.ok(water && 'mass' in water && water.mass.value === 39.82);
  const bmr = rs.find((r) => r.recordType === 'BasalMetabolicRate');
  assert.ok(bmr && 'basalMetabolicRate' in bmr && bmr.basalMetabolicRate.value === 1689);
  assert.equal(new Set(rs.map((r) => r.metadata.clientRecordId)).size, 5);
});

test('manual weight without impedance is marked manual entry', () => {
  const [w] = toRecords({ ...base, source: 'manual', comp: { bmi: 23.4 } });
  assert.equal(w.metadata.recordingMethod, 3);
});

test('height rides along when the profile has it, as a manual entry in metres', () => {
  const rs = toRecords({ ...base, comp: { bmi: 23.4 } }, 175);
  const h = rs.find((r) => r.recordType === 'Height');
  assert.ok(h && 'height' in h && h.height.value === 1.75 && h.metadata.recordingMethod === 3);
  assert.ok(rs.every((r) => r.time === rs[0].time));
});
