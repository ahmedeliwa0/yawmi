// The chart furniture: the rounded bar top and the grid with its labels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const C = globalThis.__yawmi.CHART;

test('a bar top is a closed rounded path', () => {
  const d = C.topRound(10, 20, 30, 40, 4);
  assert.ok(d.startsWith('M10 60V24'));
  assert.ok(d.endsWith('Z'));
});

test('a bar with no height draws nothing', () => {
  assert.equal(C.topRound(0, 0, 10, 0, 3), '');
});

test('the corner radius never exceeds half the width or the height', () => {
  const d = C.topRound(0, 0, 10, 4, 99);
  assert.ok(d.includes('V4'));
  assert.ok(d.includes('Q0 0 4 0'));
});

test('a zero line is marked as the base and the rest as grid lines', () => {
  const s = C.frame(300, 200, 10, 20, 10, 30, 100, [0, 50, 100], (t) => t + '%');
  assert.equal((s.match(/class="base"/g) || []).length, 1);
  assert.equal((s.match(/class="gl"/g) || []).length, 2);
  assert.equal((s.match(/class="ax"/g) || []).length, 3);
});

test('the top tick sits at the top inset and zero at the bottom', () => {
  const s = C.frame(300, 200, 10, 20, 10, 30, 100, [0, 100], (t) => String(t));
  const ys = [...s.matchAll(/y1="([\d.]+)"/g)].map((m) => +m[1]);
  assert.deepEqual(ys, [180, 10]);
});
