// Reading the phone's own calendar: which calendar to write to, and يومي's own times for a day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

function mk(over = {}) {
  const CAL = { pick: '', cals: [], granted: null, canWrite: false, busy: false, loadedFor: '', err: '', wState: '', wEv: null, wAt: 0, ...over.CAL };
  const ui = { tab: 'cal', cY: 2026, cM: 11 };
  const goals = { wr: over.wr || {} };
  const calls = [];
  const P = {
    get CAL() { return CAL },
    calNative: () => !!over.native,
    get ui() { return ui },
    calCells: () => ['2026-11-30', '2026-12-01'],
    calMs: (k) => new Date(k + 'T00:00:00').getTime(),
    evReconcile: () => calls.push('reconcile'),
    render: () => calls.push('render'),
    get goals() { return goals },
    ptimes: (k) => ({ fajr: 5.25, dhuhr: 12, asr: 15.5, maghrib: 17, isha: 18.5 }),
    PR: [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']],
    WRD: [['wake', 'الصحوة'], ['sleep', 'النوم']],
  };
  return { c: Y.PHONECALX.phoneCal(P), CAL, ui, goals, calls };
}

test('the chosen calendar wins when it can be written to', () => {
  const { c } = mk({ CAL: { pick: 'b', cals: [{ id: 'a', writable: true, primary: true }, { id: 'b', writable: true }] } });
  assert.equal(c.calTarget().id, 'b');
});

test('a chosen calendar that cannot be written to falls back to the primary one', () => {
  const { c } = mk({ CAL: { pick: 'b', cals: [{ id: 'a', writable: true, primary: true }, { id: 'b', writable: false }] } });
  assert.equal(c.calTarget().id, 'a');
});

test('with no primary, the first writable one is used, and none means nothing', () => {
  const one = mk({ CAL: { cals: [{ id: 'x', writable: false }, { id: 'y', writable: true }] } });
  assert.equal(one.c.calTarget().id, 'y');
  const none = mk({ CAL: { cals: [{ id: 'x', writable: false }] } });
  assert.equal(none.c.calTarget(), null);
});

test('on the web there is no phone calendar to grant anything', () => {
  const { c, CAL } = mk({ native: false });
  CAL.granted = true;
  c.calEnsure();
  assert.equal(CAL.granted, false);
});

test('his own times come out of the prayer times plus the hours he set, in order', () => {
  const { c } = mk({ wr: { wake: '06:30', sleep: '23:15' } });
  const out = c.calOwnTimes('2026-12-05');
  assert.deepEqual(out.map((x) => x.n), ['الفجر', 'الصحوة', 'الظهر', 'العصر', 'المغرب', 'العشاء', 'النوم']);
  assert.equal(out[1].t, 6.5);
  assert.equal(out[6].t, 23.25);
});

test('a malformed saved hour is skipped instead of breaking the list', () => {
  const { c } = mk({ wr: { wake: '99', sleep: '7:05' } });
  const out = c.calOwnTimes('2026-12-05');
  assert.equal(out.some((x) => x.n === 'الصحوة'), false);
  assert.equal(out.some((x) => x.n === 'النوم'), true);
});

test('the card is only pushed once there is an answer to push', () => {
  const { c, CAL } = mk();
  let pushed = 0;
  globalThis.window.yawmiWidgetPush = () => { pushed++ };
  CAL.wState = 'wait';
  c.calUpPush();
  assert.equal(pushed, 0);
  CAL.wState = 'ok';
  c.calUpPush();
  assert.equal(pushed, 1);
  delete globalThis.window.yawmiWidgetPush;
});
