// Finding the item he means, and the day words the plan uses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

const day = (tasks) => Y.storeNorm({ tasks });
function mk(days) {
  const F = Y.FINDX.find({
    getDay: (k) => days[k] || Y.storeNorm({}),
    cmdNorm: (s) => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim(),
    cmdDays: () => Object.keys(days),
    get days() { return days },
    addDays: Y.addDays,
    todayKey: () => Y.key(new Date()),
    cmdDayWord: (k) => (k === Y.key(new Date()) ? 'النهارده' : ''),
    cmdDateTxt: (k) => k,
  });
  return F;
}

test('a task is found by its name, with or without the definite article', () => {
  const days = { [Y.key(new Date())]: day([{ id: 't1', t: 'أراجع الفاتورة', d: false }]) };
  const F = mk(days);
  /* the query arrives already normalized from the parser, the same way the app calls it */
  assert.equal(F.cmdFind('task', 'الفاتوره', '').length, 1);
  assert.equal(F.cmdFind('task', 'فاتوره', '').length, 1);
  assert.equal(F.cmdFind('task', 'مش موجود', '').length, 0);
});

test('a deleted appointment is never found', () => {
  const k = Y.key(new Date());
  const days = { [k]: Y.storeNorm({ evs: [{ id: 'e1', t: 'دكتور', s: Date.now(), del: true }] }) };
  const F = mk(days);
  assert.equal(F.cmdFind('event', 'دكتور', k).length, 0);
});

test('an expense is found by its note or its category', () => {
  const k = Y.key(new Date());
  const days = { [k]: Y.storeNorm({ expenses: [{ id: 'x1', n: 'قهوة', c: 'أكل', a: 30 }] }) };
  const F = mk(days);
  assert.equal(F.cmdFind('expense', 'قهوه', k).length, 1);
  assert.equal(F.cmdFind('expense', 'اكل', k).length, 1);
});

test('the days searched are the ones that have something in them, plus today', () => {
  const F = mk({});
  assert.deepEqual(F.cmdDays(), [Y.key(new Date())]);
});

test('the plural used in a confirmation is the one he says', () => {
  const F = mk({});
  assert.equal(F.cmdNoun('task'), 'مهام');
  assert.equal(F.cmdNoun('expense'), 'مصاريف');
  assert.equal(F.cmdNoun('event'), 'مواعيد');
});
