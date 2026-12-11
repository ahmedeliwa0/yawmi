// What the bar learned from his corrections, and the normalising that makes two
// spellings of the same sentence match.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const LRN = globalThis.__yawmi.LRN;

test('normalising folds the spellings he actually types', () => {
  assert.equal(LRN.cmdNorm('  بكرة  ٥ العصر؟ '), 'بكره 5 العصر');
  assert.equal(LRN.cmdNorm('أحمد'), 'احمد');
  assert.equal(LRN.cmdNorm('على'), 'علي');
  assert.equal(LRN.cmdNorm('مهمة'), 'مهمه');
  assert.equal(LRN.cmdNorm('السلام'), 'السلام');
  assert.equal(LRN.cmdNorm(null), '');
});

test('a saved sentence is found by any spelling of it', () => {
  const store = { 'بكره 5 العصر دكتور': { raw: 'بكرة ٥ العصر دكتور', t: 10 } };
  const deps = { get learn() { return store; }, set learn(v) { Object.keys(store).forEach((k) => delete store[k]); Object.assign(store, v); }, get on() { return false; } };
  const hit = LRN.cmdLearnGet(deps, 'بكرة ٥ العصر دكتور');
  assert.ok(hit, 'found');
  assert.equal(hit.raw, 'بكرة ٥ العصر دكتور');
  assert.equal(LRN.cmdLearnGet(deps, 'حاجة تانية'), null);
});

test('the list is newest first and can be cleared', () => {
  const store = { a: { raw: 'أ', t: 1 }, b: { raw: 'ب', t: 5 } };
  const deps = { get learn() { return store; }, set learn(v) { Object.keys(store).forEach((k) => delete store[k]); Object.assign(store, v); }, get on() { return false; } };
  assert.deepEqual(LRN.cmdLearnList(deps).map((x) => x.k), ['b', 'a']);
  LRN.cmdForget(deps, 'b');
  assert.deepEqual(Object.keys(store), ['a']);
  LRN.cmdForgetAll(deps);
  assert.deepEqual(Object.keys(store), []);
});
