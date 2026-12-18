/* ---------- التقويم: the phone's own calendar (inside the APK) + الإدارة's own times ---------- */
var CAL_KEY='yawmi.cal';
var CAL={granted:null, canWrite:false, cals:[], primary:'', ev:[], err:'', busy:false, loadedFor:'', asked:false, add:false, saving:false, dur:60, pick:'', wEv:null, wState:'', wAt:0};
try{CAL.pick=localStorage.getItem(CAL_KEY)||''}catch(e){}
function calNative(){return !!(window.YawmiCal)}
function calPickSave(v){CAL.pick=v||''; try{if(v) localStorage.setItem(CAL_KEY,v); else localStorage.removeItem(CAL_KEY)}catch(e){}}
/* the calendar grid lives in src/data/calgrid.ts */
var CAL_GRID = CALG.calGrid({ parse:parse, key:key, addDays:addDays, monthWeeks:monthWeeks, get ui(){ return ui }, hm:hm, p2:p2, esc:esc, feedLabel:feedLabel, get CAL(){ return CAL } });
function calMs(k,hh,mm){ return CAL_GRID.calMs(k,hh,mm) }
function calCells(){ return CAL_GRID.calCells() }
function calSpan(e){ return CAL_GRID.calSpan(e) }
function calFor(k){ return CAL_GRID.calFor(k) }
function calTime(e){ return CAL_GRID.calTime(e) }
function calSub(e){ return CAL_GRID.calSub(e) }
function calMeta(e){ return CAL_GRID.calMeta(e) }
function calIsShared(c){ return CAL_GRID.calIsShared(c) }
function calLabel(c){ return CAL_GRID.calLabel(c) }
/* every date key an event covers (all-day events use the phone's own day numbers) */
/* what sits under an event title: the time, then the calendar it came from, then the place.
   A calendar that has never been renamed is displayed by its account address, which is not a
   name and must never show up here, so anything address-shaped is dropped. */
/* the second line of an appointment row: which calendar, and where */
/* Events added in the app are also kept in الإدارة's own day record, next to the tasks, so they
   sync the same way and show on the web. Each record keeps the id of the phone-calendar event
   it created (pid); that id is how one appointment is shown once instead of twice. */
/* the appointment records live in src/data/appts.ts */
var APPTS = APPT.appointments({ get days(){ return days }, key:key, commit:commit, editDay:editDay, calNative:calNative, get CAL(){ return CAL }, get ui(){ return ui }, render:render, toast:toast, setTab:setTab, calEvOpen:calEvOpen });
function evRec(k,id){ return APPTS.evRec(k,id) }
function evKey(x){ return APPTS.evKey(x) }
function ownEvs(k){ return APPTS.ownEvs(k) }
function evMarkDel(k,id){ return APPTS.evMarkDel(k,id) }
function evReconcile(){ return APPTS.evReconcile() }
function evSave(k,rec){ return APPTS.evSave(k,rec) }
function evDrop(k,id){ return APPTS.evDrop(k,id) }
function apptNotify(){ return APPTS.apptNotify() }
function evOpenById(id){ return APPTS.evOpenById(id) }
/* A change made on the web touches only الإدارة's record. The next time the app opens it brings the
   phone calendar in line with that record (or removes the phone event the web deleted), so both
   surfaces show the same appointment. */
/* كل موعد في الإدارة بينبّه في ميعاده بالظبط. الجدولة نفسها بتحصل مع كل حفظ، لأن commit بينده
   syncRem، فالتعديل والحذف بيتبعوا الموعد من غير أي خطوة زيادة. اللي هنا هو السؤال: أول موعد
   بيسأل عن إذن الإشعارات والمنبّه الدقيق بدل ما التنبيه يفشل في السكوت. */
/* من التنبيه للموعد: يفتح يوم الموعد في التقويم، وبعده ورقة الموعد نفسه */

