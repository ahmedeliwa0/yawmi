// The date core: day keys, week starts, the month grid, and the labels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const C = globalThis.__yawmi.CORE;

test('a day key is local, zero padded, and round-trips', () => {
  assert.equal(C.key(new Date(2026, 0, 5)), '2026-01-05');
  assert.equal(C.parse('2026-01-05').getDate(), 5);
  assert.equal(C.key(C.parse('2026-01-05')), '2026-01-05');
});

test('adding days crosses months and years', () => {
  assert.equal(C.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(C.addDays('2026-03-01', -1), '2026-02-28');
});

test('the week starts on Saturday', () => {
  // 2026-12-10 is a Thursday, so its week starts on Saturday the 5th
  assert.equal(C.weekStart('2026-12-10'), '2026-12-05');
  assert.equal(C.wIdx('2026-12-05'), 0);
});

test('a month grid is whole Saturday weeks covering the month', () => {
  const weeks = C.monthWeeks(2026, 11);
  assert.equal(C.wIdx(weeks[0]), 0);
  const all = weeks.flatMap((s) => [0,1,2,3,4,5,6].map((i) => C.addDays(s, i)));
  assert.ok(all.includes('2026-12-01'));
  assert.ok(all.includes('2026-12-31'));
  assert.equal(all.length % 7, 0);
});

test('days in a month know about leap years', () => {
  assert.equal(C.daysIn(2024, 1), 29);
  assert.equal(C.daysIn(2026, 1), 28);
  assert.equal(C.daysIn(2026, 11), 31);
});

test('a long date names the weekday and the month', () => {
  assert.equal(C.longDate('2026-12-05'), 'السبت 5 ديسمبر');
});

test('a range inside one month names the month once', () => {
  assert.equal(C.rangeLabel('2026-12-05', '2026-12-12'), '5 – 12 ديسمبر');
  assert.match(C.rangeLabel('2026-11-28', '2026-12-04'), /نوفمبر/);
});
