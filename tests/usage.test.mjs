// The app-usage page: what it says with no bridge, with no permission, and with numbers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

function mk(win = {}) {
  return Y.USAGEVIEWX.usageView({
    esc: (s) => String(s == null ? '' : s),
    gid: () => null,
    toast: () => {},
    window: win,
  });
}

test('on the web it says the log only exists in the app', () => {
  const html = mk().usageBody({ mode: 'web' });
  assert.ok(html.includes('تطبيق الإدارة على الموبايل'));
});

test('without the permission it explains and offers the Settings screen, not an empty page', () => {
  const html = mk().usageBody({ mode: 'need' });
  assert.ok(html.includes('الوصول للاستخدام'), 'names the permission');
  assert.ok(html.includes('وتفعّله بنفسك'), 'says he has to switch it on himself');
  assert.ok(html.includes('data-act="usageopen"'), 'the button that opens that screen');
  assert.ok(html.includes('data-act="usagerefresh"'), 'and a way to re-check');
});

test('with the permission it lists apps longest first, with time and a bar', () => {
  const html = mk().usageBody({
    mode: 'ok',
    apps: [{ pkg: 'a', label: 'يوتيوب', ms: 7200000 }, { pkg: 'b', label: 'واتساب', ms: 1800000 }],
    from: 1, to: 2, days: 1,
  });
  assert.ok(html.indexOf('يوتيوب') < html.indexOf('واتساب'), 'the longest is first');
  assert.ok(html.includes('2 س'), 'two hours written out');
  assert.ok(html.includes('30 د'), 'half an hour written out');
  assert.ok(html.includes('width:100%'), 'the top app has the full bar');
});

test('no apps in the period says so in words', () => {
  const html = mk().usageBody({ mode: 'ok', apps: [], from: 1, to: 2, days: 1 });
  assert.ok(html.includes('مفيش تطبيق ظاهر'));
});

test('a read that failed says so instead of looking empty', () => {
  const html = mk().usageBody({ mode: 'err', err: 'تعذّر' });
  assert.ok(html.includes('مش قادر أقرا سجل الاستخدام'));
  assert.ok(html.includes('جرّب تاني'));
});
