/* the day toggles live in src/screens/actions-day.ts */
var CAMP_ACTIONS = CAMPX.campActions({ campInfo:campInfo, campProg:campProg, campSum:campSum, cmSave:cmSave, commit:commit, get days(){ return days }, dr:dr, gid:gid, get goals(){ return goals }, habLv:habLv, hfCap:hfCap, numval:numval, queue:queue, render:render, toast:toast, todayKey:todayKey, get ui(){ return ui }, uid:uid, val:val });
var DAY_ACTIONS = DAYX.actionsFor({ editDay:editDay, commit:commit, todayKey:todayKey, get ui(){ return ui } });
var CAL_ACTIONS = CALACT.calActions({
  get ui(){ return ui }, CAL:CAL, render:render, monthOf:monthOf, todayKey:todayKey,
  calAsk:calAsk, calNative:calNative, val:val, gid:gid, toast:toast, parse:parse,
  calTarget:calTarget, calPickSave:calPickSave, evSave:evSave, key:key, uid:uid,
  apptNotify:apptNotify, setTab:setTab, get YawmiCal(){ return window.YawmiCal }
});
/* ---------- actions ---------- */
function val(id){var el=gid(id) as HTMLInputElement; return el?el.value:''}
var A_={
};
Object.assign(A_, CAL_ACTIONS);
var RIDE_ACTIONS = RIDEACT.rideActions({
  st:st, TRIP:TRIP, get ui(){ return ui }, get days(){ return days },
  commit:commit, toast:toast, tripSave:tripSave, tripWatch:tripWatch, tripEnd:tripEnd,
  tripZeroWhy:tripZeroWhy, tripStop:tripStop, finishRide:finishRide, numval:numval,
  gid:gid, val:val, rideCheck:function(km,mins){ return rideCheck(km,mins) },
  editDay:function(k){ return storeEdit(k) }, uid:uid, r2:r2, hrs:hrs, num:num, speed:speed,
  hm:hm, longDate:longDate, undoDay:undoDay,
  get YawmiMap(){ return window.YawmiMap }, get YawmiTrip(){ return window.YawmiTrip }
});
Object.assign(A_, RIDE_ACTIONS);
var LIST_ACTIONS = LISTACT.listActions({
  get days(){ return days },
  addDays:addDays,
  carryMove:carryMove,
  commit:commit,
  editDay:editDay,
  gid:gid,
  glowC:glowC,
  get goals(){ return goals },
  p2:p2,
  toast:toast,
  todayKey:todayKey,
  get ui(){ return ui },
  uid:uid,
  undoDay:undoDay,
  val:val
});
Object.assign(A_, LIST_ACTIONS);
var SPEND_ACTIONS = SPENDACT.spendActions({
  commit:commit,
  editDay:editDay,
  gid:gid,
  num:num,
  numval:numval,
  p2:p2,
  r2:r2,
  render:render,
  toast:toast,
  get ui(){ return ui },
  uid:uid,
  undoDay:undoDay,
  val:val
});
Object.assign(A_, SPEND_ACTIONS);
var NAV_ACTIONS = NAVACT.navActions({
  A_:A_,
  SHARE_SEC:SHARE_SEC,
  addDays:addDays,
  gid:gid,
  render:render,
  setTab:setTab,
  shareClose:shareClose,
  shareDraw:shareDraw,
  shareGo:shareGo,
  shareOpen:shareOpen,
  themeLbl:themeLbl,
  todayKey:todayKey,
  get ui(){ return ui },
  weekStart:weekStart
});
Object.assign(A_, NAV_ACTIONS);
var STUDY_ACTIONS = STUDYACT.studyActions({
  A_:A_,
  STV:STV,
  commit:commit,
  dpPaint:dpPaint,
  fileDel:fileDel,
  gid:gid,
  p2:p2,
  stEdit:stEdit,
  stFileRec:stFileRec,
  stFilesOf:stFilesOf,
  stSub:stSub,
  get stUI(){ return stUI }, set stUI(v){ stUI=v },
  studyData:studyData,
  stvClose:stvClose,
  stvOpen:stvOpen,
  stvPage:stvPage,
  toast:toast,
  uid:uid
});
Object.assign(A_, STUDY_ACTIONS);
var SLEEP_ACTIONS = SLEEPACT.sleepActions({
  commit:commit,
  editDay:editDay,
  openSleep:openSleep,
  parse:parse,
  toast:toast,
  todayKey:todayKey,
  get ui(){ return ui },
  uid:uid,
  undoDay:undoDay,
  val:val
});
Object.assign(A_, SLEEP_ACTIONS);
var CALEV_ACTIONS = CALEVACT.calEvActions({
  CAL:CAL, get days(){ return days },
  apptNotify:apptNotify,
  calEvClose:calEvClose,
  calEvOpen:calEvOpen,
  calEvUI:calEvUI,
  evDrop:evDrop,
  evSave:evSave,
  key:key,
  parse:parse,
  render:render,
  toast:toast,
  get ui(){ return ui },
  val:val
});
Object.assign(A_, CALEV_ACTIONS);
var MOMENTS_ACTIONS = MOMACT.momentsActions({
  commitMom:commitMom,
  delAsset:delAsset,
  gid:gid,
  imgDel:imgDel,
  imgGet:imgGet,
  imgPut:imgPut,
  p2:p2,
  pumpUp:pumpUp,
  render:render,
  swap:swap,
  toast:toast,
  get ui(){ return ui },
  uid:uid,
  get upQ(){ return upQ },
  val:val,
  get moms(){ return moms },
  get gone(){ return gone }
});
Object.assign(A_, MOMENTS_ACTIONS);
var SETTINGS_ACTIONS = SETACT.settingsActions({
  collectPhotos:collectPhotos,
  commit:commit,
  firebase:firebase,
  flushAll:flushAll,
  gid:gid,
  get goals(){ return goals },
  location:location,
  pending:pending,
  setStatus:setStatus,
  get st(){ return st },
  toast:toast,
  todayKey:todayKey,
  uid:uid,
  val:val,
  get moms(){ return moms },
  get days(){ return days }
});
Object.assign(A_, SETTINGS_ACTIONS);
var FEEDS_ACTIONS = FEEDACT.feedsActions({
  feedById:feedById,
  feedDrop:feedDrop,
  feedRefresh:feedRefresh,
  render:render,
  toast:toast,
  val:val
});
Object.assign(A_, FEEDS_ACTIONS);
var WIRD_ACTIONS = WIRDACT.wirdActions({
  commit:commit,
  get goals(){ return goals },
  render:render,
  toast:toast,
  todayKey:todayKey,
  get ui(){ return ui },
  val:val,
  weekStart:weekStart
});
Object.assign(A_, WIRD_ACTIONS);
var PERIOD_ACTIONS = PERACT.periodActions({
  commit:commit,
  get goals(){ return goals },
  p2:p2,
  render:render,
  setTab:setTab,
  swap:swap,
  toast:toast,
  todayKey:todayKey,
  get ui(){ return ui }
});
Object.assign(A_, PERIOD_ACTIONS);
var SHEET_ACTIONS = SHEETACT.sheetActions({
  commit:commit,
  edClose:edClose,
  edOpen:edOpen,
  edState:function(){ return edState() },
  editDay:editDay,
  get goals(){ return goals },
  num:num,
  numval:numval,
  r2:r2,
  render:render,
  setTab:setTab,
  swap:swap,
  toast:toast,
  todayKey:todayKey,
  get ui(){ return ui },
  uid:uid,
  undoDay:undoDay,
  val:val
});
Object.assign(A_, SHEET_ACTIONS);
var CMD_ACTIONS = CMDACT.cmdActions({
  cmdClear:cmdClear,
  cmdClose:cmdClose,
  cmdDrawLearn:cmdDrawLearn,
  cmdGearToggle:cmdGearToggle,
  cmdHourClear:cmdHourClear,
  cmdHourDel:cmdHourDel,
  cmdLearnDel:cmdLearnDel,
  cmdLearnSave:cmdLearnSave,
  cmdOpen:cmdOpen,
  cmdRunPlan:cmdRunPlan,
  cmdSend:cmdSend,
  cmdVoice:cmdVoice,
  render:render,
  swap:swap,
  toast:toast,
  get ui(){ return ui }
});
Object.assign(A_, CMD_ACTIONS);


