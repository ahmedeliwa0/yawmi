// The learned hour: which half of the day a bare hour means.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

function mk() {
  const log = [];
  const H = Y.HOURX.hours({ get CMDLOG() { return log }, cmdSaveLog: () => {}, addDays: Y.addDays });
  return { H, log };
}

test('an hour is named in Arabic digits, and midnight reads as twelve', () => {
  const { H } = mk();
  assert.equal(H.cmdHourName(8), '٨');
  assert.equal(H.cmdHourName(0), '١٢');
  assert.equal(H.cmdHourName(13), '١');
});

test('the period word is the one he uses', () => {
  const { H } = mk();
  assert.equal(H.cmdPerWord('am'), 'الصبح');
  assert.equal(H.cmdPerWord('pm'), 'بالليل');
});

test('learning an hour says new once, then changed, then nothing', () => {
  const { H } = mk();
  H.cmdHourClear();
  assert.equal(H.cmdHourLearn(8, 'pm'), 'new');
  assert.equal(H.cmdHourLearn(8, 'pm'), false);
  assert.equal(H.cmdHourLearn(8, 'am'), 'changed');
  assert.equal(H.cmdHourLearn(12, 'am'), false);   // noon and midnight are never learned
});

test('a learned hour turns a bare time into that half of the day', () => {
  const { H } = mk();
  H.cmdHourClear();
  H.cmdHourLearn(8, 'pm');
  const out = H.cmdHourFix({ h: 8, mi: 0, amb: true }, Y.key(new Date()), true);
  assert.equal(out.tm.h, 20);
});

test('a learned hour that has already passed rolls to tomorrow, and noRoll keeps the day', () => {
  const { H } = mk();
  H.cmdHourClear();
  H.cmdHourLearn(8, 'pm');                        // 20:00
  const today = Y.key(new Date());
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const passed = nowMin > 20 * 60 + 1;   // the same minute rule the code uses
  const rolled = H.cmdHourFix({ h: 8, mi: 0, amb: true }, today, false);
  assert.equal(rolled.tm.h, 20);
  assert.equal(rolled.k, passed ? Y.addDays(today, 1) : today);
  const pinned = H.cmdHourFix({ h: 8, mi: 0, amb: true }, today, true);
  assert.equal(pinned.k, today);
});
