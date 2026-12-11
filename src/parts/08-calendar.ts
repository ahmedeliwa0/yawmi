/* ---------- التقويم: the phone's own calendar (inside the APK) + يومي's own times ---------- */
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
/* Events added in the app are also kept in يومي's own day record, next to the tasks, so they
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
/* A change made on the web touches only يومي's record. The next time the app opens it brings the
   phone calendar in line with that record (or removes the phone event the web deleted), so both
   surfaces show the same appointment. */
/* كل موعد في يومي بينبّه في ميعاده بالظبط. الجدولة نفسها بتحصل مع كل حفظ، لأن commit بينده
   syncRem، فالتعديل والحذف بيتبعوا الموعد من غير أي خطوة زيادة. اللي هنا هو السؤال: أول موعد
   بيسأل عن إذن الإشعارات والمنبّه الدقيق بدل ما التنبيه يفشل في السكوت. */
/* من التنبيه للموعد: يفتح يوم الموعد في التقويم، وبعده ورقة الموعد نفسه */

/* ================= استيراد تقويم =================
   Moodle (وأي حد تاني) بيصدّر تقويمه كملف ics. الصفحة بتاخد رابط أو ملف أو نص ملزوق،
   بتقرا الـVEVENT وتخليهم مواعيد في يومي نفسها — بنفس الشكل اللي التقويم بيعرضه، وبنفس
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
/* مواعيد المصدر بتتحفظ كسجلات يومي نفسها، فبتظهر في التقويم وبتنبّه زي أي موعد */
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
function feedsView(){
  var fs=feeds(), h='<div class="pgh"><button class="btn sm" data-act="pageback">› رجوع</button><b>استيراد تقويم</b></div>';
  h+='<div class="pg" style="--pc:var(--accent)">';
  h+='<div class="card"><b style="font-size:15px">رابط تقويم</b>'+
    '<div class="muted" style="font-size:13px;margin:6px 0 10px">من Moodle: التقويم › تصدير › «كل المواعيد»، وخد الرابط اللي فيه authtoken. الرابط بيفضل يتحدّث لوحده.</div>'+
    '<input type="url" id="fUrl" dir="ltr" placeholder="https://lms.example.edu/calendar/export_execute.php?..." autocomplete="off">'+
    '<button class="btn primary" data-act="feedadd" style="width:100%;margin-top:10px">استورد من الرابط</button></div>';
  h+='<div class="card"><b style="font-size:15px">ملف .ics</b>'+
    '<input type="file" id="fFile" accept=".ics,text/calendar,text/plain" aria-label="ملف التقويم" style="margin-top:10px;width:100%">'+
    '<div class="field-label" style="margin-top:12px">أو الزق محتوى الملف</div>'+
    '<textarea id="fTxt" rows="3" dir="ltr" placeholder="BEGIN:VCALENDAR ..." style="margin-top:6px;font-size:12px"></textarea>'+
    '<button class="btn" data-act="feedpaste" style="width:100%;margin-top:8px">استورد اللي مكتوب</button></div>';
  if(fs.length){
    h+='<div class="card"><b style="font-size:15px">التقاويم المستوردة</b>';
    fs.forEach(function(f){
      var st=f.at?('آخر تحديث '+agoTxt(f.at)):'لسه ما اتحدّثش';
      if(f.empty) st+=' · آخر مرة رجعت فاضية';
      if(f.err) st+=' · '+f.err;
      h+='<div style="border-top:1px solid var(--line);padding-top:12px;margin-top:12px">'+
        '<div class="row" style="justify-content:space-between;align-items:baseline"><b>'+esc(f.name||'تقويم')+'</b><small class="num muted">'+((+f.n||0)+' موعد')+'</small></div>'+
        '<div class="muted" style="font-size:12px;margin-top:4px">'+esc(st)+'</div>'+
        '<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm" data-act="feedrefresh" data-arg="'+esc(f.id)+'">حدّث</button>'+
        '<button class="btn sm" data-act="feeddel" data-arg="'+esc(f.id)+'" style="color:var(--danger)">احذفه ومعه مواعيده</button></div></div>';
    });
    h+='</div>';
  }else{
    h+='<div class="card"><div class="empty">مفيش تقويم مستورد لسه.</div></div>';
  }
  h+='<div class="card"><div class="muted" style="font-size:12px">مواعيد المستورد بتتحدّث من المصدر كل ما تفتح التطبيق، وأي تعديل عليها في يومي بيرجع زي ما هو في المصدر. حذف التقويم بيشيل مواعيده كلها مرة واحدة.</div></div>';
  h+='</div>';
  return h;
}
/* the day's list: the phone's own events plus the ones يومي recorded, minus any that are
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
var CALPAGE = CALPAGE_X.calendarPage({ get CAL(){ return CAL }, MONTHS:MONTHS, WDS:WDS, calAll:calAll, calCells:calCells, calEnsure:calEnsure, get calEvUI(){ return calEvUI }, set calEvUI(v){ calEvUI=v }, calLabel:calLabel, calMeta:calMeta, calNative:calNative, calOwnTimes:calOwnTimes, calTarget:calTarget, calTime:calTime, dayNum:dayNum, daysIn:daysIn, esc:esc, evKey:evKey, evRec:evRec, feedLabel:feedLabel, feeds:feeds, gid:gid, key:key, longDate:longDate, monthOf:monthOf, p2:p2, pf:pf, todayKey:todayKey, get ui(){ return ui } });
function calView(){ return CALPAGE.calView() }
function calEvClose(){ return CALPAGE.calEvClose() }
function calEvFind(a){ return CALPAGE.calEvFind(a) }
function calEvOpen(a,dur?){ return CALPAGE.calEvOpen(a,dur) }
/* tapping an event opens it prefilled: saving changes that appointment, deleting removes it.
   It may be a phone-calendar event, a record يومي keeps (web too), or both. */
