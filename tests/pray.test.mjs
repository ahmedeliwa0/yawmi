// The prayer page and the wird card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

const today = () => Y.key(new Date());
function mk(dayData = {}, goals = {}) {
  const days = { [today()]: Y.storeNorm(dayData) };
  const P = Y.PRAYX.pray({
    prayN: () => 2,
    ptimes: () => ({ fajr: 5, dhuhr: 12, asr: 15, maghrib: 17, isha: 19 }),
    nextP: () => '<div class="nextp">التالي</div>',
    PR: [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']],
    WDS: ['سبت','أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة'], WRD: [['w1', 'ورد'], ['w2', 'أذكار']],
    esc: (s) => String(s == null ? '' : s), todayKey: today,
    addDays: Y.addDays, weekStart: Y.weekStart,
    getDay: (k) => days[k] || Y.storeNorm({}),
    longDate: Y.longDate, elapsedN: (w) => w.length, pf: (h) => h + ':00',
    wdN: (d) => (d.wd ? Object.keys(d.wd).length : 0),
    get goals() { return goals }, sleepBox: () => '<div class="sleep"></div>',
  });
  return P;
}

test('the five prayers are listed with their times', () => {
  const s = mk({ pray: { fajr: true } }).prayPage(today(), Y.storeNorm({ pray: { fajr: true } }));
  assert.equal((s.match(/data-act="togglepray"/g) || []).length, 5);
  assert.ok(s.includes('الفجر') && s.includes('العشاء'));
});

test('the prayer page carries the wird card and the week strip', () => {
  const s = mk().prayPage(today(), Y.storeNorm({}));
  assert.ok(s.includes('الورد والأذكار'));
  assert.equal((s.match(/data-act="openday"/g) || []).length, 7);
});

test('the sleep box only shows on today', () => {
  const k = today();
  const todayHtml = mk().prayPage(k, Y.storeNorm({}));
  assert.ok(todayHtml.includes('class="sleep"'));
  const other = mk().prayPage(Y.addDays(k, -1), Y.storeNorm({}));
  assert.equal(other.includes('class="sleep"'), false);
});

test('a wird reminder time shows on its row, and the hint goes away once one is set', () => {
  const goals = { wr: { w1: '07:30' } };
  const s = mk({}, goals).wirdCard(today(), Y.storeNorm({}));
  assert.ok(s.includes('value="07:30"'));
  assert.equal(s.includes('حطّ وقت جنب أي ورد'), false);
  const plain = mk({}, {}).wirdCard(today(), Y.storeNorm({}));
  assert.ok(plain.includes('حطّ وقت جنب أي ورد'));
});
