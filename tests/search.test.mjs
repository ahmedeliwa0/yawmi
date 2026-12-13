// Search across everything: the normalizer and what a query finds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

const tk = '2026-12-10';
function mk(over = {}) {
  const days = over.days || { [tk]: Y.storeNorm({ tasks: [{ id: 't1', t: 'أراجع الفاتورة', d: false }] }) };
  return Y.SEARCHX.search({
    get days() { return days },
    esc: (s) => String(s == null ? '' : s),
    get goals() { return over.goals || { g: [], habs: [] } },
    longDate: (k) => k,
    get moms() { return over.moms || {} },
    get ui() { return { sq: '' } },
  });
}

test('the normalizer folds the letters he types differently', () => {
  const S = mk();
  assert.equal(S.sqNorm('أراجع  الفاتورة'), 'اراجع الفاتوره');
});

test('a query shorter than two letters finds nothing', () => {
  assert.deepEqual(mk().searchHits('ا'), []);
});

test('a task is found by a word in it', () => {
  const hits = mk().searchHits('فاتوره');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].kind, 'مهمة');
  assert.equal(hits[0].k, tk);
});

test('no match says so in words instead of an empty list', () => {
  const s = mk().searchBody('حاجة-مش-موجودة');
  assert.ok(s.includes('مفيش حاجة'));
});

test('the search page shows the box and the results under it', () => {
  const s = mk().searchView();
  assert.ok(s.includes('id="sq"'));
  assert.ok(s.includes('id="sres"'));
});
