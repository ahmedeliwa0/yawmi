// جدول الامتحانات: اسم المادة وكودها، تحويل الرابط لقايمة، الدمج مع اللي اتكتب بإيد،
// والقادم والأيام الباقية.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const ICS = globalThis.__yawmi.ICS;
const X = globalThis.__yawmi.EXAMS;

const feed = [
  'BEGIN:VCALENDAR', 'VERSION:2.0',
  'BEGIN:VEVENT', 'UID:mth-1@yawmi', 'SUMMARY:امتحان الرياضيات (0) - MTH 100',
  'DTSTART;TZID=Africa/Cairo:20261223T090000', 'DTEND;TZID=Africa/Cairo:20261223T110000',
  'LOCATION:جامعة اللوتس بالمنيا', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:csc-1@yawmi', 'SUMMARY:امتحان CSC 111',
  'DTSTART;TZID=Africa/Cairo:20261226T143000', 'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

test('the name is what he calls the subject and the code rides along', () => {
  assert.deepEqual(X.xSplit('امتحان الرياضيات (0) - MTH 100'), { n: 'الرياضيات (0)', c: 'MTH 100' });
  assert.deepEqual(X.xSplit('امتحان CSC 111'), { n: 'CSC 111', c: '' });
  assert.deepEqual(X.xSplit('Physics - PHY 111'), { n: 'Physics', c: 'PHY 111' });
  assert.deepEqual(X.xSplit(''), { n: '', c: '' });
});

test('every event of the link becomes one exam, with the source uid kept', () => {
  const list = X.xFromIcs(ICS.icsParse(feed), 'https://x/feed.ics');
  assert.equal(list.length, 2);
  assert.equal(list[0].n, 'الرياضيات (0)');
  assert.equal(list[0].c, 'MTH 100');
  assert.equal(list[0].loc, 'جامعة اللوتس بالمنيا');
  assert.equal(list[0].url, 'https://x/feed.ics');
  assert.equal(list[0].uid, 'mth-1@yawmi');
  // an event without DTEND gets two hours, not a zero-length exam
  assert.equal(list[1].e - list[1].s, 2 * 3600000);
});

test('the same uid twice is one exam, not two', () => {
  const items = ICS.icsParse(feed).concat(ICS.icsParse(feed));
  assert.equal(X.xFromIcs(items, 'u').length, 2);
});

test('a refresh replaces the link exams and keeps the ones he typed', () => {
  const cur = [
    { id: 'a', n: 'من الرابط', s: 1000, e: 2000, url: 'https://x/feed.ics' },
    { id: 'b', n: 'بإيدي', s: 3000, e: 4000, url: '' },
  ];
  const fresh = [{ id: 'a2', n: 'جديد من الرابط', s: 5000, e: 6000, url: 'https://x/feed.ics' }];
  const out = X.xMerge(cur, fresh, 'https://x/feed.ics', []);
  assert.deepEqual(out.map((x) => x.n), ['بإيدي', 'جديد من الرابط']);
});

test('an exam he deleted from the link does not come back on refresh', () => {
  const cur = [{ id: 'b', n: 'بإيدي', s: 3000, e: 4000, url: '' }];
  const fresh = [{ id: 'a2', n: 'جديد من الرابط', s: 5000, e: 6000, url: 'https://x/feed.ics' }];
  assert.equal(X.xMerge(cur, fresh, 'https://x/feed.ics', ['a2']).length, 1);
});

test('the next exam is the first one that has not finished', () => {
  const list = [
    { id: 'a', n: 'فات', s: 1000, e: 2000 },
    { id: 'b', n: 'دلوقتي', s: 2500, e: 5000 },
    { id: 'c', n: 'بعدين', s: 9000, e: 9500 },
  ];
  assert.equal(X.xNext(list, 3000).n, 'دلوقتي');
  assert.equal(X.xNext(list, 6000).n, 'بعدين');
  assert.equal(X.xNext(list, 99999), null);
});

test('whole days between two day keys, not 24-hour slices', () => {
  assert.equal(X.xDays('2026-12-17', '2026-12-23'), 6);
  assert.equal(X.xDays('2026-12-17', '2026-12-17'), 0);
  assert.equal(X.xDays('2026-12-31', '2027-01-01'), 1);
});

test('a record without a start is dropped, and a missing end is two hours', () => {
  const out = X.xNorm([{ n: 'بلا وقت' }, { n: 'ناقص النهاية', s: 5000 }]);
  assert.equal(out.length, 1);
  assert.equal(out[0].e - out[0].s, 2 * 3600000);
});
