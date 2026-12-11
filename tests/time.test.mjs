// Reminder times: a fractional prayer hour to HH:MM, and whether a time has passed today.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const T = globalThis.__yawmi.TIME;
const fxm = (a, b) => ((a % b) + b) % b;

test('a fractional prayer hour becomes a padded time, rounded to the minute', () => {
  assert.equal(T.hhmm(5.25, fxm), '05:15');
  assert.equal(T.hhmm(13.5, fxm), '13:30');
});

test('an hour past midnight wraps instead of showing 25', () => {
  assert.equal(T.hhmm(23.995, fxm), '00:00');
});

test('a time is padded and read back as minutes', () => {
  assert.equal(T.remPad('7:5'), '07:05');
  assert.equal(T.remMins('07:05'), 425);
});

test('a time earlier today counts as passed, a later one does not', () => {
  const now = new Date();
  const past = new Date(now.getTime() - 60 * 60000);
  const future = new Date(now.getTime() + 60 * 60000);
  const hhmm = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  assert.equal(T.remPassed(hhmm(past)), true);
  assert.equal(T.remPassed(hhmm(future)), false);
});
