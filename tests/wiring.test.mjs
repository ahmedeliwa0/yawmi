// The page hands each screen module its dependencies once, when the page loads. A dependency
// that is a plain variable is frozen at that moment: a screen reading it later still sees the
// value from load time. That is how every button in the appointment sheet went dead - the sheet
// opened, and then save, the length chips and delete each returned early because the page had
// passed calEvUI while it was still null.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

const page = readFileSync(new URL('../src/parts/10-actions.ts', import.meta.url), 'utf8');
const partSrc = readdirSync(new URL('../src/parts/', import.meta.url))
  .filter((f) => f.endsWith('.ts'))
  .map((f) => readFileSync(new URL('../src/parts/' + f, import.meta.url), 'utf8'))
  .join('\n');

test('the page passes a live page variable to a screen module as a getter', () => {
  const stateVars = [...partSrc.matchAll(/\bvar\s+([A-Za-z_$][\w$]*)\s*=\s*null\s*;/g)].map((m) => m[1]);
  const byValue = [...page.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*):\s*\1\s*,/g)].map((m) => m[1]);
  const frozen = byValue.filter((n) => stateVars.includes(n));
  assert.deepEqual(frozen, [], 'pass these with a getter: ' + frozen.join(', '));
});

test('changing the length keeps the appointment and its record in the reopened sheet', () => {
  const calls = [];
  const A = Y.CALEVACT.calEvActions({
    calEvUI: { eventId: '', begin: 1000, recId: 'e1', day: '2026-12-17' },
    calEvOpen: (a, d) => calls.push([a, d]),
  });
  A.calevdur(60);
  assert.deepEqual(calls, [['|1000|e1|2026-12-17', 60]]);
});