var calEvUI=null;

/* ================= الدراسة: المواد وملفاتها وأيام الامتحانات =================
   المواد وسجلات الملفات بتتحفظ جوه goals.study، فبتركب نفس مستند Firestore بتاع
   باقي التطبيق وبتظهر على كل أجهزته. ملفات الـPDF نفسها لأ: بتتحفظ في IndexedDB
   على الجهاز اللي اترفعت منه (نفس قاعدة بيانات صور اللحظات)، لأن مستند Firestore
   سقفه 1 ميجا وكتاب مادة أكبر من كده بكتير. يعني القايمة في كل حتة، والملف في
   المكان اللي رفعته منه. */
var STUDY_SEED=LS+'.study.seed';
function studyData(){
  if(!goals.study||typeof goals.study!=='object') goals.study={};
  var s=goals.study;
  if(!Array.isArray(s.subs)) s.subs=[];
  if(!Array.isArray(s.files)) s.files=[];
  s.subs=s.subs.filter(function(x){return x&&x.id}).map(function(x){return {id:String(x.id),name:String(x.name||'مادة'),exam:/^\d{4}-\d{2}-\d{2}$/.test(String(x.exam||''))?x.exam:'',note:String(x.note||'')}});
  s.files=s.files.filter(function(x){return x&&x.id&&x.sub}).map(function(x){return {id:String(x.id),sub:String(x.sub),name:String(x.name||'ملف'),size:+x.size||0,added:+x.added||0}});
  return s;
}
function stSub(id){return studyData().subs.filter(function(x){return x.id===String(id)})[0]||null}
function stFileRec(id){return studyData().files.filter(function(x){return x.id===String(id)})[0]||null}
function stFilesOf(sub){return studyData().files.filter(function(x){return x.sub===String(sub)}).sort(function(a,b){return b.added-a.added})}
function stLeft(k){ if(!k) return null; return Math.round((parse(k)-parse(todayKey()))/864e5) }
function stDays(n){
  if(n===1) return 'يوم واحد';
  if(n===2) return 'يومين';
  if(n>=3&&n<=10) return n+' أيام';
  return n+' يوم';
}
function stLeftTxt(n){
  if(n===null) return 'من غير يوم';
  if(n===0) return 'النهارده';
  if(n===1) return 'بكرة';
  if(n===2) return 'بعد بكرة';
  if(n>0) return 'باقي '+stDays(n);
  if(n===-1) return 'كان امبارح';
  return 'عدّى من '+stDays(Math.abs(n));
}
/* the badge already says PDF, so the row shows the name without the extension */
function stDisp(n){ return String(n||'').replace(/\.pdf$/i,'') }
function stSorted(){
  return studyData().subs.slice().sort(function(a,b){
    if(!a.exam&&!b.exam) return a.name<b.name?-1:1;
    if(!a.exam) return 1;
    if(!b.exam) return -1;
    return a.exam<b.exam?-1:a.exam>b.exam?1:0;
  });
}
function stNearest(){
  var tk=todayKey(), best=null;
  stSorted().forEach(function(s){ if(!s.exam||s.exam<tk) return; if(!best||s.exam<best.exam) best=s });
  return best;
}
function stSize(n){
  if(!n) return '';
  if(n<1048576) return Math.max(1,Math.round(n/1024))+' كيلو';
  return (Math.round(n/1048576*10)/10)+' ميجا';
}
/* مواد الفرقة الأولى وأيام امتحانها من جدول العملي والشفوي اللي بعته يوم 6 ديسمبر.
   بتتحط مرة واحدة، ويقدر يغيّر اسمها أو تاريخها أو يشيلها. */
