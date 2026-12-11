// The numbers behind the screens, including the prayer times that drive the alarms.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi, K = Y.K;

const days = {
  '2026-12-10': Y.storeNorm({ expenses: [{ id: 'x1', c: 'tea', a: 35 }, { id: 'x2', c: 'tea', a: 15 }, { id: 'x3', c: 'other', n: 'عشاء', a: 120 }], pray: { fajr: true, dhuhr: true }, wd: { quran: true }, hb: {} }),
};
const deps = {
  esc: (s) => String(s), num: (x) => String(x), r2: (x) => Math.round(x * 100) / 100,
  habsActive: () => [], todayKey: () => '2026-12-10',
  addDays: (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) },
  get days() { return days; }, get goals() { return {}; },
};

test('spending adds up and groups by category and note', () => {
  const d = days['2026-12-10'];
  assert.equal(K.calcSpTotal(deps, d), 170);
  const html = K.calcSpGroups(deps, d.expenses);
  const cards = (html.match(/<div class="card ic">/g) || []).length;
  assert.equal(cards, 2, 'the two teas merge into one row, the named dinner stays apart');
  assert.ok(html.includes('50'), 'the merged teas add up to 50');
});

test('prayer and wird counting', () => {
  const d = days['2026-12-10'];
  assert.equal(K.calcPrayN(deps, d), 2);
  assert.equal(K.calcWdN(deps, d), 1);
});

test('the prayer times for a day are ordered and inside the day', () => {
  const t = K.calcPtimes(deps, '2026-12-10');
  const order = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  for (const k of order) assert.ok(t[k] > 0 && t[k] < 24, k + ' inside the day');
  for (let i = 1; i < order.length; i++) assert.ok(t[order[i]] > t[order[i - 1]], order[i] + ' after ' + order[i - 1]);
  // Minya in December: fajr around 5, isha around 18-19
  assert.ok(t.fajr > 4.5 && t.fajr < 6, 'fajr ' + t.fajr);
  assert.ok(t.isha > 17.5 && t.isha < 19.5, 'isha ' + t.isha);
});

test('a prayer hour reads as a clock time', () => {
  assert.equal(K.calcPf(deps, 5), '5:00 ص');
  assert.equal(K.calcPf(deps, 17.5), '5:30 م');
  assert.equal(K.calcPf(deps, 12), '12:00 م');
});

test('the day score counts prayer, wird and habits', () => {
  const s = K.calcDsc(deps, '2026-12-10');
  assert.ok(s > 0 && s < 1);
  assert.equal(K.calcDsc(deps, '2026-01-01'), 0, 'a day with no data scores zero');
});
