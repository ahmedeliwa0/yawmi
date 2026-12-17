// The habits lock: the password is kept as a salted hash, the wrong one never opens the
// tab, and forgetting it gives the tab back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';

// a storage that actually remembers, for this file only
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)) },
  removeItem: (k) => { mem.delete(k) },
};

await import('../build/app.test.js');
const Y = globalThis.__yawmi;
const plain = (s) => String(s == null ? '' : s);

// the page's own events, kept so a test can fire them
const listeners = {};
globalThis.document.addEventListener = (t, fn) => { (listeners[t] = listeners[t] || []).push(fn) };
globalThis.addEventListener = () => {};
globalThis.document.hidden = false;

test('with no password the tab is open and nothing asks for one', () => {
  const L = Y.habitsLock();
  assert.equal(L.has(), false);
  assert.equal(L.locked(), false);
  assert.equal(L.gate(plain), '');
  assert.ok(L.strip(plain).includes('حط باسورد'), 'the page offers to set one');
});

test('a saved password closes the tab and only its hash is written', async () => {
  const L = Y.habitsLock();
  assert.equal(await L.set('1234'), true);
  const raw = mem.get('yawmi.hlock');
  assert.ok(raw, 'the record is written');
  assert.equal(raw.includes('1234'), false, 'the password itself is never written');
  assert.equal(L.locked(), false, 'he stays inside right after setting it');
  const next = Y.habitsLock();
  assert.equal(next.locked(), true, 'a fresh visit finds the tab closed');
  assert.ok(next.gate(plain).includes('hlPw'), 'and asks for the password');
});

test('the wrong password leaves it closed, the right one opens it', async () => {
  const L = Y.habitsLock();
  assert.equal(L.locked(), true);
  assert.equal(await L.check('0000'), false);
  assert.equal(L.locked(), true);
  assert.equal(await L.check('1234'), true);
  assert.equal(L.locked(), false);
  assert.equal(L.gate(plain), '');
});

test('too many wrong tries cool it down, and the right password waits with them', async () => {
  const L = Y.habitsLock();
  for (let i = 0; i < 5; i++) assert.equal(await L.check('000' + i), false);
  assert.ok(L.note().includes('استنى'), 'it says to wait');
  assert.equal(await L.check('1234'), false, 'even the right one is refused during the wait');
});

test('closing it on purpose closes it at once, without a password', async () => {
  const L = Y.habitsLock();
  assert.equal(await L.check('1234'), true);
  assert.equal(L.locked(), false);
  L.lockNow();
  assert.equal(L.locked(), true, 'leaving the tab closes it straight away');
  assert.ok(L.gate(plain).includes('hlPw'), 'and the next visit asks again');
});

test('going to the background closes it at once, and coming back asks for a redraw', async () => {
  const L = Y.habitsLock();
  let redraws = 0;
  L.onReturn(() => { redraws++ });
  assert.equal(await L.check('1234'), true);
  assert.equal(L.locked(), false);
  globalThis.document.hidden = true;
  (listeners.visibilitychange || []).forEach((f) => f());
  assert.equal(L.locked(), true, 'closed the moment the app leaves the screen');
  globalThis.document.hidden = false;
  (listeners.visibilitychange || []).forEach((f) => f());
  assert.equal(redraws, 1, 'and the page is asked to redraw on the way back');
});

test('forgetting it removes the record and gives the tab back', () => {
  const L = Y.habitsLock();
  assert.equal(L.locked(), true);
  L.forget();
  assert.equal(L.has(), false);
  assert.equal(L.locked(), false);
  assert.equal(mem.get('yawmi.hlock'), undefined);
});
