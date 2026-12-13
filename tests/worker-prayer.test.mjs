// The push worker must never send a prayer reminder. It is checked at the three places a
// reminder can pass: the cron that builds them, the endpoint that registers them, and the
// sender itself. Everything else has to keep working.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
const W = await import('../workers/yawmi-push.mjs');

const kp = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const jwk = await webcrypto.subtle.exportKey('jwk', kp.privateKey);
const pub = Buffer.from(new Uint8Array(await webcrypto.subtle.exportKey('raw', kp.publicKey))).toString('base64')
  .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

function env() {
  const kv = new Map();
  return {
    KV: {
      get: async (k) => (kv.has(k) ? kv.get(k) : null),
      put: async (k, v) => { kv.set(k, v) },
      delete: async (k) => { kv.delete(k) },
      list: async ({ prefix }) => ({ keys: [...kv.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }),
      _raw: kv,
    },
    VAPID_JWK: JSON.stringify(jwk), VAPID_PUBLIC: pub, VAPID_SUBJECT: 'mailto:x@y', ADMIN_KEY: 'test',
  };
}
const SENT = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (u) => { SENT.push(String(u)); return { status: 201, text: async () => '' } };

test('the cron builds adhkar and wird all day, and not one prayer', () => {
  const all = [];
  for (let min = 0; min < 1440; min++) for (const e of W.events({ Y: 2026, M: 12, D: 14, min, tz: 2 })) all.push(e);
  const tags = all.map((e) => e[3]);
  assert.deepEqual(tags.filter((t) => ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].includes(t)), []);
  for (const keep of ['am', 'pm', 'sl', 'wd']) assert.ok(tags.includes(keep), keep + ' still scheduled');
});

test('a prayer is recognised however it arrives, and nothing else is', () => {
  const prayers = [['05:10', 'حان وقت الفجر', 'قوم صلّي', 'fajr'], ['05:10', '🕌 الفجر', 'وقت صلاة الفجر', 'p-2026-12-14-fajr'],
    ['05:10', 'حان وقت العشاء', 'قوم صلّي', 'isha'], ['x', '🕌 الظهر', 'وقت صلاة الظهر', 'any']];
  const others = [['20:00', '⏰ مهمة', 'تذكير مهمة', 't1'], ['21:30', '📖 ورد القرآن', 'تذكير الورد والأذكار', 'w-quran-2026-12-14'],
    ['06:10', 'أذكار الصباح', 'وقتها دلوقتي', 'am'], ['22:30', 'أذكار النوم', 'قبل ما تنام', 'sl'],
    ['08:00', '🏕️ معسكر', 'يوم 2 من 5', 'c2026-12-14'], ['20:00', '🔁 قراية', 'تذكير عادة', 'hh1'],
    ['20:00', '✨ هدف', 'هدف Glow up', 'gg1'], ['10:00', 'عيادة الأسنان', 'تذكير موعد', 'a1']];
  for (const ev of prayers) assert.equal(W.isPrayer(ev), true, ev.join(' | '));
  for (const ev of others) assert.equal(W.isPrayer(ev), false, ev.join(' | '));
});

test('a prayer never leaves the sender, a task reminder still does', async () => {
  const e1 = env(); SENT.length = 0;
  assert.equal(await W.push(e1, ['05:10', 'حان وقت الفجر', 'قوم صلّي', 'fajr']), 'blocked');
  assert.equal(SENT.length, 0, 'nothing was sent');
  assert.equal(e1.KV._raw.has('last'), false, 'and the app was not handed one to show');

  const e2 = env(); SENT.length = 0;
  await e2.KV.put('s:abc', JSON.stringify({ endpoint: 'https://push.example/xyz' }));
  await W.push(e2, ['20:00', '⏰ مهمة', 'تذكير مهمة', 't1']);
  assert.equal(SENT.length, 1, 'the task reminder went out');
});

test('registering a list drops the prayer and keeps everything else', async () => {
  const e = env();
  const body = JSON.stringify({ items: [
    { id: 'p-2026-12-14-fajr', date: '2026-12-14', time: '05:10', title: '🕌 الفجر', body: 'وقت صلاة الفجر' },
    { id: 't1', date: '2026-12-14', time: '20:00', title: '⏰ مهمة', body: 'تذكير مهمة' },
    { id: 'w-quran-2026-12-14', date: '2026-12-14', time: '21:30', title: '📖 ورد القرآن', body: 'تذكير الورد والأذكار' },
    { id: 'am', date: '2026-12-14', time: '06:10', title: 'أذكار الصباح', body: 'وقتها دلوقتي' },
  ] });
  const res = await W.default.fetch(new Request('https://w.example/sync?key=test', { method: 'POST', body }), e, {});
  const stored = JSON.parse(e.KV._raw.get('r'));
  assert.equal(res.headers.get('x-prayer-dropped'), '1');
  assert.equal(res.headers.get('x-kept'), '3');
  assert.ok(!stored.items.some((i) => /^p-/.test(i.id)));
  globalThis.fetch = realFetch;
});
