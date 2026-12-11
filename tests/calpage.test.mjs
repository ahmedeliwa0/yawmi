// The appointment sheet finds the right thing from the argument the page passes it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

function mk(evs = []) {
  const CAL = { ev: evs, granted: false };
  const days = {};
  const P = {
    get CAL() { return CAL },
    MONTHS: Y.MONTHS, WDS: Y.WDS,
    calAll: () => [], calCells: () => ['2026-12-05'], calEnsure: () => {},
    calEvUI: null, calLabel: () => '', calMeta: () => '', calNative: () => false,
    calOwnTimes: () => [], calTarget: () => null, calTime: () => '',
    dayNum: Y.dayNum, daysIn: Y.daysIn, esc: Y.esc,
    evKey: (x) => Y.key(new Date(+x.s)),
    evRec: (k, id) => (((days[k] && days[k].evs) || []).filter((x) => x.id === id)[0]) || null,
    feedLabel: () => '', feeds: () => [], gid: () => null, key: Y.key,
    longDate: Y.longDate, monthOf: Y.monthOf, p2: Y.p2, pf: (t) => String(t),
    todayKey: () => '2026-12-10', get ui() { return { tab: 'cal', cY: 2026, cM: 11, cSel: '2026-12-05' } },
  };
  return { page: Y.CALPAGE_X.calendarPage(P), CAL, days };
}

test('an appointment from the phone calendar is found by its id and start', () => {
  const begin = new Date(2026, 11, 5, 9, 0, 0).getTime();
  const { page } = mk([{ eventId: 'p1', begin, end: begin + 3600000 }]);
  const f = page.calEvFind('p1|' + begin);
  assert.equal(f.inst.eventId, 'p1');
  assert.equal(f.rec, null);
  assert.equal(f.day, '2026-12-05');
});

test('an appointment kept in يومي is found by its day and record id', () => {
  const { page, days } = mk();
  days['2026-12-05'] = { evs: [{ id: 'e1', t: 'دكتور', s: new Date(2026, 11, 5, 9, 0, 0).getTime() }] };
  const f = page.calEvFind('||e1|2026-12-05');
  assert.equal(f.rec.id, 'e1');
  assert.equal(f.day, '2026-12-05');
});

test('nothing found means the sheet does not open', () => {
  const { page } = mk();
  assert.equal(page.calEvFind('||missing|2026-12-05'), null);
  assert.equal(page.calEvFind(''), null);
});
