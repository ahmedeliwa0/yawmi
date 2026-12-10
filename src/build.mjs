// Builds app.js from the TypeScript parts in src/parts.
//
// The parts are plain scripts, not ES modules: they share one top-level scope,
// exactly like the single inline script they were cut from. That is deliberate for
// step 1 of the migration. Behaviour must not change, and one shared scope means no
// scope bug is possible. Later steps turn the parts into real modules with imports
// as each area gets its own interface.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { transformSync } from 'esbuild';

const dir = new URL('./parts/', import.meta.url);
const all = readdirSync(dir).filter((f) => f.endsWith('.ts')).sort();
if (!all.length) throw new Error('no parts in src/parts');

// --test builds a smaller bundle for the node tests: the data/date core and the
// command parser only, with their functions exposed on globalThis.__yawmi. The
// screen parts are left out so the tests do not need a browser.
const testMode = process.argv.includes('--test');
const parts = testMode ? all.filter((f) => /^(01-core|11-parse)\.ts$/.test(f)) : all;
const hook = testMode
  ? `globalThis.__yawmi={p2,key,parse,addDays,wIdx,weekStart,daysIn,dayNum,longDate,rangeLabel,monthWeeks,digits,r2,esc,norm,cmdNumConvert,cmdHourName,cmdLoose};`
  : '';

const body = parts
  .map((f) => `/* ${f} */\n${readFileSync(new URL(f, dir), 'utf8')}`)
  .join('\n');

const wrapped = `(function(){\n'use strict';\n${body}\n${hook}\n})();\n`;

const out = transformSync(wrapped, {
  loader: 'ts',
  target: 'es2019',
  charset: 'utf8',
  legalComments: 'none',
});

if (testMode) mkdirSync(new URL('../build/', import.meta.url), { recursive: true });
const outName = testMode ? '../build/app.test.js' : '../app.js';
writeFileSync(new URL(outName, import.meta.url), out.code);
console.log(`${outName.slice(3)}: ${parts.length} parts, ${out.code.length} bytes`);
