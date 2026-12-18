// The export he sends to his doctor/coach: what goes in the text file and the json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;
const SHX = Y.SHX;

const days = {
  '2026-12-09': Y.storeNorm({ tasks: [{ id: 't1', t: 'دفع الكهربا', d: true }], expenses: [{ id: 'x1', a: 120, n: 'عشاء' }] }),
  '2026-12-10': Y.storeNorm({ tasks: [{ id: 't2', t: 'مراجعة', r: '17:00' }], evs: [{ id: 'a1', t: 'دكتور', s: new Date('2026-12-10T11:00:00').getTime() }] }),
};
const deps = (chosen = { cal: true, spend: true }) => ({
  p2: (n) => (n < 10 ? '0' + n : '' + n),
  todayKey: () => '2026-12-10',
  cmdDigits: (x) => String(x),
  gid: () => null,
  toast: () => {},
  MONTHS: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  PR: [['fajr', 'الفجر']],
  WRD: [['quran', 'ورد القرآن']],
  get days() { return days; },
  get goals() { return {}; },
  get moms() { return {}; },
  get on() { return chosen; },
  set on(v) { Object.keys(chosen).forEach((k) => delete chosen[k]); Object.assign(chosen, v); },
  doc: () => ({}),
  nav: () => ({}),
});

test('empty values are recognised as empty', () => {
  assert.equal(SHX.shareEmpty(null), true);
  assert.equal(SHX.shareEmpty([]), true);
  assert.equal(SHX.shareEmpty({}), true);
  assert.equal(SHX.shareEmpty([1]), false);
  assert.equal(SHX.shareEmpty('x'), false);
});

test('the export covers the chosen sections up to today and nothing after', () => {
  const b = SHX.shareBuild(deps());
  assert.equal(b.days, 2);
  assert.ok(b.text.includes('بيانات الإدارة لحد 2026-12-10'));
  assert.ok(b.text.includes('== 2026-12-10 =='));
  assert.ok(b.text.includes('موعد 11:00 دكتور'));
  assert.ok(b.text.includes('مهمة مراجعة 17:00'));
  assert.ok(b.text.includes('مصروف 120 جنيه عشاء'));
  const j = JSON.parse(b.json);
  assert.equal(j.upTo, '2026-12-10');
  assert.deepEqual(j.sections, ['cal', 'spend']);
  assert.equal(Object.keys(j.days).length, 2);
});

test('a section he did not tick does not leak into the export', () => {
  const d = deps({ cal: true });
  const b = SHX.shareBuild(d);
  assert.ok(!b.text.includes('مصروف'), 'spend was not chosen');
  const j = JSON.parse(b.json);
  assert.deepEqual(j.sections, ['cal']);
  assert.ok(!('expenses' in (j.days['2026-12-09'] || {})));
});
