// An appointment kept in يومي's own day record: save, drop, mark deleted, read back, open.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

function mk() {
  const days = {};
  const commits = [];
  const calls = [];
  const ui = { tab: 'day', cY: 0, cM: 0, cSel: '' };
  const CAL = { granted: false, loadedFor: 'x', add: true };
  const P = {
    get days() { return days },
    key: Y.key,
    commit: (k) => commits.push(k),
    editDay: (k) => (days[k] = days[k] || { evs: [] }),
    calNative: () => false,
    get CAL() { return CAL },
    get ui() { return ui },
    render: () => calls.push('render'),
    toast: (m) => calls.push('toast:' + m),
    setTab: (t) => calls.push('tab:' + t),
    calEvOpen: (a) => calls.push('open:' + a),
  };
  return { a: Y.APPT.appointments(P), days, commits, calls, ui, CAL };
}

/* a fresh record each time: saving keeps the object it is given, so a shared one would carry
   the deletion from one test into the next */
const ev = () => ({ id: 'e1', t: 'دكتور', s: new Date(2026, 11, 5, 9, 0, 0).getTime(), e: new Date(2026, 11, 5, 10, 0, 0).getTime() });

test('saving an appointment puts it on its day, and saving again replaces it', () => {
  const { a, days } = mk();
  a.evSave('2026-12-05', ev());
  assert.equal(days['2026-12-05'].evs.length, 1);
  a.evSave('2026-12-05', { ...ev(), t: 'دكتور أسنان' });
  assert.equal(days['2026-12-05'].evs.length, 1);
  assert.equal(days['2026-12-05'].evs[0].t, 'دكتور أسنان');
});

test('reading back a record and the day it belongs to', () => {
  const { a } = mk();
  a.evSave('2026-12-05', ev());
  assert.equal(a.evRec('2026-12-05', 'e1').t, 'دكتور');
  assert.equal(a.evRec('2026-12-05', 'nope'), null);
  assert.equal(a.evKey(ev()), '2026-12-05');
});

test('a deleted appointment is not among the day s live ones', () => {
  const { a, days, commits } = mk();
  a.evSave('2026-12-05', ev());
  a.evMarkDel('2026-12-05', 'e1');
  assert.equal(days['2026-12-05'].evs[0].del, true);
  assert.equal(days['2026-12-05'].evs[0].w, 'web');
  assert.deepEqual(commits, ['2026-12-05', '2026-12-05']);
  assert.deepEqual(a.ownEvs('2026-12-05'), []);
});

test('an appointment that is not on the named day is not live there', () => {
  const { a } = mk();
  a.evSave('2026-12-05', ev());
  assert.deepEqual(a.ownEvs('2026-12-06'), []);
  assert.equal(a.ownEvs('2026-12-05').length, 1);
});

test('dropping an appointment removes only it', () => {
  const { a, days } = mk();
  a.evSave('2026-12-05', ev());
  a.evSave('2026-12-05', { ...ev(), id: 'e2' });
  a.evDrop('2026-12-05', 'e1');
  assert.deepEqual(days['2026-12-05'].evs.map((x) => x.id), ['e2']);
});

test('opening an appointment from a notification lands on its day', () => {
  const { a, ui, calls, CAL } = mk();
  a.evSave('2026-12-05', ev());
  assert.equal(a.evOpenById('e1'), true);
  assert.equal(ui.cSel, '2026-12-05');
  assert.equal(ui.cY, 2026);
  assert.equal(ui.cM, 11);
  assert.equal(CAL.add, false);
  assert.ok(calls.includes('tab:cal'));
  assert.ok(calls.some((c) => c.startsWith('open:|')));
});

test('a deleted appointment cannot be opened, and an unknown id reports failure', () => {
  const { a } = mk();
  a.evSave('2026-12-05', ev());
  a.evMarkDel('2026-12-05', 'e1');
  assert.equal(a.evOpenById('e1'), false);
  assert.equal(a.evOpenById('ghost'), false);
  assert.equal(a.evOpenById(''), false);
});

test('with no phone calendar there is nothing to reconcile', () => {
  const { a } = mk();
  a.evSave('2026-12-05', { ...ev(), pid: 'p1', w: 'web' });
  assert.equal(a.evReconcile(), undefined);
});
