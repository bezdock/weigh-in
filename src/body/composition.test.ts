/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { composition, fatRange, status } from './composition.ts';

const sampleProfile = { heightCm: 176, birthYear: 1995, sex: 'male' as const };
const at = new Date('2026-12-28T07:42:00');

test('BMI only without impedance', () => {
  assert.deepEqual(composition(72.4, undefined, sampleProfile, at), { bmi: 23.4 });
});

test('composition stays in plausible ranges', () => {
  const c = composition(72.4, 480, sampleProfile, at);
  assert.ok(c.fatPercent! > 8 && c.fatPercent! < 35, `fat ${c.fatPercent}`);
  assert.ok(c.waterPercent! > 45 && c.waterPercent! < 70, `water ${c.waterPercent}`);
  assert.ok(c.muscleKg! > 20 && c.muscleKg! < 45, `muscle ${c.muscleKg}`);
  assert.ok(c.bmrKcal! > 1300 && c.bmrKcal! < 2100, `bmr ${c.bmrKcal}`);
  assert.equal(Math.round((c.fatMassKg! + c.fatFreeMassKg!) * 10) / 10, 72.4);
});

test('higher impedance means more fat', () => {
  const low = composition(72.4, 420, sampleProfile, at).fatPercent!;
  const high = composition(72.4, 560, sampleProfile, at).fatPercent!;
  assert.ok(high > low);
});

test('ranges', () => {
  assert.deepEqual(fatRange(sampleProfile, at), [8, 19]);
  assert.equal(status(22.2, [8, 19]), 'above');
  assert.equal(status(15, [8, 19]), 'in');
});