function stSeed(){
  try{ if(localStorage.getItem(STUDY_SEED)) return }catch(e){}
  var s=studyData();
  if(s.subs.length){ try{localStorage.setItem(STUDY_SEED,'1')}catch(e){} return }
  s.subs=[
    {id:uid(),name:'فيزياء ١',exam:'2026-12-12',note:'عملي وشفوي · 12:15 م'},
    {id:uid(),name:'أخلاق مهنية',exam:'2026-12-14',note:'11:15 ص'},
    {id:uid(),name:'تجارة إلكترونية',exam:'2026-12-15',note:'10:15 ص'},
    {id:uid(),name:'إنجليزي',exam:'2026-12-16',note:'1:15 م'},
    {id:uid(),name:'مقدمة في علوم الحاسب',exam:'2026-12-19',note:'حسب لجنة الامتحان · 9:30–1:30'},
    {id:uid(),name:'رياضة',exam:'',note:'التحريري يبدأ 26 ديسمبر'}
  ];
  try{localStorage.setItem(STUDY_SEED,'1')}catch(e){}
  goals.u=Date.now(); saveLocal(); queue('goals');
}

/* الملفات نفسها: مخزن 'pdf' جوه نفس قاعدة بيانات الصور */
function idbPdf(mode,fn){
  return idb().then(function(db){return new Promise(function(ok,no){
    var tx=db.transaction('pdf',mode), q=fn(tx.objectStore('pdf'));
    tx.oncomplete=function(){ok(q&&q.result)}; tx.onerror=tx.onabort=function(){no(tx.error)};
  })});
}
function filePut(id,b){return idbPdf('readwrite',function(s){return s.put(b,id)})}
function fileGet(id){return idbPdf('readonly',function(s){return s.get(id)}).catch(function(){return null})}
function fileDel(id){return idbPdf('readwrite',function(s){return s.delete(id)}).catch(function(){})}

