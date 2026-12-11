// The calendar grid maths: month cells, the days an event covers, labels, and what sits under a title.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

function grid(over = {}) {
  const CAL = { ev: [], pick: '', ...over.CAL };
  const ui = { cY: 2026, cM: 11, ...over.ui };
  return {
    CAL,
    g: Y.CALG.calGrid({
      parse: Y.parse, key: Y.key, addDays: Y.addDays, monthWeeks: Y.monthWeeks,
      get ui() { return ui }, hm: (s) => s, p2: Y.p2, esc: Y.esc,
      feedLabel: (id) => (id === 'f1' ? 'Moodle' : ''),
      get CAL() { return CAL },
    }),
  };
}

test('a month grid is whole weeks of date keys', () => {
  const { g } = grid();
  const cells = g.calCells();
  assert.equal(cells.length % 7, 0);
  assert.ok(cells.length >= 28 && cells.length <= 42);
  cells.forEach((k) => assert.match(k, /^\d{4}-\d{2}-\d{2}$/));
  assert.ok(cells.includes('2026-12-05'));
});

test('a whole-day event covers the days the phone reports', () => {
  const { g } = grid();
  assert.deepEqual(g.calSpan({ allDay: true, d0: '2026-12-05', d1: '2026-12-07' }),
    ['2026-12-05', '2026-12-06', '2026-12-07']);
});

test('an event over midnight covers both days, and the end minute belongs to the first', () => {
  const { g } = grid();
  const s = new Date(2026, 11, 5, 23, 30, 0).getTime();
  assert.deepEqual(g.calSpan({ begin: s, end: s + 3600000 }), ['2026-12-05', '2026-12-06']);
  assert.deepEqual(g.calSpan({ begin: s, end: s + 1800000 }), ['2026-12-05']);
});

test('a runaway event stops at forty days', () => {
  const { g } = grid();
  const s = new Date(2026, 11, 1, 9, 0, 0).getTime();
  assert.equal(g.calSpan({ begin: s, end: s + 400 * 86400000 }).length, 40);
});

test('a day only gets the events that cover it', () => {
  const s = new Date(2026, 11, 5, 9, 0, 0).getTime();
  const t = new Date(2026, 11, 6, 9, 0, 0).getTime();
  const { g, CAL } = grid();
  CAL.ev = [{ id: 'a', begin: s, end: s + 3600000 }, { id: 'b', begin: t, end: t + 3600000 }];
  assert.deepEqual(g.calFor('2026-12-05').map((e) => e.id), ['a']);
});

test('a shared calendar, an account address, a Google holiday list and a read-only one each read right', () => {
  const { g } = grid();
  assert.match(g.calLabel({ name: 'عيلة', owner: 'a@x.com', account: 'b@x.com' }), /^مشترك/);
  assert.match(g.calLabel({ name: 'me@x.com' }), /^حسابك/);
  assert.match(g.calLabel({ name: 'Holidays in Egypt' }), /^جاهز من جوجل/);
  assert.match(g.calLabel({ name: 'شغل', writable: false }), /للقراءة بس$/);
});

test('an address-shaped calendar name never shows under a title', () => {
  const s = new Date(2026, 11, 5, 9, 0, 0).getTime();
  const { g } = grid();
  const sub = g.calSub({ begin: s, end: s + 3600000, calName: 'me@x.com', loc: 'قاعة 3' });
  assert.equal(sub.includes('@'), false);
  assert.ok(sub.includes('قاعة 3'));
});

test('a whole-day event says so instead of a time', () => {
  const { g } = grid();
  assert.equal(g.calTime({ allDay: true }), 'طوال اليوم');
});

test('a feed event says which imported calendar it came from', () => {
  const s = new Date(2026, 11, 5, 9, 0, 0).getTime();
  const { g } = grid();
  assert.match(g.calMeta({ begin: s, end: s + 3600000, feed: 'f1' }), /Moodle/);
});