Object.keys(DAY_ACTIONS).forEach(function(k){ A_[k]=DAY_ACTIONS[k] });
Object.keys(CAMP_ACTIONS).forEach(function(k){ A_[k]=CAMP_ACTIONS[k] });
function importBackup(txt){
  var o; try{o=JSON.parse(txt)}catch(e){toast('\u0627\u0644\u0645\u0644\u0641 \u0645\u0634 \u0646\u0633\u062e\u0629 \u0635\u0627\u0644\u062d\u0629'); return}
  if(!o||typeof o!=='object'||o.app!=='yawmi'||!o.days||typeof o.days!=='object'){toast('\u0627\u0644\u0645\u0644\u0641 \u0645\u0634 \u0646\u0633\u062e\u0629 \u0645\u0646 \u064a\u0648\u0645\u064a'); return}
  var nd=0, nm=0, ng=0;
  Object.keys(o.days).forEach(function(k){
    if(typeof k!=='string'||k.length>12) return;
    var b=norm(o.days[k]), l=days[k];
    if(!l||b.u>l.u){days[k]=b; ver[k]=(ver[k]||0)+1; dirty[k]=true; queue(k); nd++}
  });
  if(o.goals&&typeof o.goals==='object'&&(+o.goals.u||0)>(goals.u||0)){goals=Object.assign({pray:5,taskRate:80},o.goals); ver.goals=(ver.goals||0)+1; dirty.goals=true; queue('goals'); ng=1}
  if(o.moments&&typeof o.moments==='object') Object.keys(o.moments).forEach(function(i){
    var b=normMom(o.moments[i],i), l=moms[b.id];
    if(!l||b.u>l.u){var ph=o.photos&&o.photos[b.id]; if(typeof ph==='string'&&ph.indexOf('data:image/')===0){imgPut(b.id,ph); if(!(l&&l.aid===b.aid)){b.aid=null; upQ.push(b.id)}}
    moms[b.id]=b; delete gone[b.id]; var mk='m:'+b.id; pumpUp(); ver[mk]=(ver[mk]||0)+1; dirty[mk]=true; queue(mk); nm++}
  });
  saveLocal(); render();
  toast(nd||nm||ng?('\u0627\u062a\u0633\u062a\u0648\u0631\u062f '+nd+' \u064a\u0648\u0645 \u0648 '+nm+' \u0644\u062d\u0638\u0629'):'\u0645\u0641\u064a\u0634 \u062c\u062f\u064a\u062f \u0641\u064a \u0627\u0644\u0646\u0633\u062e\u0629');
}
document.addEventListener('change',function(e){
  var f=(e.target as any);
  if(f&&f.id==='impF'&&f.files&&f.files[0]){
    var fr=new FileReader();
    fr.onerror=function(){toast('\u062a\u0639\u0630\u0651\u0631\u062a \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0645\u0644\u0641')};
    fr.onload=function(){importBackup(String(fr.result))};
    fr.readAsText(f.files[0]); f.value='';
  }
});
var DELS={deltask:1,delnote:1,delbike:1,delspend:1,delmom:1,delglow:1};
document.addEventListener('click',function(e){
  var t=tgt(e).closest('[data-act]');
  if(t&&DELS[t.getAttribute('data-act')]&&!t.classList.contains('arm')){
    t.classList.add('arm'); t.setAttribute('data-old',t.textContent); t.textContent='احذف';
    setTimeout(function(){if(t.classList.contains('arm')){t.classList.remove('arm'); t.textContent=t.getAttribute('data-old')||'\u00d7'}},3000);
    return;
  }
  if(t){var f=A_[t.getAttribute('data-act')]; if(f){try{f(t.getAttribute('data-arg'),t)}catch(err){toast('حصلت مشكلة، حاول تاني'); try{render()}catch(x){}}} return}
  var st=tgt(e).closest('[data-step]');
  if(st){var sw=st.closest('.pcw'); if(sw){var sc=CH[sw.getAttribute('data-ch')]; if(sc){var ni=(ui.cs[sw.getAttribute('data-ch')]||0)+(+st.getAttribute('data-step')); if(ni>=0&&ni<sc.items.length){pickBar(sw,ni); revealBar(sw,ni)}}} return}
  var pk=tgt(e).closest('[data-pick]');
  if(pk){var pw=pk.closest('.pcw'); if(pw){var pi=+pk.getAttribute('data-pick'); pickBar(pw,pi); revealBar(pw,pi)} return}
});
function revealBar(w,i){
  var sc=w.querySelector('.pcs'), c=CH[w.getAttribute('data-ch')]; if(!sc||!c) return;
  var max=sc.scrollWidth-sc.clientWidth; if(max<=2) return;
  var x=c.W-c.pr-c.slot*(i+0.5), l=x-sc.scrollLeft, m=c.slot*1.5, t=null;
  if(l<m) t=x-m; else if(l>sc.clientWidth-m) t=x-(sc.clientWidth-m);
  if(t===null) return;
  t=Math.max(0,Math.min(max,t));
  if(Math.abs(t-sc.scrollLeft)<1) return;
  sc.scrollTo({left:t,behavior:'smooth'});
}
function initScrollers(){
  Array.prototype.forEach.call(document.querySelectorAll('.pcs'),function(sc){
    var id=sc.getAttribute('data-sc'), w=sc.closest('.pcw'), sl=w&&w.querySelector('.pc-sl'), c=CH[id]; if(!sl||!c) return;
    var max=sc.scrollWidth-sc.clientWidth;
    if(max<=2){sl.style.display='none'; return}
    var sel=ui.cs[id]!=null?ui.cs[id]:0;
    sc.scrollLeft=Math.max(0,Math.min(max,c.W-c.pr-c.slot*(sel+0.5)-sc.clientWidth/2));
    sl.style.setProperty('--tw',Math.max(40,Math.round(sl.clientWidth*sc.clientWidth/sc.scrollWidth))+'px');
    function sync(){sl.value=Math.round(sc.scrollLeft/max*1000)}
    w._sync=sync; sync(); var sd=false; sl.addEventListener('pointerdown',function(){sd=true}); sl.addEventListener('pointerup',function(){sd=false}); sl.addEventListener('pointercancel',function(){sd=false}); sc.addEventListener('scroll',function(){if(!sd) sync()});
    sl.addEventListener('input',function(){sc.scrollLeft=sl.value/1000*max});
  });
}
(function(){
  var d=null;
  document.addEventListener('pointerdown',function(e){var svg=tgt(e).closest&&tgt(e).closest('.pcw svg'); if(!svg) return; var w=svg.closest('.pcw'), id=w.getAttribute('data-ch'); d={svg:svg,w:w,id:id,x:e.clientX,i:ui.cs[id]||0,moved:false,pid:e.pointerId}});
  document.addEventListener('pointermove',function(e){
    if(!d) return; var c=CH[d.id]; if(!c) return; var dx=e.clientX-d.x;
    if(!d.moved){if(Math.abs(dx)<6) return; d.moved=true; try{d.svg.setPointerCapture(d.pid)}catch(x){}}
    var r=d.svg.getBoundingClientRect(), vdx=dx/r.width*c.W, i=d.i-Math.round(vdx/c.slot);
    i=Math.max(0,Math.min(c.items.length-1,i)); pickBar(d.w,i); revealBar(d.w,i);
  });
  function end(){if(d&&d.moved) window._pcMoved=Date.now(); d=null}
  document.addEventListener('pointerup',end); document.addEventListener('pointercancel',end);
  document.addEventListener('click',function(e){if(Date.now()-(window._pcMoved||0)<350&&tgt(e).closest&&tgt(e).closest('.pcw svg')){e.stopPropagation(); e.preventDefault()}},true);
})();
function initScrollersOld(){
  Array.prototype.forEach.call(document.querySelectorAll('.pcs'),function(sc){
    var id=sc.getAttribute('data-sc'), w=sc.closest('.pcw'), sl=w&&w.querySelector('.pc-sl'), c=CH[id]; if(!sl||!c) return;
    var max=sc.scrollWidth-sc.clientWidth;
    if(max<=2){sl.style.display='none'; return}
    var sel=ui.cs[id]!=null?ui.cs[id]:0;
    sc.scrollLeft=Math.max(0,Math.min(max,c.W-c.pr-c.slot*(sel+0.5)-sc.clientWidth/2));
    sl.style.setProperty('--tw',Math.max(40,Math.round(sl.clientWidth*sc.clientWidth/sc.scrollWidth))+'px');
    sl.value=Math.round(sc.scrollLeft/max*1000);
    var lock=false;
    var snapT=null;
    sc.addEventListener('scroll',function(){
      if(!lock) sl.value=Math.round(sc.scrollLeft/max*1000);
      var i=Math.floor((c.W-c.pr-(sc.scrollLeft+sc.clientWidth/2))/c.slot); i=Math.max(0,Math.min(c.items.length-1,i));
      pickBar(w,i);
      clearTimeout(snapT);
      snapT=setTimeout(function(){
        if(lock) return;
        var tx=Math.max(0,Math.min(max,c.W-c.pr-c.slot*(i+0.5)-sc.clientWidth/2));
        if(Math.abs(tx-sc.scrollLeft)>1) sc.scrollTo({left:tx,behavior:'smooth'});
      },140);
    });
    sl.addEventListener('input',function(){lock=true; sc.scrollLeft=sl.value/1000*max; requestAnimationFrame(function(){lock=false})});
  });
}
document.addEventListener('mousedown',function(e){
  var b=tgt(e).closest&&tgt(e).closest('[data-act="saveride"],[data-act="addtask"],[data-act="addnote"]');
  if(b) e.preventDefault();
});
document.addEventListener('keydown',function(e){
  var ta=tgt(e).tagName==='TEXTAREA';
  if(e.key==='Enter'&&(ta?(e.ctrlKey||e.metaKey):!e.shiftKey)){
    var a=tgt(e).getAttribute&&tgt(e).getAttribute('data-enter');
    if(a&&A_[a]){e.preventDefault(); try{A_[a]()}catch(err){toast('حصلت مشكلة، حاول تاني')}}
  }
});
document.addEventListener('change',function(e){
  var el=(e.target as any); if(!el||(el.id!=='momImg'&&el.id!=='momCam')) return;
  var f=el.files&&el.files[0]; try{el.value=''}catch(x){}
  if(!f) return;
  readImg2(f,function(r){ if(!r){toast('مقدرتش أقرأ الصورة'); return} ui.momImg=r.t; ui.momFull=r.f; ui.momFullOf=r.t; render() });
});
function growMom(){var t=gid('momTx'); if(!t) return; t.style.height='auto'; t.style.height=Math.min(t.scrollHeight+2,260)+'px'}
document.addEventListener('input',function(e){var t=(e.target as any); if(!t) return; if(t.id==='wrW') ui.wrW=t.value; else if(t.id==='wrN') ui.wrN=t.value; if(t.id==='momTx') growMom(); else if(t.id==='tkTx'||t.id==='ntTx'){t.style.height='auto'; t.style.height=Math.min(t.scrollHeight+2,160)+'px'}});
document.addEventListener('change',function(e){var t=(e.target as any); if(t&&t.id==='cmRt'&&goals.camp){goals.camp.r=t.value||null; commit('goals')}});
/* the calendar he picks is remembered, so the list stops coming back */
document.addEventListener('change',function(e){
  var t=(e.target as any); if(!t||t.id!=='caC'||!t.value) return;
  calPickSave(t.value); ui.calPick=false; render();
});
/* wird / adhkar reminder time: save into goals.wr, sync settings, then re-sync the worker reminder list */
document.addEventListener('change',function(e){
  var t=(e.target as any); if(!t||!t.getAttribute||t.getAttribute('data-wr')===null) return;
  var key=t.getAttribute('data-wr'), v=String(t.value||'').trim();
  if(!goals.wr||typeof goals.wr!=='object') goals.wr={};
  if(/^\d{1,2}:\d{2}$/.test(v)) goals.wr[key]=remPad(v); else delete goals.wr[key];
  goals.u=Date.now(); saveLocal(); queue('goals'); syncRem();
  if(t.classList) t.classList.toggle('has',!!goals.wr[key]);
});
var goalTimer=null;
document.addEventListener('input',function(e){
  var g=tgt(e).getAttribute&&tgt(e).getAttribute('data-goal'); if(!g) return;
  var v=parseFloat(digits(tgt(e).value)); if(!(v>0)) return;
  var cap=(g==='pray')?5:100; if(v>cap){v=cap; tgt(e).value=v; toast('أعلى قيمة '+cap+(g==='pray'?'':'%'))} setGoal(g,v); render();
  clearTimeout(goalTimer); goalTimer=setTimeout(function(){ver.goals=(ver.goals||0)+1; dirty.goals=true; queue('goals')},500);
});
var rz=null;
window.addEventListener('resize',function(){clearTimeout(rz); rz=setTimeout(function(){if(ui.tab==='review') render()},150)});
window.addEventListener('hashchange',function(){
  var h=location.hash.slice(1); if(['day','month','review','goals'].indexOf(h)>=0&&h!==ui.tab){ui.tab=h; render()}
});

