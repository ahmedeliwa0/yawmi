// The page hands each screen module its dependencies once, when the page loads. A dependency
// that is a plain variable is frozen at that moment: a screen reading it later still sees the
// value from load time. That is how every button in the appointment sheet went dead - the sheet
// opened, and then save, the length chips and delete each returned early because the page had
// passed calEvUI while it was still null.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import './stub.mjs';
await import('../build/app.test.js');
const Y = globalThis.__yawmi;

const page = readFileSync(new URL('../src/parts/10-actions.ts', import.meta.url), 'utf8');
const partSrc = readdirSync(new URL('../src/parts/', import.meta.url))
  .filter((f) => f.endsWith('.ts'))
  .map((f) => readFileSync(new URL('../src/parts/' + f, import.meta.url), 'utf8'))
  .join('\n');

test('the page passes a live page variable to a screen module as a getter', () => {
  const stateVars = [...partSrc.matchAll(/\bvar\s+([A-Za-z_$][\w$]*)\s*=\s*null\s*;/g)].map((m) => m[1]);
  const byValue = [...page.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*):\s*\1\s*,/g)].map((m) => m[1]);
  const frozen = byValue.filter((n) => stateVars.includes(n));
  assert.deepEqual(frozen, [], 'pass these with a getter: ' + frozen.join(', '));
});

test('changing the length keeps the appointment and its record in the reopened sheet', () => {
  const calls = [];
  const A = Y.CALEVACT.calEvActions({
    calEvUI: { eventId: '', begin: 1000, recId: 'e1', day: '2026-12-17' },
    calEvOpen: (a, d) => calls.push([a, d]),
  });
  A.calevdur(60);
  assert.deepEqual(calls, [['|1000|e1|2026-12-17', 60]]);
});

/* The other half of the same split: a screen module that names something the page owns
   without going through its deps. The name does not exist inside the module, so the button
   throws on the first tap - «تراجع» died that way (CMDUNDO), and the chips under the bar
   sent their hit id as text because CMDHITS was not there either. */
function stripSource(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue }
    if (c === '/' && src[i + 1] === '*') { i += 2; while (i + 1 < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue }
    if (c === '"' || c === "'" || c === '`') {
      const q = c; i++;
      while (i < src.length) { if (src[i] === '\\') { i += 2; continue } if (src[i] === q) { i++; break } i++ }
      out += ' ';
      continue;
    }
    out += c; i++;
  }
  return out;
}
function dropDeclarations(src) {
  let res = '', idx = 0;
  for (;;) {
    const m = /(?:export\s+)?(?:interface|type)\s+\w+[^{;]*\{/.exec(src.slice(idx));
    if (!m) break;
    const start = idx + m.index;
    let j = idx + m.index + m[0].length - 1, depth = 0;
    for (; j < src.length; j++) { if (src[j] === '{') depth++; else if (src[j] === '}' && --depth === 0) break }
    res += src.slice(idx, start) + ' ';
    idx = j + 1;
  }
  return res + src.slice(idx);
}
function declaredNames(src, topLevelOnly) {
  const anchor = topLevelOnly ? '^' : '\\b';
  const flags = topLevelOnly ? 'gm' : 'g';
  const names = new Set([...src.matchAll(/(?:function|class)\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1]));
  for (const m of src.matchAll(new RegExp(anchor + '(?:var|let|const)\\s+([^;\\n]+)', flags))) {
    const first = /^\s*([A-Za-z_$][\w$]*)/.exec(m[1]);
    if (first) names.add(first[1]);
    let depth = 0, part = '';
    for (const ch of m[1] + ',') {
      if ('([{'.includes(ch)) depth++;
      else if (')]}'.includes(ch)) depth--;
      if (ch === ',' && depth === 0) {
        const id = /^\s*([A-Za-z_$][\w$]*)/.exec(part);
        if (id) names.add(id[1]);
        part = '';
      } else part += ch;
    }
  }
  return names;
}
const pageNames = new Set();
for (const f of readdirSync(new URL('../src/parts/', import.meta.url)).filter((f) => f.endsWith('.ts'))) {
  for (const n of declaredNames(stripSource(readFileSync(new URL('../src/parts/' + f, import.meta.url), 'utf8')), true)) pageNames.add(n);
}

test('a screen module never names something the page owns outside its deps', () => {
  const offenders = [];
  for (const dir of ['screens', 'bar', 'data', 'core']) {
    const files = readdirSync(new URL('../src/' + dir + '/', import.meta.url)).filter((f) => f.endsWith('.ts'));
    for (const f of files) {
      const src = dropDeclarations(stripSource(readFileSync(new URL('../src/' + dir + '/' + f, import.meta.url), 'utf8')));
      const own = declaredNames(src);
      for (const m of src.matchAll(/\bfunction\s*\w*\s*\(([^)]*)\)|\(([^)]*)\)\s*(?::[^=;()]+)?=>|\b\w+\s*\(([^)]*)\)\s*\{/g)) {
        const params = m[1] || m[2] || m[3] || '';
        for (const part of params.split(',')) {
          const id = /^\s*\.{0,3}\s*([A-Za-z_$][\w$]*)/.exec(part);
          if (id) own.add(id[1]);
        }
      }
      for (const m of src.matchAll(/import\s+(?:\*\s+as\s+(\w+)|\{([^}]*)\}|(\w+))/g)) {
        if (m[1]) own.add(m[1]);
        if (m[2]) m[2].split(',').forEach((p) => { const n = p.trim().split(/\s+as\s+/).pop().trim(); if (n) own.add(n) });
        if (m[3]) own.add(m[3]);
      }
      for (const m of src.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)(?!\s*:)/g)) {
        const n = m[1];
        if (n.length < 4 || own.has(n) || !pageNames.has(n)) continue;
        offenders.push(`${dir}/${f}: ${n}`);
      }
    }
  }
  assert.deepEqual([...new Set(offenders)], [], 'reach these through the deps: ' + [...new Set(offenders)].join(', '));
});
