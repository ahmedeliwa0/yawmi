// The bar's text guards: digits, day words resolved against the calendar, and yes/no.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

const G = Y.GUARDX.guards({
  todayKey: () => '2026-12-10',
  addDays: Y.addDays,
  cmdNorm: (s) => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim(),
});

test('Arabic digits come out Latin', () => {
  assert.equal(G.cmdLatin('الساعة ٩:٣٠'), 'الساعة 9:30');
});

test('alef, ta marbuta and ya are levelled for matching', () => {
  assert.equal(G.cmdDayNorm('إن شاء الله'), 'ان شاء الله');
  assert.equal(G.cmdDayNorm('حاجة'), 'حاجه');
});

test('a short yes or no is read, a sentence is not', () => {
  assert.equal(G.cmdYesNo('تمام'), 'yes');
  assert.equal(G.cmdYesNo('لا'), 'no');
  assert.equal(G.cmdYesNo('تمام بس بعدين'), '');
  assert.equal(G.cmdYesNo(''), '');
});

test('بكره means tomorrow and بعد بكره means the day after', () => {
  const one = G.cmdDayGuard('ضيف مهمة بكره', { actions: [{ op: 'add', title: 'x' }] });
  assert.equal(one.actions[0].day, '2026-12-11');
  const two = G.cmdDayGuard('ضيف مهمة بعد بكره', { actions: [{ op: 'add', title: 'x' }] });
  assert.equal(two.actions[0].day, '2026-12-12');
});

test('a weekday name lands on its next occurrence, never today', () => {
  // the guard reads the weekday from the real clock, so the expectation is worked out the same way
  const today = Y.key(new Date());
  const sat = (6 - new Date().getDay() + 7) % 7 || 7;
  const G2 = Y.GUARDX.guards({ todayKey: () => today, addDays: Y.addDays, cmdNorm: (s) => s });
  const j = G2.cmdDayGuard('مهمة السبت', { actions: [{ op: 'add', title: 'x' }] });
  assert.equal(j.actions[0].day, Y.addDays(today, sat));
  assert.notEqual(j.actions[0].day, today);
});

test('two day words at once are left alone instead of guessing', () => {
  const j = G.cmdDayGuard('بكره السبت', { actions: [{ op: 'add', title: 'x' }] });
  assert.equal(j.actions[0].day, undefined);
});

test('a day word moves an edit that points somewhere else, and leaves the rest of the plan alone', () => {
  const j = G.cmdDayGuard('خلي مهمة بكره', { actions: [{ op: 'edit', title: 'x', day: '2026-12-20' }, { op: 'answer' }] });
  assert.equal(j.actions[0].newDay, '2026-12-11');
  assert.equal(j.actions[1].newDay, undefined);
});

test('something that is not a plan passes through untouched', () => {
  assert.equal(G.cmdPeriodGuard('x', null), null);
  const plain = { answer: 'hi' };
  assert.equal(G.cmdPeriodGuard('x', plain), plain);
});
