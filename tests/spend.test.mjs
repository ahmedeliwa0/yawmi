// The spend page: the day total, the cash left, and the list of what was spent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

function mk(day, ui = {}) {
  const d = Y.storeNorm(day);
  const S = Y.SPENDX.spend({
    SPC: [['transport', 'مواصلات'], ['tea', 'شاي']],
    bikeStats: () => ({ n: 0, km: 0, m: 0 }),
    dayM: () => ({ tracked: 0, score: 0 }),
    dayMeters: () => '',
    getDay: () => d,
    hrs: (m) => m + ' د',
    longDate: Y.longDate,
    lvl: () => '',
    num: (x) => String(x),
    prayN: () => 0,
    r2: (x) => Math.round(x * 100) / 100,
    spGroups: (ex) => [{ c: 'أخرى', a: ex.reduce((s, x) => s + (+x.a || 0), 0), n: ex.length }],
    spTotal: (dd) => (dd.expenses || []).reduce((s, x) => s + (+x.a || 0), 0),
    get ui() { return { ...ui } },
  });
  return { S, d };
}

test('the day total is the sum of what was spent', () => {
  const { S, d } = mk({ expenses: [{ id: 'x1', a: 35, c: 'other' }, { id: 'x2', a: 20, c: 'other' }] }); const s = S.spendPage('2026-12-10', d);
  assert.ok(s.includes('55'));
  assert.ok(s.includes('مصروفات اليوم'));
});

test('the cash left is what he has minus what he spent', () => {
  const { S, d } = mk({ cash: 400, expenses: [{ id: 'x1', a: 55, c: 'other' }] }); const s = S.spendPage('2026-12-10', d);
  assert.ok(s.includes('345'));
});

test('the category chips are drawn and the current one is pressed', () => {
  const { S, d } = mk({ expenses: [] }, { spCat: 'tea' }); const s = S.spendPage('2026-12-10', d);
  assert.equal((s.match(/data-act="spcat"/g) || []).length, 2);
  assert.ok(s.includes('data-arg="tea" aria-pressed="true"'));
});

test('an empty day still offers the form and says nothing is recorded', () => {
  const { S, d } = mk({ expenses: [] }); const s = S.spendPage('2026-12-10', d);
  assert.ok(s.includes('سجّل مصروف'));
  assert.ok(s.includes('المصروفات المسجلة'));
});
