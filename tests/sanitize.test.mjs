// The gate a model answer passes before it touches his data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const S = globalThis.__yawmi.S;

const today = '2026-12-10';
const deps = {
  CMD_SECNAME: { tasks: 'المهمات', spend: 'المصاريف' },
  cmdCat: () => 'other',
  cmdDayPhrase: (k) => k,
  cmdDigits: (x) => String(x),
  cmdFind: () => [],
  cmdHourHit: () => [],
  cmdItemWords: () => '',
  cmdPick: (l) => l[0] || null,
  getDay: () => ({ evs: [], tasks: [], expenses: [] }),
  todayKey: () => today,
};

test('a day is accepted only inside the window he actually means', () => {
  assert.equal(S.cmdSanDay(today, today), today);
  assert.equal(S.cmdSanDay('2026-12-11', today), '2026-12-11');
  assert.equal(S.cmdSanDay('2026-12-09', today), '2026-12-09', 'yesterday is allowed');
  assert.equal(S.cmdSanDay('2027-06-01', today), today, 'a year away falls back to today');
  assert.equal(S.cmdSanDay('غدا', today), today);
  assert.equal(S.cmdSanDay(null, today), today);
});

test('a time is a real clock time or nothing', () => {
  assert.deepEqual(S.cmdSanTime('17:05'), { h: 17, mi: 5 });
  assert.deepEqual(S.cmdSanTime('7:30'), { h: 7, mi: 30 });
  assert.equal(S.cmdSanTime('24:00'), null);
  assert.equal(S.cmdSanTime('12:70'), null);
  assert.equal(S.cmdSanTime('7'), null);
  assert.equal(S.cmdSanTime(undefined), null);
});

test('junk from the model is dropped', () => {
  assert.equal(S.cmdSanOld(null, deps), null);
  assert.equal(S.cmdSanOld('نص', deps), null);
  assert.equal(S.cmdSanOld({ intent: 'unknown' }, deps), null);
  assert.equal(S.cmdSanOld({ intent: 'task' }, deps), null, 'a task with no title');
  assert.equal(S.cmdSanOld({ intent: 'event', title: 'دكتور' }, deps), null, 'an appointment with no time');
  assert.equal(S.cmdSanOld({ intent: 'spend', amount: 0 }, deps), null);
  assert.equal(S.cmdSanOld({ intent: 'spend', amount: -5 }, deps), null);
  assert.equal(S.cmdSanOld({ intent: 'spend', amount: 2e6 }, deps), null, 'a million pounds is a typo');
});

test('a good answer comes through with the day and the title trimmed', () => {
  const t = S.cmdSanOld({ intent: 'task', title: '  مراجعة  ', day: today, time: '17:00' }, deps);
  assert.equal(t.intent, 'task');
  assert.equal(t.title, 'مراجعة');
  assert.equal(t.k, today);
  assert.deepEqual(t.time, { h: 17, mi: 0 });
  assert.equal(t.remind, true);

  const e = S.cmdSanOld({ intent: 'event', title: 'دكتور', day: '2026-12-12', time: '19:30' }, deps);
  assert.equal(e.intent, 'event');
  assert.deepEqual(e.time, { h: 19, mi: 30 });

  // spend never comes out of this sanitizer: it returns early for open/spend/gear and the
  // spending path goes through the other sanitizer (cmdSan). Pinned here so nobody
  // "fixes" one half without the other.
  assert.equal(S.cmdSanOld({ intent: 'spend', amount: 25, note: 'قهوة' }, deps), null);
});
