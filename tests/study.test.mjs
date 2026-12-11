// Study data: the subjects, their files, and the countdown wording.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

function mk(goals = {}) {
  return Y.STUDY2.study({ get goals() { return goals }, parse: Y.parse, todayKey: () => Y.key(new Date()) });
}

test('subjects and files are cleaned to a known shape', () => {
  const goals = { study: { subs: [{ id: 1, name: 'فيزياء', exam: 'bad' }], files: [{ id: 'f1', sub: '1', name: 'x.pdf', size: '10' }] } };
  const S = mk(goals);
  const d = S.studyData();
  assert.equal(d.subs[0].id, '1');
  assert.equal(d.subs[0].exam, '');
  assert.equal(d.files[0].size, 10);
});

test('a subject is found by id and its files by subject', () => {
  const goals = { study: { subs: [{ id: 's1', name: 'رياضة' }], files: [{ id: 'f1', sub: 's1', name: 'a.pdf', added: 1 }, { id: 'f2', sub: 's2', name: 'b.pdf', added: 2 }] } };
  const S = mk(goals);
  assert.equal(S.stSub('s1').name, 'رياضة');
  assert.deepEqual(S.stFilesOf('s1').map((f) => f.id), ['f1']);
});

test('the countdown words the days the way he says them', () => {
  const S = mk();
  assert.equal(S.stLeftTxt(0), 'النهارده');
  assert.equal(S.stLeftTxt(1), 'بكرة');
  assert.equal(S.stLeftTxt(2), 'بعد بكرة');
  assert.match(S.stLeftTxt(5), /باقي/);
  assert.equal(S.stLeftTxt(-1), 'كان امبارح');
  assert.equal(S.stLeftTxt(null), 'من غير يوم');
});

test('subjects sort with the nearest exam first and undated ones last', () => {
  const goals = { study: { subs: [
    { id: 'a', name: 'ب', exam: '2026-12-20' },
    { id: 'b', name: 'أ', exam: '' },
    { id: 'c', name: 'ج', exam: '2026-12-12' },
  ], files: [] } };
  const S = mk(goals);
  assert.deepEqual(S.stSorted().map((s) => s.id), ['c', 'a', 'b']);
});

test('the file size reads in kilo or mega', () => {
  const S = mk();
  assert.match(S.stSize(2048), /كيلو/);
  assert.match(S.stSize(3 * 1048576), /ميجا/);
  assert.equal(S.stSize(0), '');
});
