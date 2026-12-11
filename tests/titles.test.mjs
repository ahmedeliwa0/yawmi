// What the bar accepts as a title: a short name, not a sentence, not a command verb.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

const T = Y.TITLEX.titles({
  cmdNorm: (s) => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim(),
  cmdFind: () => [],
  cmdStripRaw: (s) => s,
  CMDSENT: '',
});

test('a short name is a title', () => {
  assert.equal(T.cmdTitleOk('دكتور أسنان', ''), true);
});

test('a long sentence is not a title', () => {
  assert.equal(T.cmdTitleOk('فكرني اني اروح للدكتور بكره الصبح بدري', ''), false);
});

test('a command verb is not a title', () => {
  assert.equal(T.cmdTitleOk('ضيف', ''), false);
  assert.equal(T.cmdTitleOk('والضيف', ''), false);
});

test('his own sentence is not a title, even when short', () => {
  assert.equal(T.cmdTitleOk('روح النادي', 'روح النادي'), false);
});

test('a piece that covers most of his sentence is not a title', () => {
  assert.equal(T.cmdTitleOk('دكتور أسنان بكره', 'دكتور أسنان بكره الصبح'), false);
});

test('a title that says something new survives', () => {
  assert.equal(T.cmdTitleOk('أسنان', 'فكرني بكره'), true);
});

test('the fixer strips a leading filler and refuses a sentence or his own words', () => {
  assert.equal(T.cmdTitleFix('في دكتور'), 'دكتور');
  assert.equal(T.cmdTitleFix('حاجة'), '');
  assert.equal(T.cmdTitleFix('كلمة واحدة طويلة جدا جدا جدا جدا جدا جدا'), '');
  const T2 = Y.TITLEX.titles({ cmdNorm: (s) => String(s || '').trim(), cmdFind: () => [], cmdStripRaw: (s) => s, CMDSENT: 'دكتور' });
  assert.equal(T2.cmdTitleFix('دكتور'), '');
});

test('a loose find tries the words one by one when the whole phrase finds nothing', () => {
  const calls = [];
  const T3 = Y.TITLEX.titles({
    cmdNorm: (s) => String(s || '').trim(),
    cmdFind: (kind, q) => { calls.push(q); return q === 'أسنان' ? [{ id: 'x' }] : [] },
    cmdStripRaw: (s) => s,
    CMDSENT: '',
  });
  assert.deepEqual(T3.cmdFindLoose('task', 'روح أسنان', '2026-12-10'), [{ id: 'x' }]);
  assert.ok(calls.includes('أسنان'));
});
