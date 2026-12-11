// The camp he is in, and the tasks that piled up from earlier days.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi, CMP = Y.CMP;

const days = {
  '2026-12-08': Y.storeNorm({ tasks: [{ id: 'a', t: 'قديمة', d: false }, { id: 'b', t: 'خلصت', d: true }], cg: { g1: true } }),
  '2026-12-09': Y.storeNorm({ tasks: [{ id: 'c', t: 'اتحركت', d: false, mv: '2026-12-10' }] }),
  '2026-12-10': Y.storeNorm({ tasks: [{ id: 'd', t: 'النهاردة', d: false }], cg: { g1: true } }),
};
const goals = { camp: { s: '2026-12-08', d: 5, gs: [{ id: 'g1', s: '2026-12-08' }] } };
const deps = {
  todayKey: () => '2026-12-10',
  addDays: (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) },
  parse: (k) => new Date(k + 'T12:00:00'),
  get days() { return days; },
  get goals() { return goals; },
};

test('the camp knows which day it is on and how many are left', () => {
  const ci = CMP.campInfo(deps);
  assert.equal(ci.n, 3, 'third day');
  assert.equal(ci.left, 2, 'two days left');
  assert.equal(CMP.campEnd(deps, goals.camp), '2026-12-12');
});

test('a goal inside the camp counts the days it had', () => {
  const z = CMP.campGStat(deps, goals.camp, goals.camp.gs[0]);
  assert.equal(z.n, 3, 'three days so far');
  assert.equal(z.t, 2, 'two of them done');
  assert.equal(CMP.campProg(deps, goals.camp), 67);
});

test('no camp means no camp info', () => {
  const empty = { ...deps, get goals() { return {}; } };
  assert.equal(CMP.campInfo(empty), null);
});

test('carried tasks are the open ones from before today, not the moved or done ones', () => {
  const list = CMP.carryList(deps);
  assert.deepEqual(list.map((x) => x.t.t), ['قديمة']);
});