/* ================= استيراد تقويم =================
   Moodle (وأي حد تاني) بيصدّر تقويمه كملف ics. الصفحة بتاخد رابط أو ملف أو نص ملزوق،
   بتقرا الـVEVENT وتخليهم مواعيد في الإدارة نفسها — بنفس الشكل اللي التقويم بيعرضه، وبنفس
   تنبيه الموعد اللي اتعمل في 0.1.16. */
/* >>> ics-core */
/* the ICS reader lives in src/data/ics.ts */
function icsParse(t){ return ICS.icsParse(t) }
/* <<< ics-core */

/* the feed network layer lives in src/data/feeds.ts */
function h32(s){ return FEED.h32(s) }
function feedEvId(fid,uid,start){ return FEED.feedEvId(fid,uid,start) }
function feedHost(url){ return FEED.feedHost(url) }
function feedMoodleFix(url){ return FEED.feedMoodleFix(url) }
function feedErr(e){ return FEED.feedErr(e) }
function feedFetch(url){ return FEED.feedFetch(url) }
function feeds(){ if(!Array.isArray(goals.feeds)) goals.feeds=[]; return goals.feeds }
function feedById(id){ return feeds().filter(function(f){return f&&f.id===id})[0]||null }
function feedLabel(id){ var f=feedById(id); return f?(f.name||'تقويم'):'' }
/* رابط Moodle بتصدير «user/monthnow» بيرجع فاضي؛ «all/recentupcoming» بيرجع التقويم كله */
/* مواعيد المصدر بتتحفظ كسجلات الإدارة نفسها، فبتظهر في التقويم وبتنبّه زي أي موعد */
/* the feed store lives in src/data/feeds.ts */
var FEED_STORE = FEED.feedStore({ get days(){ return days }, get goals(){ return goals }, key:key, editDay:editDay, commit:commit, render:render, toast:toast, get ui(){ return ui }, icsParse:icsParse, feedFetch:feedFetch, feedMoodleFix:feedMoodleFix, feedErr:feedErr, feedEvId:feedEvId, feedHost:feedHost, feeds:feeds, feedById:feedById });
function feedApply(fid,list){ return FEED_STORE.feedApply(fid,list) }
function feedDrop(fid){ return FEED_STORE.feedDrop(fid) }
function feedNew(url,name){ return FEED_STORE.feedNew(url,name) }
function feedRefresh(fid,manual){ return FEED_STORE.feedRefresh(fid,manual) }
function feedAddFromUrl(url){ return FEED_STORE.feedAddFromUrl(url) }
function feedAddFromText(txt,name){ return FEED_STORE.feedAddFromText(txt,name) }
function feedAuto(){ return FEED_STORE.feedAuto() }
/* تقويم واحد بيتشال ومعه كل مواعيده */
/* الرابط بيتقري من طبقة أندرويد (مفيش CORS هناك)؛ في المتصفح بنجرّب وبنشرح لو اترفض */
/* كل مرة يفتح التطبيق: التقاويم اللي ليها رابط بتتحدّث (مرة كل عشر دقايق بالكتير) */
/* the import page lives in src/screens/feedsview.ts */
var FEEDSVIEW = FEEDSVIEWX.feedsPage({ feeds:function(){ return feeds() }, esc:esc, agoTxt:function(ms){ return agoTxt(ms) } });
function feedsView(){ return FEEDSVIEW.feedsView() }
/* the day's list: the phone's own events plus the ones الإدارة recorded, minus any that are
   both (same phone event id), sorted by start time */
