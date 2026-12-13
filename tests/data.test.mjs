// Step 2 of the migration: the store and the reminder builder are now modules, so they
// can be tested with a fake clock and fake storage instead of a phone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

const p2 = (n) => (n < 10 ? '0' + n : '' + n);
const key = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const parse = (k) => { const a = k.split('-'); return new Date(+a[0], +a[1] - 1, +a[2], 12); };
const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
const hhmm = (h) => { const H = Math.floor(h); return p2(H) + ':' + p2(Math.round((h - H) * 60)); };
const deps = (days, over = {}) => ({
  key, addDays, parse,
  getDay: (k) => days[k] || Y.storeNorm(),
  WRD: [['quran', 'ورد القرآن']],
  glowC: () => false,
  habEnd: () => null,
  remPad: (t) => { const a = String(t).split(':'); return p2(+a[0]) + ':' + p2(+a[1]); },
  remMins: (t) => { const a = String(t).split(':'); return +a[0] * 60 + +a[1]; },
  ...over,
});

const NOON = new Date(2026, 11, 10, 12, 0, 0);

test('a task reminder survives, a task with no time or already done does not', () => {
  const days = { '2026-12-10': Y.norm({ tasks: [
    { id: 'a', t: 'مراجعة', r: '23:30' },
    { id: 'b', t: 'من غير وقت' },
    { id: 'c', t: 'خلصت', r: '22:00', d: true },
  ] }) };
  const out = Y.buildReminders(days, { pray: 5, taskRate: 80 }, NOON, deps(days));
  const tasks = out.filter((x) => ['a', 'b', 'c'].includes(x.id));
  assert.deepEqual(tasks.map((x) => x.id), ['a']);
  assert.equal(tasks[0].title, '⏰ مراجعة');
  assert.equal(tasks[0].date, '2026-12-10');
});

test('yesterday is ignored, tomorrow is kept', () => {
  const days = {
    '2026-12-09': Y.norm({ tasks: [{ id: 'old', t: 'قديم', r: '23:00' }] }),
    '2026-12-11': Y.norm({ tasks: [{ id: 'new', t: 'جديد', r: '09:00' }] }),
  };
  const out = Y.buildReminders(days, { pray: 5, taskRate: 80 }, NOON, deps(days));
  assert.ok(!out.some((x) => x.id === 'old'));
  assert.ok(out.some((x) => x.id === 'new'));
});

test('no prayer reminder is ever scheduled, only the wird stays', () => {
  const days = {};
  const goals = { pray: 5, taskRate: 80, wr: { quran: '21:30' } };
  const out = Y.buildReminders(days, goals, NOON, deps(days));
  assert.ok(!out.some((x) => String(x.id).startsWith('p-')), 'مفيش تذكير صلاة');
  assert.ok(out.some((x) => x.id === 'w-quran-2026-12-10'), 'الورد لسه بيتجدول');
});

test('wird reminders cover three days at the time he set, and skip a day he marked', () => {
  const days = { '2026-12-11': Y.norm({ wd: { quran: true } }) };
  const goals = { pray: 5, taskRate: 80, wr: { quran: '21:30' } };
  const out = Y.buildReminders(days, goals, NOON, deps(days));
  const ids = out.filter((x) => x.id.startsWith('w-')).map((x) => x.id);
  assert.deepEqual(ids, ['w-quran-2026-12-10', 'w-quran-2026-12-12']);
});

test('a camp reminder lands once per day of the camp', () => {
  const days = {};
  const goals = { pray: 5, taskRate: 80, camp: { r: '08:00', s: '2026-12-10', d: 3, n: 'معسكر' } };
  const out = Y.buildReminders(days, goals, NOON, deps(days)).filter((x) => x.id.startsWith('c'));
  assert.deepEqual(out.map((x) => x.body), ['يوم 1 من 3', 'يوم 2 من 3', 'يوم 3 من 3']);
});

test('a habit with a time gets a reminder, an ended one does not', () => {
  const days = {};
  const goals = { pray: 5, taskRate: 80, habs: [
    { id: 'h1', t: 'قراية', r: '20:00' },
    { id: 'h2', t: 'امتناع', r: '20:00', q: true, s: '2026-12-01', n: 5 },
  ] };
  const out = Y.buildReminders(days, goals, NOON, deps(days, { habEnd: (x) => (x.n ? '2026-12-05' : null) }));
  assert.ok(out.some((x) => x.id === 'hh1'));
  assert.ok(!out.some((x) => x.id === 'hh2'), 'الامتناع خلص قبل النهاردة');
});

test('the store keeps one goals object when the device copy loads', () => {
  const before = Y.store.goals;
  globalThis.localStorage.getItem = (k) => (k === 'yawmi.v1'
    ? JSON.stringify({ days: { '2026-12-10': { tasks: [{ id: 'x', t: 'مهمة' }] } }, goals: { pray: 4 }, state: { u: 7 } })
    : null);
  Y.storeLoad((v) => v);
  assert.equal(Y.store.goals, before, 'same object, not a replacement');
  assert.equal(Y.store.goals.pray, 4);
  assert.equal(Y.store.st.u, 7);
  assert.equal(Y.store.days['2026-12-10'].tasks[0].t, 'مهمة');
  assert.deepEqual(Y.store.days['2026-12-10'].expenses, [], 'norm filled the rest');
});

test('saving writes days, goals and state back to the device', () => {
  let written = null;
  globalThis.localStorage.setItem = (k, v) => { if (k === 'yawmi.v1') written = JSON.parse(v); };
  Y.storeSave(() => {});
  assert.ok(written && written.days && written.goals && written.state);
});

test('the day strip on the wird page switches the day instead of throwing', () => {
  // openday used to call a page-level soft() that was never passed into the module
  const ui = { tab: 'day', dayKey: '2026-12-13', dsub: 'wr' };
  const A = Y.PERACT.periodActions({
    commit: () => {}, get goals() { return {} }, p2: (n) => String(n), render: () => {},
    setTab: () => {}, soft: () => 'soft', swap: () => {}, swapLite: () => 'lite',
    toast: () => {}, todayKey: () => '2026-12-13', get ui() { return ui },
  });
  assert.doesNotThrow(() => A.openday('2026-12-10'));
  assert.equal(ui.dayKey, '2026-12-10', 'the day moved');
  assert.doesNotThrow(() => A.dsub('pray'));
  assert.equal(ui.dsub, 'pray');
});
