// Builds app.js from the TypeScript parts in src/parts.
//
// The parts are plain scripts, not ES modules: they share one top-level scope,
// exactly like the single inline script they were cut from. That is deliberate for
// step 1 of the migration. Behaviour must not change, and one shared scope means no
// scope bug is possible. Later steps turn the parts into real modules with imports
// as each area gets its own interface.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { buildSync } from 'esbuild';

const dir = new URL('./parts/', import.meta.url);
const all = readdirSync(dir).filter((f) => f.endsWith('.ts')).sort();
if (!all.length) throw new Error('no parts in src/parts');

// --test builds a smaller bundle for the node tests: the data/date core and the
// command parser only, with their functions exposed on globalThis.__yawmi. The
// screen parts are left out so the tests do not need a browser.
const testMode = process.argv.includes('--test');
const parts = testMode ? all.filter((f) => /^(01-core|11-parse)\.ts$/.test(f)) : all;
const hook = testMode
  ? `globalThis.__yawmi={p2,key,parse,addDays,wIdx,weekStart,daysIn,dayNum,longDate,rangeLabel,monthWeeks,digits,r2,esc,norm,cmdNumConvert,cmdHourName,cmdLoose,P,W,S,SHX,K,CMP,ICS,FEED,CALG,APPT,PHONECALX,CALPAGE_X,CALEVACT,GUARDX,TITLEX,PLANX,CORE,TIME,HOURX,FINDX,PLANWORDS,CHART,REVIEWX,PRAYX,SPENDX,GOALSX2M,DAYPANELX,DAYVIEWX,MONTHVIEWX,CARRYX,SLEEPX,CAMPVIEWX,HABITSX,HABVIEWX,USAGEVIEWX,PERACT,CAMPSTATSX,WHEREX,SEARCHX,EXAMS:EXAMX,FEEDSVIEWX,LRN,CMDBAR_M,buildReminders,store,storeNorm,storeGet,storeEdit,storeSave,storeLoad,habitsLock,hlockSync:HLOCK_M.hlockSync,hlWinner:HLOCK_M.hlWinner,HLOCK_M};`
  : '';

const body = parts
  .map((f) => `/* ${f} */\n${readFileSync(new URL(f, dir), 'utf8')}`)
  .join('\n');

