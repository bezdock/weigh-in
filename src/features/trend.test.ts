/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { smooth, spanLabel, trendSummary } from './trend.ts';
import type { StoredReading } from '../data/types.ts';

const DAY = 86_400_000;
const r = (d: number, kg: number): StoredReading => ({ id: String(d), measuredAt: d * DAY, weightKg: kg, comp: { bmi: 22 }, sync: 'off', source: 'open' });

test('smoothing damps a one-day spike', () => {
  const s = smooth([72, 72, 74, 72]);
  assert.ok(s[2] < 72.5);
});

test('no trend from fewer than three readings or a short span', () => {
  assert.equal(trendSummary([r(0, 72), r(1, 72)]), null);
  assert.equal(trendSummary([r(0, 72), r(1, 72), r(2, 71.8)]), null);
});

test('steady loss shows as a negative change over the span', () => {
  const rs = Array.from({ length: 29 }, (_, i) => r(i, 74 - i * 0.06));
  const t = trendSummary(rs)!;
  assert.equal(t.spanDays, 28);
  assert.ok(t.change < -1 && t.change > -1.8);
  assert.equal(spanLabel(28), '4 weeks');
  assert.equal(spanLabel(9), '9 days');
});
