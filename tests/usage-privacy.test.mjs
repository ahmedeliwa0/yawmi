// The app-usage numbers are his private history: they may be read and shown, never kept,
// logged or sent anywhere. This pins that down so a later change cannot quietly add a
// cache, a log line or a request.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const VIEW = readFileSync(new URL('../src/screens/usageview.ts', import.meta.url), 'utf8');
const PLUGIN = readFileSync(new URL('../android/app/src/main/java/com/ahmedeliwa/yawmi/YawmiUsagePlugin.java', import.meta.url), 'utf8');

const OFF_LIMITS = [
  'localStorage', 'sessionStorage', 'indexedDB', 'firestore', 'firebase',
  'fetch(', 'XMLHttpRequest', 'sendBeacon', 'Worker', 'YAWMI.worker', 'console.log',
];

test('the usage page never stores, sends or logs what it reads', () => {
  for (const bad of OFF_LIMITS) {
    assert.ok(!VIEW.includes(bad), 'usageview.ts must not mention ' + bad);
  }
});

test('the native plugin never logs the usage list', () => {
  for (const bad of ['Log.', 'System.out', 'println', 'Firebase', 'http']) {
    assert.ok(!PLUGIN.includes(bad), 'YawmiUsagePlugin must not mention ' + bad);
  }
});

test('the plugin reads only the range the page asks for', () => {
  assert.ok(PLUGIN.includes('queryAndAggregateUsageStats(begin, end)'), 'one range, the one asked for');
  assert.ok(PLUGIN.includes('days > 30'), 'and it is capped');
});
