// The feed layer's small helpers: link host, the Moodle export fix, readable errors, fetch refusal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const FEED = globalThis.__yawmi.FEED;

test('the host is taken out of the link', () => {
  assert.equal(FEED.feedHost('https://learn.example.edu/calendar/export.php?x=1'), 'learn.example.edu');
  assert.equal(FEED.feedHost('not a link'), 'تقويم مستورد');
});

test('a Moodle month-now export is rewritten to the whole calendar', () => {
  const u = 'https://lms.example/mod/calendar/export_execute.php?preset_what=user&preset_time=monthnow&x=1';
  const fixed = FEED.feedMoodleFix(u);
  assert.match(fixed, /preset_what=all/);
  assert.match(fixed, /preset_time=recentupcoming/);
  assert.equal(FEED.feedMoodleFix('https://x/plain.ics'), 'https://x/plain.ics');
});

test('a browser refusal becomes a sentence he can act on', () => {
  assert.match(FEED.feedErr(new TypeError('Failed to fetch')), /المتصفح/);
  assert.equal(FEED.feedErr(new Error('السيرفر رد 404')), 'السيرفر رد 404');
});

test('the same event in the same feed always gets the same id', () => {
  const a = FEED.feedEvId('f1', 'uid-9', 1796000000000);
  assert.equal(a, FEED.feedEvId('f1', 'uid-9', 1796000000000));
  assert.notEqual(a, FEED.feedEvId('f2', 'uid-9', 1796000000000));
});

test('a link that is not http is refused before any fetch', async () => {
  await assert.rejects(() => FEED.feedFetch('ftp://x/y'), /http/);
});

// The store itself, driven with a fake day store so the wiring is what gets tested.
function mkStore() {
  const goals = { feeds: [] };
  const days = {};
  const commits = [];
  let page = 'cal';
  const P = {
    get days() { return days },
    get goals() { return goals },
    key: (d) => { const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) },
    editDay: (k) => (days[k] = days[k] || { evs: [] }),
    commit: (k) => commits.push(k),
    render: () => {},
    toast: () => {},
    get ui() { return { page } },
    icsParse: (t) => globalThis.__yawmi.ICS.icsParse(t),
    feedFetch: () => Promise.resolve(''),
    feedMoodleFix: (u) => u,
    feedErr: (e) => String(e && e.message || e),
    feedEvId: globalThis.__yawmi.FEED.feedEvId,
    feedHost: globalThis.__yawmi.FEED.feedHost,
    feeds: () => { if (!Array.isArray(goals.feeds)) goals.feeds = []; return goals.feeds },
    feedById: (id) => (goals.feeds || []).filter((f) => f && f.id === id)[0] || null,
  };
  return { store: globalThis.__yawmi.FEED.feedStore(P), goals, days, commits };
}

test('applying a feed writes its events onto the right day', () => {
  const { store, goals, days } = mkStore();
  const fid = store.feedNew('https://lms.example/export.ics');
  const s = new Date(2026, 11, 5, 9, 0, 0).getTime();
  const n = store.feedApply(fid, [{ uid: 'u1', sum: 'محاضرة', s, e: s + 5400000, loc: 'قاعة 3', cat: 'study' }]);
  assert.equal(n, 1);
  const evs = days['2026-12-05'].evs;
  assert.equal(evs.length, 1);
  assert.equal(evs[0].feed, fid);
  assert.equal(evs[0].t, 'محاضرة');
  assert.equal(evs[0].w, 'ics');
  const f = goals.feeds.filter((x) => x.id === fid)[0];
  assert.equal(f.n, 1);
  assert.equal(f.empty, false);
  assert.ok(f.at > 0);
});

test('applying the same feed twice updates in place instead of duplicating', () => {
  const { store, days } = mkStore();
  const fid = store.feedNew('https://x/y.ics');
  const s = new Date(2026, 11, 5, 9, 0, 0).getTime();
  store.feedApply(fid, [{ uid: 'u1', sum: 'قديم', s }]);
  store.feedApply(fid, [{ uid: 'u1', sum: 'جديد', s }]);
  assert.equal(days['2026-12-05'].evs.length, 1);
  assert.equal(days['2026-12-05'].evs[0].t, 'جديد');
});

test('an event that vanished from the source is removed, a hand-made one is kept', () => {
  const { store, days } = mkStore();
  const fid = store.feedNew('https://x/y.ics');
  const s = new Date(2026, 11, 5, 9, 0, 0).getTime();
  days['2026-12-05'] = { evs: [{ id: 'mine', t: 'موعدي', s }] };
  store.feedApply(fid, [{ uid: 'u1', sum: 'من المصدر', s }, { uid: 'u2', sum: 'هيتشال', s }]);
  store.feedApply(fid, [{ uid: 'u1', sum: 'من المصدر', s }]);
  const ids = days['2026-12-05'].evs.map((e) => e.id);
  assert.ok(ids.includes('mine'));
  assert.equal(days['2026-12-05'].evs.filter((e) => e.feed === fid).length, 1);
});

test('dropping a feed takes its events with it and leaves the rest', () => {
  const { store, goals, days } = mkStore();
  const fid = store.feedNew('https://x/y.ics');
  const s = new Date(2026, 11, 5, 9, 0, 0).getTime();
  days['2026-12-05'] = { evs: [{ id: 'mine', t: 'موعدي', s }] };
  store.feedApply(fid, [{ uid: 'u1', sum: 'من المصدر', s }]);
  store.feedDrop(fid);
  assert.equal(days['2026-12-05'].evs.length, 1);
  assert.equal(days['2026-12-05'].evs[0].id, 'mine');
  assert.equal(goals.feeds.length, 0);
});

test('a feed added without a name is named after its host', () => {
  const { store, goals } = mkStore();
  store.feedNew('https://learn.example.edu/calendar/export.php?x=1');
  assert.equal(goals.feeds[0].name, 'learn.example.edu');
});