function calAll(k){
  var out=[], byPid={}, gone={};
  ((days[k]&&days[k].evs)||[]).forEach(function(x){
    if(x.del){ if(x.pid) gone[String(x.pid)]=1; return }
    if(x.pid) byPid[String(x.pid)]=x;
  });
  calFor(k).forEach(function(e){
    if(e.eventId&&gone[String(e.eventId)]) return;
    var r=e.eventId?byPid[String(e.eventId)]:null;
    if(r){ e.recId=r.id; e.recDay=k }
    out.push(e);
  });
  ownEvs(k).forEach(function(x){
    var dup=false;
    out.forEach(function(e){ if(e.eventId&&String(e.eventId)===String(x.pid||'-')) dup=true });
    if(dup) return;
    out.push({begin:+x.s,end:+x.e,title:x.t,allDay:false,cal:x.cal||'',calName:'',loc:x.loc||'',recId:x.id,recDay:k,eventId:x.pid||'',feed:x.feed||'',cat:x.cat||''});
  });
  return out.sort(function(a,b){return (+a.begin)-(+b.begin)});
}
/* the one calendar new events go into: his pick if it still exists, else his own writable
   primary calendar, else the first writable one. Chosen once, not every time. */
/* the phone-calendar reads live in src/data/phonecal.ts */
var PHONECAL = PHONECALX.phoneCal({ get CAL(){ return CAL }, calNative:calNative, get ui(){ return ui }, calCells:calCells, calMs:calMs, evReconcile:evReconcile, render:render, get goals(){ return goals }, ptimes:ptimes, PR:PR, WRD:WRD });
function calTarget(){ return PHONECAL.calTarget() }
function calEnsure(){ return PHONECAL.calEnsure() }
function calAsk(){ return PHONECAL.calAsk() }
function calUpStart(){ return PHONECAL.calUpStart() }
function calUpPush(){ return PHONECAL.calUpPush() }
function calOwnTimes(k){ return PHONECAL.calOwnTimes(k) }
/* ---------- what the home-screen calendar card reads ----------
   The card has to read what the calendar page reads, and it must never say "no appointments"
   just because the app has not looked at the phone's calendar yet. So the app reads the next
   two weeks when it starts, not only when the calendar tab is opened, and records why the list
   could be empty: no permission, still reading, or a read that failed. */
/* one push once the answer is in, so the card stops saying "reading" as soon as it can */
/* the calendar page and appointment sheet live in src/screens/calendar.ts */
var CALPAGE = CALPAGE_X.calendarPage({ get CAL(){ return CAL }, MONTHS:MONTHS, WDS:WDS, calAll:calAll, calCells:calCells, calEnsure:calEnsure, get calEvUI(){ return calEvUI }, set calEvUI(v){ calEvUI=v }, calLabel:calLabel, calMeta:calMeta, calNative:calNative, calOwnTimes:calOwnTimes, calTarget:calTarget, calTime:calTime, dayNum:dayNum, daysIn:daysIn, esc:esc, evKey:evKey, evRec:evRec, feedLabel:feedLabel, feeds:feeds, examsLabel:function(){ var n=exams().length; return n? (n+' امتحانات'):'' }, gid:gid, key:key, longDate:longDate, monthOf:monthOf, p2:p2, pf:pf, todayKey:todayKey, get ui(){ return ui } });
function calView(){ return CALPAGE.calView() }
function calEvClose(){ return CALPAGE.calEvClose() }
function calEvFind(a){ return CALPAGE.calEvFind(a) }
function calEvOpen(a,dur?){ return CALPAGE.calEvOpen(a,dur) }
/* tapping an event opens it prefilled: saving changes that appointment, deleting removes it.
   It may be a phone-calendar event, a record الإدارة keeps (web too), or both. */
var calEvUI=null;



/* ================= بحث في كل حاجة ================= */
/* the search views live in src/screens/search.ts */
var SEARCH = SEARCHX.search({ get days(){ return days }, esc:esc, get goals(){ return goals }, longDate:longDate, get moms(){ return moms }, get ui(){ return ui } });
function sqNorm(...a:any[]){ return (SEARCH.sqNorm as any)(...a) }
function searchHits(...a:any[]){ return (SEARCH.searchHits as any)(...a) }
function searchBody(...a:any[]){ return (SEARCH.searchBody as any)(...a) }
function searchView(){ return SEARCH.searchView() }
document.addEventListener('input',function(e){
  var t=(e.target as any);
  if(t&&t.id==='sq'){ ui.sq=t.value; var r=gid('sres'); if(r) r.innerHTML=searchBody(t.value) }
});
