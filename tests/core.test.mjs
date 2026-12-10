// Step 1 of the TypeScript migration must not change behaviour, so the first tests pin
// the helpers everything else is built on: dates, the Arabic week, number cleaning and
// the shape of a day. They run against the built bundle, not the sources, so a build
// that drops or reorders a part fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

test('a date key and a parsed date are the same day', () => {
  const d = new Date(2026, 11, 10, 12);
  assert.equal(Y.key(d), '2026-12-10');
  assert.equal(Y.key(Y.parse('2026-12-10')), '2026-12-10');
});

test('addDays walks across a month boundary', () => {
  assert.equal(Y.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(Y.addDays('2026-03-01', -1), '2026-02-28');
});

test('the week starts on Saturday', () => {
  assert.equal(Y.wIdx('2026-12-12'), 0); // Saturday
  assert.equal(Y.wIdx('2026-12-10'), 5); // Thursday
  assert.equal(Y.weekStart('2026-12-10'), '2026-12-05');
});

test('daysIn knows leap years', () => {
  assert.equal(Y.daysIn(2026, 1), 28);
  assert.equal(Y.daysIn(2024, 1), 29);
  assert.equal(Y.daysIn(2026, 11), 31);
});

test('longDate is the Arabic weekday plus day plus month', () => {
  assert.equal(Y.longDate('2026-12-10'), 'الخميس 10 ديسمبر');
});

test('rangeLabel drops the repeated month', () => {
  assert.equal(Y.rangeLabel('2026-12-01', '2026-12-07'), '1 – 7 ديسمبر');
  assert.equal(Y.rangeLabel('2026-11-28', '2026-12-04'), '28 نوفمبر – 4 ديسمبر');
});

test('every week in a month starts on a Saturday and covers it', () => {
  const weeks = Y.monthWeeks(2026, 11);
  for (const w of weeks) assert.equal(Y.wIdx(w), 0);
  assert.ok(weeks[0] <= '2026-12-01');
  assert.ok(Y.addDays(weeks[weeks.length - 1], 6) >= '2026-12-31');
});

test('Arabic-Indic and Persian digits both clean to plain digits', () => {
  assert.equal(Y.digits('٥٢'), '52');
  assert.equal(Y.digits('۱۲۳'), '123');
  assert.equal(Y.digits('٣٥٫٥'), '35.5');
});

test('esc keeps the page safe from his own text', () => {
  assert.equal(Y.esc('<b>&"'), '&lt;b&gt;&amp;&quot;');
});

test('r2 rounds to two places', () => {
  assert.equal(Y.r2(1.005), 1);
  assert.equal(Y.r2(2.345), 2.35);
});

test('a day always comes back with every field it should have', () => {
  const d = Y.norm({ tasks: 5, cash: -1, pray: [1, 2], evs: [{ id: 'a', t: 'x' }] });
  assert.deepEqual(d.tasks, []);
  assert.equal(d.cash, null);
  assert.deepEqual(d.pray, {});
  assert.equal(d.evs.length, 1);
  for (const k of ['study', 'notes', 'bike', 'expenses', 'ev', 'evs']) assert.ok(Array.isArray(d[k]), k);
  for (const k of ['pray', 'glow', 'hb', 'cg', 'wd', 'rv']) assert.equal(typeof d[k], 'object', k);
});

test('the hour name is the 12-hour Arabic-Indic form', () => {
  assert.equal(Y.cmdHourName(13), '١');
  assert.equal(Y.cmdHourName(0), '١٢');
  assert.equal(Y.cmdHourName(12), '١٢');
  assert.equal(Y.cmdHourName(9), '٩');
});
