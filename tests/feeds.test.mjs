// The feed layer's small helpers: link host, the Moodle export fix, readable errors, fetch refusal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const FEED = globalThis.__yawmi.FEED;

test('the host is taken out of the link', () => {
  assert.equal(FEED.feedHost('https://learn.example.edu/calendar/export.php?x=1'), 'learn.example.edu');
  assert.equal(FEED.feedHost('not a link'), 'تقويم مستورد');
});

test('a Moodle month-now export is rewritten to the whole calendar', () => {
  const u = 'https://lms.example/mod/calendar/export_execute.php?preset_what=user&preset_time=monthnow&x=1';
  const fixed = FEED.feedMoodleFix(u);
  assert.match(fixed, /preset_what=all/);
  assert.match(fixed, /preset_time=recentupcoming/);
  assert.equal(FEED.feedMoodleFix('https://x/plain.ics'), 'https://x/plain.ics');
});

test('a browser refusal becomes a sentence he can act on', () => {
  assert.match(FEED.feedErr(new TypeError('Failed to fetch')), /المتصفح/);
  assert.equal(FEED.feedErr(new Error('السيرفر رد 404')), 'السيرفر رد 404');
});

test('the same event in the same feed always gets the same id', () => {
  const a = FEED.feedEvId('f1', 'uid-9', 1796000000000);
  assert.equal(a, FEED.feedEvId('f1', 'uid-9', 1796000000000));
  assert.notEqual(a, FEED.feedEvId('f2', 'uid-9', 1796000000000));
});

test('a link that is not http is refused before any fetch', async () => {
  await assert.rejects(() => FEED.feedFetch('ftp://x/y'), /http/);
});