/* قراءة الـPDF: pdf.js بيتحمّل أول مرة يفتح ملف بس، فمش بيتقل التطبيق */
var pdfP=null, STV={doc:null,page:1,pages:0,id:''};
function pdfLib(){
  if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if(pdfP) return pdfP;
  pdfP=new Promise(function(ok,no){
    var s=document.createElement('script'); s.src='pdf.min.js';
    s.onload=function(){ try{ window.pdfjsLib.GlobalWorkerOptions.workerSrc='pdf.worker.min.js' }catch(e){}; ok(window.pdfjsLib) };
    s.onerror=function(){ pdfP=null; no(new Error('no-lib')) };
    document.head.appendChild(s);
  });
  return pdfP;
}
function stvClose(){ var b=gid('stView'); if(b&&b.parentNode) b.parentNode.removeChild(b); STV={doc:null,page:1,pages:0,id:''} }
function stvPage(p){
  if(!STV.doc) return;
  p=Math.max(1,Math.min(STV.pages,p)); STV.page=p;
  var body=gid('stvB'), lab=gid('stvN');
  if(lab) lab.textContent=p+' / '+STV.pages;
  if(!body) return;
  STV.doc.getPage(p).then(function(pg){
    var w=Math.max(120,(body.clientWidth||320)-20), vp=pg.getViewport({scale:1}), dpr=Math.min(2,window.devicePixelRatio||1);
    var sc=Math.max(0.2,w/vp.width)*dpr, v=pg.getViewport({scale:sc}), c=document.createElement('canvas');
    c.width=Math.round(v.width); c.height=Math.round(v.height);
    pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise.then(function(){
      var im=document.createElement('img'); im.className='stv-pg'; im.alt='';
      im.src=c.toDataURL('image/png');
      im.style.width=Math.round(v.width/dpr)+'px';
      body.innerHTML=''; body.appendChild(im);
      c.width=0; c.height=0;
    }).catch(function(){});
  }).catch(function(){ body.innerHTML='<div class="stv-msg">مش قادر أعرض الصفحة دي.</div>' });
}
function stvOpen(id){
  var f=stFileRec(id); if(!f) return;
  var box=document.createElement('div'); box.id='stView'; box.className='stv';
  box.innerHTML='<div class="stv-top"><button class="x" data-act="stclose" aria-label="اقفل">×</button><b>'+esc(stDisp(f.name))+'</b><span class="num" id="stvN" dir="ltr">…</span></div>'+
    '<div class="stv-body" id="stvB"><div class="stv-msg">بجهّز الملف…</div></div>'+
    '<div class="stv-foot"><button class="btn sm" data-act="stprev">‹ اللي قبله</button><a class="btn sm" id="stvDl" download="'+esc(f.name)+'">نزّله</a><button class="btn sm" data-act="stnext">اللي بعده ›</button></div>';
  document.body.appendChild(box);
  var body=gid('stvB');
  Promise.all([fileGet(id),pdfLib()]).then(function(r){
    var blob=r[0], lib=r[1];
    if(!blob){ body.innerHTML='<div class="stv-msg">الملف نفسه مش على الجهاز ده.<br>القايمة بتتزامن مع أجهزتك، والملف بيتحفظ على الجهاز اللي رفعته منه.<br>ارفع نفس الملف تاني من المادة.</div>'; return }
    var url=URL.createObjectURL(blob), dl=gid('stvDl'); if(dl) dl.href=url;
    return blob.arrayBuffer().then(function(buf){ return lib.getDocument({data:buf}).promise }).then(function(doc){
      STV.doc=doc; STV.pages=doc.numPages; STV.id=id; stvPage(1);
    });
  }).catch(function(){ body.innerHTML='<div class="stv-msg">مش قادر أفتح الملف ده.</div>' });
}
function stUpload(input,subId){
  var f=input.files&&input.files[0]; if(!f) return;
  if(!/pdf$/i.test(f.name)&&f.type!=='application/pdf'){ toast('الملف لازم يكون PDF'); input.value=''; return }
  if(f.size>83886080){ toast('الملف أكبر من ٨٠ ميجا'); input.value=''; return }
  var id=uid();
  filePut(id,f).then(function(){
    studyData().files.push({id:id,sub:String(subId),name:f.name,size:f.size,added:Date.now()});
    commit('goals'); toast('اتضاف: '+f.name);
  }).catch(function(){ toast('مش قادر أحفظ الملف على الجهاز') });
  input.value='';
}

/* شيت تعديل المادة */
var stUI=null;
function stEdit(id){
  var s=id?stSub(id):null;
  stUI={id:id||'',name:s?s.name:'',exam:(s&&s.exam)||'',note:(s&&s.note)||'',ym:(s&&s.exam?s.exam.slice(0,7):todayKey().slice(0,7)),pick:false};
  stEditDraw();
}
/* one month of tappable days; picking a day never raises the keyboard */
function stCalHtml(){
  var u=stUI, ym=u.ym||todayKey().slice(0,7), y=+ym.slice(0,4), m=+ym.slice(5,7)-1;
  var lead=wIdx(y+'-'+p2(m+1)+'-01'), n=daysIn(y,m), tk=todayKey(), h='';
  h+='<div class="h"><button type="button" class="btn ghost sm" data-act="dpPrev" aria-label="الشهر اللي قبله">›</button><b>'+MONTHS[m]+' '+y+'</b><button type="button" class="btn ghost sm" data-act="dpNext" aria-label="الشهر اللي بعده">‹</button></div><div class="g">';
  ['سبت','أحد','اثن','ثلا','أرب','خمي','جمع'].forEach(function(w){h+='<span class="wd">'+w+'</span>'});
  for(var i=0;i<lead;i++) h+='<span></span>';
  for(var d=1;d<=n;d++){
    var k=y+'-'+p2(m+1)+'-'+p2(d);
    h+='<button type="button" class="d'+(k===u.exam?' on':'')+(k===tk?' today':'')+'" data-act="dpPick" data-arg="'+k+'" aria-label="'+longDate(k)+'">'+d+'</button>';
  }
  h+='</div>'+(u.exam?'<div class="foot"><button type="button" class="btn ghost sm" data-act="dpClear">امسح اليوم</button></div>':'');
  return h;
}
function dpPaint(){
  var u=stUI; if(!u) return;
  var b=gid('stE');
  if(b) b.innerHTML='<b>'+(u.exam?longDate(u.exam):'اختار اليوم')+'</b><span>'+(u.exam?u.exam:'من غير يوم')+'</span>';
  var c=gid('stCal');
  if(c) c.innerHTML=u.pick?('<div class="dpcal">'+stCalHtml()+'</div>'):'';
}
function stEditDraw(){
  var old=gid('stBox'); if(old&&old.parentNode) old.parentNode.removeChild(old);
  var u=stUI; if(!u) return;
  var box=document.createElement('div'); box.id='stBox'; box.className='edb';
  box.innerHTML='<div class="sh" role="dialog" aria-label="مادة">'+
    '<h3>'+(u.id?'تعديل المادة':'مادة جديدة')+'</h3>'+
    '<div class="bd">'+
      '<div><label class="field-label" for="stN">اسم المادة</label><input type="text" id="stN" value="'+esc(u.name)+'" placeholder="مثال: فيزياء ١" autocomplete="off"></div>'+
      '<div><span class="field-label">يوم الامتحان</span>'+
        '<button type="button" class="dp" id="stE" data-act="dpOpen"><b>—</b><span></span></button>'+
        '<div id="stCal"></div></div>'+
      '<div><label class="field-label" for="stM">ملاحظة (اختياري)</label><input type="text" id="stM" value="'+esc(u.note)+'" placeholder="الوقت أو اللجنة"></div>'+
    '</div>'+
    '<div class="acts"><button class="btn primary" data-act="stsave">حفظ</button><button class="btn" data-act="stcancel">إلغاء</button>'+(u.id?'<button class="btn" data-act="stdelsub" style="color:var(--danger)">احذف</button>':'')+'</div></div>';
  document.body.appendChild(box);
  dpPaint();
}

