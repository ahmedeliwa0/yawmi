// The bar's wording: what he reads back after he says «بكرة ٥ العصر موعد دكتور».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const W = globalThis.__yawmi.W;

const TODAY = '2026-12-10'; // a Thursday

test('today, tomorrow and the day after have their own words', () => {
  assert.equal(W.cmdDayWord('2026-12-10', TODAY), 'النهارده');
  assert.equal(W.cmdDayWord('2026-12-11', TODAY), 'بكره');
  assert.equal(W.cmdDayWord('2026-12-12', TODAY), 'بعد بكره');
});

test('the rest of the week is the weekday name, and a week away has no word', () => {
  assert.equal(W.cmdDayWord('2026-12-13', TODAY), 'يوم الأحد');
  assert.equal(W.cmdDayWord('2026-12-15', TODAY), 'يوم التلات');
  assert.equal(W.cmdDayWord('2026-12-17', TODAY), '');
});

test('the date is the day and the month in Arabic digits', () => {
  assert.equal(W.cmdDateTxt('2026-12-10'), '١٠ ديسمبر');
  assert.equal(W.cmdDateTxt('2026-01-05'), '٥ يناير');
});

test('the clock is said the way he says it', () => {
  assert.equal(W.cmdClockWords({ h: 17, mi: 0 }), 'الساعة ٥ بالليل');
  assert.equal(W.cmdClockWords({ h: 9, mi: 30 }), 'الساعة ٩:٣٠ الصبح');
  assert.equal(W.cmdClockWords({ h: 0, mi: 0 }), 'الساعة نص الليل');
  assert.equal(W.cmdClockWords({ h: 12, mi: 0 }), 'الساعة ١٢ الضهر');
});

test('the whole when reads as one sentence', () => {
  assert.equal(W.cmdWhenTxt({ k: '2026-12-11', time: { h: 17, mi: 0 } }, TODAY), 'بكره ١١ ديسمبر الساعة ٥ بالليل');
  assert.equal(W.cmdWhenTxt({ k: '2026-12-10' }, TODAY), 'النهارده ١٠ ديسمبر');
});

test('a stored time string becomes a clock', () => {
  assert.deepEqual(W.cmdTimeFromR('17:05'), { h: 17, mi: 5 });
  assert.equal(W.cmdTimeFromR(''), null);
});
