// Habit maths: levels, the stage reached, the streak, and whether a habit is active on a day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

function mk(goals = { habs: [] }, days = {}) {
  return Y.HABITSX.habits({
    get goals() { return goals },
    get days() { return days },
    addDays: Y.addDays,
    todayKey: () => Y.key(new Date()),
  });
}

test('levels written as plain strings get a default length of fourteen days', () => {
  const H = mk();
  assert.deepEqual(H.habLv({ lv: ['أول', { n: 'تاني', d: 3 }] }), [{ n: 'أول', d: 14 }, { n: 'تاني', d: 3 }]);
});

test('a habit with a fixed run ends after its days', () => {
  const H = mk();
  const x = { id: 'h1', s: '2026-12-01', n: 5, perm: false };
  assert.equal(H.habEnd(x), '2026-12-05');
  assert.equal(H.habActive(x, '2026-12-05'), true);
  assert.equal(H.habActive(x, '2026-12-06'), false);
  assert.equal(H.habActive(x, '2026-11-30'), false);
});

test('a forever habit never ends', () => {
  const H = mk();
  const x = { id: 'h2', perm: true };
  assert.equal(H.habEnd(x), null);
  assert.equal(H.habActive(x, '2099-01-01'), true);
});

test('a day only counts when the habit is ticked and the habit is running', () => {
  const H = mk({ habs: [] }, { '2026-12-02': { hb: { h1: 1 } } });
  assert.equal(H.habDone({ id: 'h1', s: '2026-12-01', n: 2, perm: false }, '2026-12-02'), true);
  assert.equal(H.habDone({ id: 'h1', s: '2026-12-01', n: 2, perm: false }, '2026-12-05'), false);
});

test('the streak counts every ticked day, and the best streak counts consecutive ones', () => {
  const days = { '2026-12-01': { hb: { h1: 1 } }, '2026-12-02': { hb: { h1: 1 } }, '2026-12-04': { hb: { h1: 1 } } };
  const H = mk({ habs: [{ id: 'h1', perm: true }] }, days);
  assert.equal(H.habStreak('h1'), 3);
  assert.equal(H.habBest({ id: 'h1', perm: true }), 2);
});

test('the last thirty days count only what is in them', () => {
  const tk = Y.key(new Date());
  const days = { [tk]: { hb: { h1: 1 } }, [Y.addDays(tk, -40)]: { hb: { h1: 1 } } };
  const H = mk({ habs: [{ id: 'h1', perm: true }] }, days);
  assert.equal(H.hab30({ id: 'h1', perm: true }), 1);
});

// The habits page used to reach for a bare parse() that was never handed to it, so a
// habit with a start date and a day count crashed the whole page. This drives the real
// view and asserts it renders that habit instead of throwing.
function hv(goals, days, today) {
  const H = mk(goals, days);
  return Y.HABVIEWX.habitsView({
    addDays: Y.addDays,
    cgIn: () => false,
    cgPage: () => '',
    esc: (s) => String(s == null ? '' : s),
    get goals() { return goals },
    hab30: H.hab30,
    habActive: H.habActive,
    habBest: H.habBest,
    habCur: H.habCur,
    habDone: H.habDone,
    habEnd: H.habEnd,
    habStage: H.habStage,
    habStreak: H.habStreak,
    lock: { gate: () => '', strip: () => '' },
    parse: Y.parse,
    shortD: (k) => k,
    todayKey: () => today,
    ui: { hf: { perm: true, n: 30, lv: false, t: '', lvs: [], q: false } },
  });
}

test('the habits page renders a habit that has a start date and a day count', () => {
  const goals = { habs: [{ id: 'h9', t: 'قراية', s: '2026-12-10', n: 10, perm: false, q: false }] };
  const V = hv(goals, {}, '2026-12-13');
  let html = '';
  assert.doesNotThrow(() => { html = V.habsxView() });
  assert.ok(html.includes('قراية'), 'the habit is on the page');
  assert.ok(html.includes('من 10 يوم'), 'the run it is on is written out');
  assert.ok(html.includes('باقي'), 'and what is left of it');
});

test('the day list renders the same habit as day four of ten', () => {
  const goals = { habs: [{ id: 'h9', t: 'قراية', s: '2026-12-10', n: 10, perm: false, q: false }] };
  const V = hv(goals, {}, '2026-12-13');
  let html = '';
  assert.doesNotThrow(() => { html = V.habsPage('2026-12-13', { hb: {} }) });
  assert.ok(html.includes('يوم 4 من 10'), 'day four of the run, counted from its start date');
});
