// الإدارة العليا: العادات وGlow up والمعسكر بقوا تاب واحد في الشريط، والأقسام التلاتة
// ورا بعض في نفس الشاشة. الاختبارات دي بتحرس الحاجات اللي لو اتكسرت الشاشة تفضل فاضية:
// الشريط فيه مدخل واحد بس، الشاشة بتجمع التلاتة بالترتيب، وقفل العادات (ومنع الاسكرين
// شوت) بيتفعّل وهو واقف على التاب ده كمان.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const render = readFileSync(new URL('../src/screens/render.ts', import.meta.url), 'utf8');
const parts = readFileSync(new URL('../src/parts/09-render.ts', import.meta.url), 'utf8');

test('the drawer has one entry for the three sections, and they are not in it any more', () => {
  assert.match(html, /data-act="tab" data-arg="admin">الإدارة العليا</);
  assert.doesNotMatch(html, /data-arg="goals"/);
  assert.doesNotMatch(html, /data-arg="camp"/);
  assert.doesNotMatch(html, /data-arg="habsx"/);
});

test('the admin screen stacks habits, glow up and camp in that order', () => {
  const m = parts.match(/function adminView\(\)\{([\s\S]*?)\n\}/);
  assert.ok(m, 'adminView is missing');
  const body = m[1];
  const order = ['habsxView()', 'goalsView()', 'campView()'].map((n) => body.indexOf(n));
  assert.ok(order.every((i) => i >= 0), 'adminView must render all three: ' + order.join(','));
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'adminView order changed');
  assert.ok(body.includes('asep'), 'the sections need the divider between them');
});

test('the admin tab is wired to that screen, and the habits lock follows it', () => {
  assert.match(render, /if\(D\.ui\.tab==='admin'\) html=D\.adminView\(\)/);
  assert.match(render, /D\.habLeft\(D\.ui\.tab==='habsx'\|\|D\.ui\.tab==='admin'/);
  assert.match(parts, /ui\.tab==='habsx'\|\|ui\.tab==='admin'/);
  assert.match(parts, /adminView:adminView,/);
});

test('the old ids still open their own screens, so old links keep working', () => {
  assert.match(render, /D\.ui\.tab==='camp'\?D\.campView\(\)/);
  assert.match(render, /D\.ui\.tab==='habsx'\?D\.habsxView\(\)/);
  assert.match(render, /D\.goalsView\(\);/);
});