/* ---------- tap haptics + swipe the photo viewer away ---------- */
document.addEventListener('pointerdown',function(e){var b=tgt(e).closest&&tgt(e).closest('button,[data-act]'); if(b&&!b.disabled) hap(6)},{passive:true});
(function(){
  var y0=null, dy=0;
  function lbEls(): any {var lb=document.querySelector('.lightbox'); return lb?[lb,lb.querySelector('img')]:null}
  document.addEventListener('touchstart',function(e){y0=(tgt(e).closest&&tgt(e).closest('.lightbox')&&e.touches.length===1)?e.touches[0].clientY:null; dy=0},{passive:true});
  document.addEventListener('touchmove',function(e){
    if(y0==null) return; var l=lbEls(); if(!l) return; dy=e.touches[0].clientY-y0;
    if(l[1]) l[1].style.transform='translateY('+dy+'px)';
    l[0].style.background='rgba(0,0,0,'+(0.9*(1-Math.min(1,Math.abs(dy)/400)))+')';
  },{passive:true});
  document.addEventListener('touchend',function(){
    if(y0==null) return; y0=null; var l=lbEls();
    if(Math.abs(dy)>100){(A_ as any).momclose()}
    else if(l){if(l[1]) l[1].style.transform=''; l[0].style.background=''}
    dy=0;
  });
})();
/* ---------- midnight rollover + ride check ---------- */
var lastToday=todayKey();
function rollover(){
  var nk=todayKey(); if(nk===lastToday) return;
  var old=lastToday; lastToday=nk;
  if(ui.dayKey===old) ui.dayKey=nk;
  if(ui.eAnchor===old) ui.eAnchor=nk;
  if(ui.gAnchor===old) ui.gAnchor=nk;
  var n=new Date();
  if(ui.mY===+old.slice(0,4)&&ui.mM===monthOf(old)){ui.mY=n.getFullYear(); ui.mM=n.getMonth()}
  var tl=gid('todayLabel'); if(tl) tl.textContent=WD[wIdx(nk)]+' '+n.getDate()+' '+MONTHS[n.getMonth()];
  render();
}
document.addEventListener('visibilitychange',function(){if(!document.hidden) rollover()});
window.addEventListener('focus',rollover);
setInterval(rollover,30000);
document.addEventListener('click',function(e){var m=gid('menuP'); if(m&&!m.hidden&&!tgt(e).closest('.mwrap')){m.hidden=true; gid('menuB').setAttribute('aria-expanded','false')}});
setInterval(function(){var e=gid('nxP'); if(e){var h=nextP(ui.dayKey,ptimes(ui.dayKey)); if(h) e.outerHTML=h}},20000);
function rideCheck(km,mins){
  if(km>500) return 'المسافة كبيرة أوي (أكتر من 500 كم)، راجعها';
  if(mins>1440) return 'الوقت أكتر من 24 ساعة، راجعه';
  if(mins>0&&km/(mins/60)>80) return 'السرعة مش منطقية ('+num(km/(mins/60))+' كم/س)، راجع المسافة أو الوقت';
  return '';
}
(function(){var t=document.querySelector('.top') as any; if(!t) return; function f(){document.documentElement.style.setProperty('--topH',t.offsetHeight+'px')} f(); if(window.ResizeObserver) new ResizeObserver(f).observe(t); window.addEventListener('resize',f)})();
function themeLbl(){var e=gid('themeL'); if(!e||!window.__yawmiTheme) return; var m=window.__yawmiTheme(); e.textContent=m==='light'?'فاتح':m==='dark'?'غامق':'تلقائي'}
/* the drawer's version line on the web; inside the app native.js fills it from the installed APK */
function addVerLine(){
  var menu=gid('menuP'); if(!menu) return;
  var d=menu.querySelector('[data-yawmi-version]');
  if(!d){ d=document.createElement('div'); d.className='verline'; d.setAttribute('data-yawmi-version','1'); menu.appendChild(d) }
  if(d.getAttribute('data-native')==='1'||d.textContent) return;
  d.textContent='الإصدار '+APP_VER.name;
}
/* ---------- native (Android app) hook: read-only view of what the shell needs ---------- */
window.YawmiApp={remItems:remItems,ptimes:ptimes,getDay:getDay,addDays:addDays,todayKey:todayKey,hhmm:hhmm,remPad:remPad,remPassed:remPassed,PR:PR,WRD:WRD,goals:function(){return goals},days:function(){return days},st:function(){return st},cal:function(){return CAL},bikeStats:bikeStats,agg:agg,weekStart:weekStart,prayN:prayN,rideW:rideW,startRide:function(){(A_ as any).startride()},wgo:function(a){return (A_ as any).wgo(a)},openEv:evOpenById};
document.addEventListener('change',function(e){
  var el=(e.target as any);
  if(!el||el.id!=='fFile'||!el.files||!el.files.length) return;
  var file=el.files[0], fr=new FileReader();
  fr.onload=function(){ feedAddFromText(String(fr.result||''),(file.name||'').replace(/\.ics$/i,'')||'ملف مستورد') };
  fr.onerror=function(){ toast('مقدرتش أقرا الملف') };
  fr.readAsText(file);
});
/* ================= أوامر يومي: شريط بيفهم الكلام وينفذه =================
   كله على الجهاز: مفيش سيرفر ولا مفتاح ولا نت. القارئ هنا بيحوّل الجملة المصرية
   لخطة (أو أكتر)، والمنفّذ بيعملها في بيانات يومي نفسها. */