function studyView(){
  stSeed();
  var subs=stSorted(), near=stNearest(), h='';
  h+='<div class="pgh"><b>الدراسة</b><button class="btn sm" data-act="stnewsub">+ مادة</button></div>';
  if(near){
    var nn=stLeft(near.exam), nf=stFilesOf(near.id).length;
    h+='<div class="card stband"><div class="stband-h"><span class="tag">أقرب امتحان</span><b class="num">'+stLeftTxt(nn)+'</b></div>'+
      '<div class="stband-n">'+esc(near.name)+'</div>'+
      '<div class="stband-m">'+longDate(near.exam)+(near.note?' · '+esc(near.note):'')+(nf?' · '+nf+' ملف':' · مفيش ملفات')+'</div></div>';
  }
  if(!subs.length){
    h+='<div class="card"><div class="muted" style="font-size:14px;line-height:1.6">ابدأ بمادة واحدة: اسمها ويوم امتحانها، وبعد كده ارفع ملفاتها.</div>'+
      '<button class="btn primary" data-act="stnewsub" style="width:100%;margin-top:12px">+ مادة جديدة</button></div>';
  }
  subs.forEach(function(s){
    var fs=stFilesOf(s.id), n=stLeft(s.exam);
    h+='<div class="card stsub"><div class="stsub-h"><div style="min-width:0"><b>'+esc(s.name)+'</b>'+
      '<span class="stsub-m'+(n!==null&&n>=0&&n<=3?' soon':'')+'">'+(s.exam?longDate(s.exam)+' · '+stLeftTxt(n):'من غير يوم امتحان')+(s.note?' · '+esc(s.note):'')+'</span></div>'+
      '<span class="stbadge num">'+(fs.length?fs.length+' ملف':'فاضي')+'</span></div>';
    if(fs.length){
      h+='<ul class="list stfiles">'+fs.map(function(f){
        return '<li><span class="pdfi">PDF</span><button class="tx" data-act="stopen" data-arg="'+f.id+'" style="background:none;border:0;padding:0;text-align:right;color:inherit;font:inherit;flex:1;min-width:0"><b>'+esc(stDisp(f.name))+'</b><small>'+(stSize(f.size)||'ملف')+'</small></button><button class="x" data-act="stdel" data-arg="'+f.id+'" aria-label="احذف الملف">×</button></li>';
      }).join('')+'</ul>';
    }
    h+='<div class="row" style="gap:8px;margin-top:'+(fs.length?'8px':'12px')+'"><button class="btn sm" data-act="stpick" data-arg="'+s.id+'">+ ارفع PDF</button>'+
      '<button class="btn ghost sm" data-act="stedit" data-arg="'+s.id+'">تعديل</button></div>'+
      '<input class="stfile" type="file" accept="application/pdf,.pdf" id="stf-'+s.id+'"></div>';
  });
  h+='<div class="muted" style="font-size:11.5px;line-height:1.6;padding:2px 4px">الملفات محفوظة على الجهاز اللي رفعتها منه. المواد وأيام الامتحانات وقايمة الملفات بتتزامن مع كل أجهزتك.</div>';
  return h;
}

