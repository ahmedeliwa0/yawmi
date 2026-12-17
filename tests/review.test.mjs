// The review charts: the commitment map and the three mood lines.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

function mk(days = {}, dsc = () => 0) {
  const R = Y.REVIEWX.review({
    todayKey: () => Y.key(new Date()),
    addDays: Y.addDays,
    weekStart: Y.weekStart,
    dsc,
    get days() { return days },
  });
  return R;
}

test('the commitment map covers eighteen whole weeks and marks today', () => {
  const s = mk().heatReview();
  assert.equal((s.match(/<i /g) || []).length, 126);
  assert.ok(s.includes('outline:1px solid'));
});

test('an active day is coloured and counted, an empty one is not', () => {
  const s = mk({}, (k) => (k === Y.key(new Date()) ? 1 : 0)).heatReview();
  assert.ok(s.includes('1 يوم نشط'));
});

test('with no reviews at all the mood chart says so instead of drawing an empty one', () => {
  const s = mk().moodReview();
  assert.ok(s.includes('سجّل مراجعة يومك'));
  assert.equal(s.includes('<svg'), false);
});

test('a review draws one point per recorded day and averages it', () => {
  const k = Y.key(new Date());
  const days = { [k]: { rv: { e: 4, m: 2, f: 5 } } };
  const s = mk(days).moodReview();
  assert.ok(s.includes('<svg'));
  assert.equal((s.match(/<path /g) || []).length, 3);
  assert.ok(s.includes('4.0') && s.includes('2.0') && s.includes('5.0'));
});

// Both scores must be different to exercise the weekday labels in this branch.
test('weekly review names the correct best and weakest scored days', () => {
  const today = '2026-12-10';
  const scores = { '2026-12-09': 83, [today]: 46 };
  const { weekPage } = Y.GOALSX2M.goalsViewFactory({
    todayKey: () => today, addDays: Y.addDays, parse: Y.parse,
    weekStart: Y.weekStart, wIdx: Y.wIdx, rangeLabel: Y.rangeLabel,
    agg: (days) => {
      const tracked = days.filter((day) => day in scores);
      return { tracked: tracked.length, scoreSum: tracked.reduce((sum, day) => sum + scores[day], 0), pray: 0, done: 0, total: 0 };
    },
    dayM: (day) => ({ tracked: day in scores, score: scores[day] }),
    elapsedN: (days) => days.length,
    goals: {}, ui: {}, carryList: () => [], lvl: String,
  });
  const result = weekPage(today);
  assert.match(result, /أحسن يوم<\/span><b>الأربعاء · <span class="num">83%/);
  assert.match(result, /أضعف يوم<\/span><b>الخميس · <span class="num">46%/);
});
