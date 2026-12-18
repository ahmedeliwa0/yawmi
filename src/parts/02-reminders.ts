/* ---------- task reminders -> worker (and native local notifications) ---------- */
var remT=null;
/* --- reminder time helpers: fractional prayer hour -> "HH:MM", and "has this time already passed today" --- */
/* reminder time helpers live in src/core/time.ts */
function hhmm(h){ return TIME.hhmm(h,fxm) }
function remPad(t){ return TIME.remPad(t) }
function remMins(t){ return TIME.remMins(t) }
function remPassed(t){ return TIME.remPassed(t) }
/* the habits lock's copy in the account: this device writes its own first, and the
   account's copy is what the other devices read */
var HLSYNC = HLOCK_M.hlockSync({
  localStorage: localStorage,
  rec: function(){ return HABLOCK.rec() },
  adopt: function(r){ HABLOCK.adopt(r) },
  render: function(){ try{ render() }catch(e){} }
});
HABLOCK.onChange(function(){ HLSYNC.push() });
window.addEventListener('online', function(){ HLSYNC.push() });
var SYNCX = SYNCX_M.sync({
  get WRD(){ return WRD },
  addDays:addDays,
  buildReminders:buildReminders,
  get chain(){ return chain }, set chain(v){ chain = v },
  get col(){ return col }, set col(v){ col = v },
  conn:conn,
  get days(){ return days }, set days(v){ days = v },
  get dirty(){ return dirty }, set dirty(v){ dirty = v },
  fetch:fetch,
  firebase:firebase,
  getDay:getDay,
  glowC:glowC,
  get goals(){ return goals }, set goals(v){ goals = v },
  get gone(){ return gone }, set gone(v){ gone = v },
  habEnd:habEnd,
  hlock:HLSYNC,
  key:key,
  get lastOk(){ return lastOk }, set lastOk(v){ lastOk = v },
  get loadTimer(){ return loadTimer }, set loadTimer(v){ loadTimer = v },
  localStorage:localStorage,
  migrateImgs:migrateImgs,
  get moms(){ return moms }, set moms(v){ moms = v },
  norm:norm,
  normMom:normMom,
  parse:parse,
  pending:pending,
  remMins:remMins,
  remPad:remPad,
  get remT(){ return remT }, set remT(v){ remT = v },
  render:render,
  get retry(){ return retry }, set retry(v){ retry = v },
  saveLocal:saveLocal,
  saveOutbox:saveOutbox,
  setStatus:setStatus,
  showStatus:showStatus,
  get snapShown(){ return snapShown }, set snapShown(v){ snapShown = v },
  get st(){ return st }, set st(v){ st = v },
  get synced(){ return synced }, set synced(v){ synced = v },
  get timers(){ return timers }, set timers(v){ timers = v },
  get ver(){ return ver }, set ver(v){ ver = v },
  window:window
});
function remItems(...a:any[]){ return (SYNCX.remItems as any)(...a) }
function syncRem(...a:any[]){ return (SYNCX.syncRem as any)(...a) }
function commit(...a:any[]){ return (SYNCX.commit as any)(...a) }
function queue(...a:any[]){ return (SYNCX.queue as any)(...a) }
function remoteOf(...a:any[]){ return (SYNCX.remoteOf as any)(...a) }
function flush(...a:any[]){ return (SYNCX.flush as any)(...a) }
function backoff(...a:any[]){ return (SYNCX.backoff as any)(...a) }
function flushAll(...a:any[]){ return (SYNCX.flushAll as any)(...a) }
function applySnapshot(...a:any[]){ return (SYNCX.applySnapshot as any)(...a) }
function applySnapshot2(...a:any[]){ return (SYNCX.applySnapshot2 as any)(...a) }
function initStore(...a:any[]){ return (SYNCX.initStore as any)(...a) }

setTimeout(syncRem,6000);
window.addEventListener('online',flushAll); window.addEventListener('offline',showStatus);
document.addEventListener('visibilitychange',function(){if(!document.hidden) flushAll()});
var snapShown=false;