// The data layer is real ES modules under src/data. The rest of the page is still one
// shared scope, so the entry imports the data layer and drops its names into that scope
// before the parts run. Parts move into src/data one step at a time.
const head = `import { store, norm as storeNorm, getDay as storeGet, editDay as storeEdit, saveLocal as storeSave, loadLocal as storeLoad } from './data/store';
import { buildReminders } from './data/reminders';
import * as CORE from './core/dates';
import * as TIME from './core/time';
import * as P from './bar/parse';
import * as HOURX from './bar/hours';
import * as FINDX from './bar/find';
import * as PLANWORDS from './bar/planwords';
import * as W from './bar/when';
import * as X from './bar/exec';
import * as C from './bar/chips';
import * as T from './bar/thread';
import * as S from './bar/sanitize';
import * as V from './bar/voice';
import * as GUARDX from './bar/guards';
import * as TITLEX from './bar/titles';
import * as PLANX from './bar/plans';
import * as SH from './screens/sheet';
import * as SHX from './screens/share';
import * as B from './screens/bits';
import * as CHART from './screens/chart';
import * as REVIEWX from './screens/review';
import * as PRAYX from './screens/pray';
import * as SPENDX from './screens/spend';
import * as DAYPANELX from './screens/daypanel';
import * as DAYVIEWX from './screens/dayview';
import * as MONTHVIEWX from './screens/monthview';
import * as CARRYX from './screens/carry';
import * as SLEEPX from './screens/sleep';
import * as CAMPVIEWX from './screens/campview';
import * as HABITSX from './data/habits';
import * as CAMPSTATSX from './data/campstats';
import * as WHEREX from './screens/whereview';
import * as SEARCHX from './screens/search';
import * as FEEDSVIEWX from './screens/feedsview';
import * as EXAMSVIEWX from './screens/examsview';
import * as HABVIEWX from './screens/habitsview';
import { HABLOCK, habitsLock } from './screens/habitslock';
import * as HLOCK_M from './data/hlock';
import * as HABLOCKACT from './screens/actions-habitslock';
import * as USAGEVIEWX from './screens/usageview';
import * as GOALSX2M from './screens/goalsview';
import * as IMGX_M from './data/imgstore';
import * as SYNCX_M from './data/sync';
import * as CMDBAR_M from './screens/cmdbar';
import * as RENDERX_M from './screens/render';
import * as M from './screens/moments';
import * as K from './data/calc';
import * as CMP from './data/camp';
import * as ICS from './data/ics';
import * as FEED from './data/feeds';
import * as EXAMX from './data/exams';
import * as CALG from './data/calgrid';
import * as APPT from './data/appts';
import * as PHONECALX from './data/phonecal';
import * as MET from './data/metrics';
import * as TRIPX from './data/trip';
import * as LRN from './data/learn';
import * as DAYX from './screens/actions-day';
import * as CALPAGE_X from './screens/calendar';
import * as CALACT from './screens/actions-calendar';
import * as RIDEACT from './screens/actions-ride';
import * as LISTACT from './screens/actions-list';
import * as SPENDACT from './screens/actions-spend';
import * as NAVACT from './screens/actions-nav';
import * as SLEEPACT from './screens/actions-sleep';
import * as CALEVACT from './screens/actions-calev';
import * as MOMACT from './screens/actions-moments';
import * as SETACT from './screens/actions-settings';
import * as FEEDACT from './screens/actions-feeds';
import * as EXAMACT from './screens/actions-exams';
import * as WIRDACT from './screens/actions-wird';
import * as PERACT from './screens/actions-periods';
import * as SHEETACT from './screens/actions-sheet';
import * as CMDACT from './screens/actions-cmd';
import * as CAMPX from './screens/actions-camp';
`;

const scope = testMode
  ? ''
  : `var days:any = store.days, goals:any = store.goals, st:any = store.st, moms:any = store.moms;
`;

const wrapped = `${head}(function(){\n'use strict';\n${scope}${body}\n${hook}\n})();\n`;

const out = buildSync({
  stdin: { contents: wrapped, resolveDir: new URL('.', import.meta.url).pathname, loader: 'ts' },
  bundle: true,
  format: 'esm',
  target: 'es2019',
  charset: 'utf8',
  legalComments: 'none',
  write: false,
}).outputFiles[0].text;

if (testMode) mkdirSync(new URL('../build/', import.meta.url), { recursive: true });
const outName = testMode ? '../build/app.test.js' : '../app.js';

// app.js is the shipped source since 1.0.27: the versions after 0.1.128 were built
// outside this repo and only the built file came back, so src/ is behind it. Building
// from src/ over a newer app.js would silently roll the app back to 0.1.128 — refuse
// instead, and say so. --force is for the day src/ catches up with app.js again.
if (!testMode) {
  const verOf = (text) => {
    const m = text.match(/var APP_VER = \{ name: "([0-9.]+)" \}/);
    return m ? m[1] : null;
  };
  const cmp = (a, b) => {
    const A = a.split('.').map(Number), B = b.split('.').map(Number);
    for (let i = 0; i < Math.max(A.length, B.length); i++) {
      const d = (A[i] || 0) - (B[i] || 0);
      if (d) return d;
    }
    return 0;
  };
  let current = null;
  try { current = verOf(readFileSync(new URL('../app.js', import.meta.url), 'utf8')); } catch {}
  const built = verOf(out);
  if (current && built && cmp(built, current) < 0 && !process.argv.includes('--force')) {
    console.error(
      `مش هكتب app.js: البناء من src/ نسخته ${built} والملف الموجود ${current} — يعني رجوع لورا.\n` +
      `app.js هو المصدر الرسمي من 1.0.27 و src/ واقف عند 0.1.128. لو متأكد، شغّل build:web --force.`
    );
    process.exit(1);
  }
}

writeFileSync(new URL(outName, import.meta.url), out);
console.log(`${outName.slice(3)}: ${parts.length} parts, ${out.length} bytes`);
