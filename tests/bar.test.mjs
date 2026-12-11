// Step 3, first slice: the word tables and the matchers the command bar reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const P = globalThis.__yawmi.P;

test('number words become digits, including the hundreds and thousands', () => {
  assert.equal(P.cmdNumConvert('خمسه وعشرين'), '25');
  assert.equal(P.cmdNumConvert('خمسه وعشرين جنيه'), '25 جنيه');
  assert.equal(P.cmdNumConvert('ميه'), '100');
  assert.equal(P.cmdNumConvert('تلاته الاف'), '3000');
  assert.equal(P.cmdNumConvert('قهوه'), 'قهوه', 'words that are not numbers pass through');
  assert.equal(P.cmdNumConvert('25 جنيه'), '25 جنيه', 'digits are left alone');
});

test('the matcher treats ه and ة as the same letter', () => {
  const re = P.cmdRe('مهمه');
  assert.ok(re.test('مهمة'));
  re.lastIndex = 0;
  assert.ok(re.test('ضيف مهمه'));
});

test('the matcher accepts the ال and ل/ب/ك prefixes', () => {
  const re = P.cmdRe('بكره');
  assert.ok(re.test('لبكرة'));
  re.lastIndex = 0;
  assert.ok(re.test('بكره'));
});

test('an expense gets its category from its name', () => {
  assert.equal(P.cmdCat('قهوه'), 'tea');
  assert.equal(P.cmdCat('تاكسي'), 'transport');
  assert.equal(P.cmdCat('مياه'), 'water');
  assert.equal(P.cmdCat('حاجه غريبة'), 'other');
});

test('stripping a sentence leaves the bare title', () => {
  assert.equal(P.cmdStripRaw('ضيف مهمه مراجعه بكره 5'), 'مراجعه');
  assert.equal(P.cmdStripRaw('ضيف مهمه مراجعه بكره 5', true), 'مهمه مراجعه');
});

test('every section has a name to show, and the keys are unique', () => {
  const keys = P.CMD_SECS.map((x) => x[0]);
  assert.equal(new Set(keys).size, keys.length);
  for (const k of keys) assert.ok(P.CMD_SECNAME[k], 'missing name for ' + k);
});

test('the weekdays map to the numbers the app uses', () => {
  const wd = Object.fromEntries(P.CMD_WDS);
  assert.equal(wd['السبت'], 6);
  assert.equal(wd['الجمعه'], 5);
  assert.equal(wd['الخميس'], 4);
});
