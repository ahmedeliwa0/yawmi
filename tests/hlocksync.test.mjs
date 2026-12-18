// The habits lock kept in the account: which copy counts, a device with no lock taking
// the account's, a device with the newer one pushing it up, and an offline change
// waiting for the connection instead of being lost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';

await import('../build/app.test.js');
const Y = globalThis.__yawmi;

/* a device's own storage, so two "phones" can be told apart in one test */
function device() {
  const mem = new Map();
  const ls = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)) },
    removeItem: (k) => { mem.delete(k) },
  };
  return { ls, mem };
}

/* a stand-in for data/users/{uid}/hlock: remembers what was written, and can be offline */
function cloud(initial) {
  const c = { data: initial === undefined ? null : initial, sets: [], dels: 0, listeners: [], offline: false };
  const fire = () => c.listeners.forEach((f) => f({ exists: !!c.data, data: () => c.data }));
  c.doc = {
    onSnapshot(ok) { c.listeners.push(ok); if (c.data !== null) ok({ exists: true, data: () => c.data }); return () => {} },
    set(v) {
      if (c.offline) return Promise.reject(new Error('offline'));
      c.sets.push(v); c.data = v; fire(); return Promise.resolve();
    },
    delete() {
      if (c.offline) return Promise.reject(new Error('offline'));
      c.dels++; c.data = null; fire(); return Promise.resolve();
    },
  };
  return c;
}
const rec = (h, u, it = 200000) => ({ v: 1, s: 'c2FsdA==', h: h, it: it, u: u });

test('the newer copy wins, and the account copy wins a tie', () => {
  assert.equal(Y.hlWinner(null, null), 'none');
  assert.equal(Y.hlWinner(rec('a', 10), null), 'local');
  assert.equal(Y.hlWinner(null, rec('a', 10)), 'remote');
  assert.equal(Y.hlWinner(rec('a', 10), rec('b', 20)), 'remote');
  assert.equal(Y.hlWinner(rec('b', 20), rec('a', 10)), 'local');
  assert.equal(Y.hlWinner(rec('a', 10), rec('a', 10)), 'none');
  assert.equal(Y.hlWinner(rec('a', 10), rec('b', 10)), 'remote', 'same stamp, different password: both devices end on the account copy');
  assert.equal(Y.hlWinner({ v: 2, s: 'x', h: 'y', it: 1 }, rec('a', 5)), 'remote', 'a record of another shape is ignored');
});

test('a record written before the account copy existed counts as the oldest', () => {
  const legacy = { v: 1, s: 'c2FsdA==', h: 'old', it: 200000 };
  assert.equal(Y.hlWinner(legacy, null), 'local', 'and it is uploaded, not dropped');
  assert.equal(Y.hlWinner(legacy, rec('new', 5)), 'remote');
});

test('a device with no lock takes the account one and asks for the password', () => {
  const a = device();
  globalThis.localStorage = a.ls;
  const L = Y.habitsLock();
  let redraws = 0;
  const sync = Y.hlockSync({ localStorage: a.ls, rec: () => L.rec(), adopt: (r) => L.adopt(r), render: () => { redraws++ } });
  const c = cloud(rec('remote-hash', 1000));
  sync.init({ doc: () => c.doc });
  assert.equal(L.has(), true, 'the lock came from the account');
  assert.equal(L.locked(), true, 'and the tab is closed');
  assert.ok(redraws > 0, 'the page redrew');
  assert.equal(c.sets.length, 0, 'nothing was written back over it');
  assert.equal(JSON.parse(a.mem.get('yawmi.hlock')).h, 'remote-hash');
});

test('a device holding the newer password sends it up, and the other devices take it', async () => {
  const a = device();
  globalThis.localStorage = a.ls;
  const A = Y.habitsLock();
  assert.equal(await A.set('1234'), true);
  const mine = A.rec();
  assert.ok(mine.u > 0, 'setting a password stamps the record');
  const c = cloud(rec('older-hash', mine.u - 5000));
  const sa = Y.hlockSync({ localStorage: a.ls, rec: () => A.rec(), adopt: (r) => A.adopt(r), render: () => {} });
  sa.init({ doc: () => c.doc });
  assert.equal(c.sets.length, 1, 'the newer device pushed its record');
  assert.equal(c.sets[0].h, mine.h);
  assert.equal(c.sets[0].s, mine.s);
  assert.equal(c.sets[0].it, mine.it);
  assert.equal(c.sets[0].u, mine.u);

  /* the second phone signs in: no lock of its own, and the same password opens it */
  const b = device();
  globalThis.localStorage = b.ls;
  const B = Y.habitsLock();
  const sb = Y.hlockSync({ localStorage: b.ls, rec: () => B.rec(), adopt: (r) => B.adopt(r), render: () => {} });
  sb.init({ doc: () => c.doc });
  assert.equal(B.has(), true);
  assert.equal(await B.check('1234'), true, 'the password set on the other phone opens this one');
  assert.equal(await B.check('9999'), false);
});

test('a change made with no connection is kept and goes out when it is back', async () => {
  const a = device();
  globalThis.localStorage = a.ls;
  const A = Y.habitsLock();
  await A.set('1234');
  const c = cloud(rec('older-hash', 1));
  c.offline = true;
  const sync = Y.hlockSync({ localStorage: a.ls, rec: () => A.rec(), adopt: (r) => A.adopt(r), render: () => {} });
  sync.init({ doc: () => c.doc });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(c.sets.length, 0, 'nothing reached the account while offline');
  assert.equal(a.mem.get('yawmi.hlock.push'), 'set', 'the push is remembered');
  assert.equal(A.has(), true, 'and the lock itself still works from the device copy');

  c.offline = false;
  const sent = await sync.push();
  assert.equal(sent, true);
  assert.equal(c.sets.length, 1);
  assert.equal(a.mem.get('yawmi.hlock.push'), undefined, 'the remembered push is cleared');
});

test('clearing the device clears the account copy too, so forgetting still has a way out', async () => {
  const a = device();
  globalThis.localStorage = a.ls;
  const A = Y.habitsLock();
  await A.set('1234');
  const c = cloud(rec('some-hash', 1));
  const sync = Y.hlockSync({ localStorage: a.ls, rec: () => A.rec(), adopt: (r) => A.adopt(r), render: () => {} });
  A.onChange(() => { sync.push() });
  sync.init({ doc: () => c.doc });
  A.forget();
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(A.has(), false);
  assert.equal(c.dels, 1, 'the account copy is deleted with it');
  assert.equal(c.data, null);
});