/* >>> cmd-core */
var CMDPEND = null, CMDLAST = null, CMDSLEARN = null, CMDNOTE = null, CMDSENT = '', CMDASK = null;

/* ---------- الجمل اللي اتعلمها من تصحيحه ----------
   أول مرة بيسأل سؤال واحد وبياخد الرد، فبيحفظ الجملة + الرد عشان المرة الجاية
   ينفذها على طول. المحفوظ هو الرد بس (بالليل / 20:00 / 50)، مش تاريخ ثابت،
   فلو قلتها بكرة تتحسب من بكرة. */
var CMDLEARN = {};
try { CMDLEARN = JSON.parse(localStorage.getItem('yawmi.cmdlearn') || '{}') || {} } catch (e) { CMDLEARN = {} }
/* وقفنا نحفظ نص جمله. المحفوظ القديم لسه مقروء عشان لو حب يمسحه، بس مفيش
   حاجة جديدة بتتحفظ: الفهم من المخ في كل مرة، ومش بنخزّن كلامه. */
var CMDLEARN_ON = false;
/* the normaliser and the learned sentences live in src/data/learn.ts */
var LEARN_DEPS:any = {
  get learn(){ return CMDLEARN }, set learn(v){ CMDLEARN = v },
  get on(){ return CMDLEARN_ON }
};
function cmdNorm(s){ return LRN.cmdNorm(s) }
function cmdLearnGet(s){ return LRN.cmdLearnGet(LEARN_DEPS,s) }
function cmdLearnList(){ return LRN.cmdLearnList(LEARN_DEPS) }

function cmdLearnSave(){ try { localStorage.setItem('yawmi.cmdlearn', JSON.stringify(CMDLEARN)) } catch (e) {} }

function cmdLearnSet(s, kind, value, label){
  if (!CMDLEARN_ON) return;
  var key = cmdNorm(s);
  if (!key || !kind || value == null || value === '') return;
  CMDLEARN[key] = { kind: kind, value: String(value), label: String(label || value), t: Date.now(), raw: String(s) };
  var keys = Object.keys(CMDLEARN);
  if (keys.length > 120) {
    keys.sort(function (a, b) { return (CMDLEARN[a].t || 0) - (CMDLEARN[b].t || 0) });
    delete CMDLEARN[keys[0]];
  }
  cmdLearnSave();
}
function cmdLearnDel(key){ if (CMDLEARN[key]) { delete CMDLEARN[key]; cmdLearnSave() } }

function cmdHas(s, words){ return new RegExp('(^|\\s)(?:' + words + ')(?=\\s|$)').test(s) }
