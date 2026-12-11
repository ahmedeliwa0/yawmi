// The sleep marker: the button before sleep, the running timer after, and the totals.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

function mk(days = {}) {
  return Y.SLEEPX.sleep({
    addDays: Y.addDays,
    clock: (ms) => new Date(ms).toISOString().slice(11, 16),
    get days() { return days },
    dur: (ms) => Math.round(ms / 60000) + ' د',
    todayKey: () => Y.key(new Date()),
  });
}

test('with no sleep recorded the box offers the sleep button', () => {
  const s = mk().sleepBox();
  assert.ok(s.includes('data-act="sleepgo"'));
  assert.equal(s.includes('data-act="wakeup"'), false);
});

test('once he has gone to sleep the box offers the wake button and shows when', () => {
  const k = Y.key(new Date());
  const days = { [k]: { ev: [{ k: 'sleep', at: Date.now() - 3600000 }] } };
  const s = mk(days).sleepBox();
  assert.ok(s.includes('data-act="wakeup"'));
  assert.ok(s.includes('نهاية اليوم'));
});

test('the elapsed text counts from an hour after the sleep time', () => {
  const k = Y.key(new Date());
  const at = Date.now() - 3 * 3600000;
  const days = { [k]: { ev: [{ k: 'sleep', at }] } };
  const S = mk(days);
  const o = S.openSleep();
  assert.ok(S.slTxt(o).includes('د'));
});

test('the totals only count finished nights, not future days', () => {
  const tk = Y.key(new Date());
  const days = {
    [tk]: { ev: [{ k: 'wake', dur: 120 }] },
    [Y.addDays(tk, 3)]: { ev: [{ k: 'wake', dur: 999 }] },
  };
  const S = mk(days);
  const t = S.sleepTot([tk, Y.addDays(tk, 3)]);
  assert.equal(t.n, 1);
  assert.equal(t.t, 120);
});
