// Reading a calendar file: escapes, UTC, whole-day, repeats, and a broken event.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const ICS = globalThis.__yawmi.ICS;

const feed = [
  'BEGIN:VCALENDAR', 'VERSION:2.0',
  'BEGIN:VEVENT', 'UID:abc-1@x', 'SUMMARY:محاضرة \\, أولى',
  'DTSTART;TZID=Africa/Cairo:20261205T090000', 'DTEND:20261205T103000',
  'LOCATION:قاعة 3', 'DESCRIPTION:سطر\\nثاني', 'CATEGORIES:study', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:r-1', 'SUMMARY:Weekly',
  'DTSTART:20261201T200000Z', 'DTEND:20261201T210000Z',
  'RRULE:FREQ=WEEKLY;INTERVAL=1;COUNT=3', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:ad-1', 'SUMMARY:Whole day', 'DTSTART;VALUE=DATE:20261210', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:bad', 'SUMMARY:no date', 'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

test('a weekly repeat expands to its count', () => {
  const list = ICS.icsParse(feed);
  assert.equal(list.filter((e) => e.uid === 'r-1').length, 3);
});

test('the escaped comma and the newline come back as text', () => {
  const ev = ICS.icsParse(feed).filter((e) => e.uid === 'abc-1@x')[0];
  assert.equal(ev.sum, 'محاضرة , أولى');
  assert.equal(ev.desc, 'سطر\nثاني');
  assert.equal(ev.loc, 'قاعة 3');
  assert.equal(ev.cat, 'study');
  assert.equal(ev.allDay, false);
});

test('a UTC stamp keeps its exact instant', () => {
  const ev = ICS.icsParse(feed).filter((e) => e.uid === 'r-1')[0];
  assert.equal(ev.s, Date.UTC(2026, 11, 1, 20, 0, 0));
});

test('a date with no time is a whole day', () => {
  const ev = ICS.icsParse(feed).filter((e) => e.uid === 'ad-1')[0];
  assert.equal(ev.allDay, true);
  assert.equal(ev.e, ev.s);
});

test('an event with no start date is dropped, the rest survive', () => {
  const list = ICS.icsParse(feed);
  assert.equal(list.some((e) => e.uid === 'bad'), false);
  assert.equal(list.length, 5);
});