/* ================= بحث في كل حاجة ================= */
function sqNorm(s){
  return String(s||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
}
function searchHits(q){
  var nq=sqNorm(q); if(nq.length<2) return [];
  var out=[], add=function(k,kind,txt,extra?,act?,arg?){ out.push({k:k||'',kind:kind,txt:String(txt||''),extra:extra||'',act:act||'sjump',arg:arg===undefined?(k||''):arg}) };
  var hit=function(s){ return sqNorm(s).indexOf(nq)>=0 };
  Object.keys(days).forEach(function(k){
    var d=days[k]; if(!d) return;
    (d.tasks||[]).forEach(function(t){ if(hit(t.t)) add(k,'مهمة',t.t,t.d?'خلصت':'مفتوحة') });
    (d.notes||[]).forEach(function(x){ if(hit(x.t)) add(k,'ملاحظة',x.t,x.at||'') });
    (d.evs||[]).forEach(function(e){ if(hit(e.t)) add(k,'موعد',e.t,'') });
    (d.expenses||[]).forEach(function(x){ if(hit(x.n)||hit(x.c)) add(k,'مصروف',(x.n||x.c||''),x.a?String(x.a):'') });
    (d.ev||[]).forEach(function(x){ if(hit(x.txt)) add(k,'تسجيل',x.txt,'') });
  });
  Object.keys(moms).forEach(function(id){ var m=moms[id]; if(hit(m.t)) add(m.k,'لحظة',m.t,m.at||'') });
  (goals.g||[]).forEach(function(x){ if(hit(x.t)) add('','هدف',x.t,'','sggoals','') });
  (goals.habs||[]).forEach(function(x){ if(hit(x.t)) add('','عادة',x.t,'','sggoals','') });
  var sd=studyData();
  sd.subs.forEach(function(s){ if(hit(s.name)) add('','مادة',s.name,s.exam?longDate(s.exam):'','sgstudy','') });
  sd.files.forEach(function(f){ if(hit(f.name)) add('','ملف',f.name,stSize(f.size),'sgstudy','') });
  return out.sort(function(a,b){ return (b.k||'')<(a.k||'')?-1:(b.k||'')>(a.k||'')?1:0 }).slice(0,80);
}
function searchBody(q){
  if(sqNorm(q).length<2) return '<div class="card srlist"><div class="srnote">اكتب حرفين على الأقل. البحث بيلف على كل المهام والملاحظات والمواعيد والمصروفات واللحظات والمواد، من أول يوم لآخر يوم.</div></div>';
  var hits=searchHits(q);
  if(!hits.length) return '<div class="card srlist"><div class="srnote">مفيش حاجة فيها «'+esc(q)+'».</div></div>';
  var h='<div class="card srlist">'+hits.map(function(x){
    return '<button class="srhit" data-act="'+x.act+'" data-arg="'+esc(x.arg)+'"><span class="srkind">'+x.kind+'</span><span class="st">'+esc(x.txt)+'</span><span class="sd num">'+(x.k?longDate(x.k):esc(x.extra))+'</span></button>';
  }).join('')+'</div>';
  h+='<div class="muted" style="font-size:11.5px;padding:2px 4px">'+hits.length+' نتيجة</div>';
  return h;
}
function searchView(){
  var q=ui.sq||'';
  return '<div class="pgh"><b>بحث</b></div>'+
    '<div class="card"><div class="sqbox"><span class="si"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></span>'+
    '<input type="search" id="sq" value="'+esc(q)+'" placeholder="مهمة، ملاحظة، موعد، ملف…" autocomplete="off" enterkeyhint="search"></div></div>'+
    '<div id="sres">'+searchBody(q)+'</div>';
}
document.addEventListener('change',function(e){
  var t:any=(e.target as any);
  if(t&&t.classList&&t.classList.contains('stfile')) stUpload(t,String(t.id||'').replace(/^stf-/,''));
});
document.addEventListener('input',function(e){
  var t=(e.target as any);
  if(t&&t.id==='sq'){ ui.sq=t.value; var r=gid('sres'); if(r) r.innerHTML=searchBody(t.value) }
});
