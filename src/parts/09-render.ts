/* ---------- render ---------- */
/* the app-usage page: how long each app was on screen, read from Android's own log
   through the YawmiUsage plugin. It needs the special Usage access permission, which
   only he can switch on, so the page explains that and opens the screen for him. */
var USAGEV = USAGEVIEWX.usageView({ esc:esc, gid:gid, toast:toast, window:window });
function usageView(){ return USAGEV.usageView() }
function usagePaint(){ return USAGEV.paint() }
/* ---------- الإدارة العليا ----------
   العادات وGlow up والمعسكر بقوا شاشة واحدة تحت بعض، بدل تلات تابات في الشريط.
   كل قسم بيفضل بنفس شغله بالظبط؛ اللي اتغيّر إنهم اتجمّعوا في تاب واحد. */
function adminView(){
  return '<div class="asec">'+habsxView()+'</div>'+
         '<hr class="asep">'+
         '<div class="asec">'+goalsView()+'</div>'+
         '<hr class="asep">'+
         '<div class="asec">'+campView()+'</div>';
}
var view=gid('view');
var pillInit=false;
var RENDERX = RENDERX_M.renderer({
  alarmPaint:alarmPaint,
  campView:campView,
  connView:connView,
  dayView:dayView,
  document:document,
  examsView:examsView,
  feedsView:feedsView,
  gid:gid,
  goalsView:goalsView,
  habLeft:function(vis){
    if(!vis) HABLOCK.lockNow();
    /* تاب العادات بس: منع الاسكرين شوت وهو واقف عليه. في الأبك بيتحط على النافذة
       وقت التشغيل ويشال أول ما يخرج؛ على الويب مفيش YawmiShot فالسطر بيسيب. */
    try{ var SHOT=(window as any).YawmiShot; if(typeof SHOT==='function') SHOT(!!vis) }catch(e){}
  },
  adminView:adminView,
  habsxView:habsxView,
  initScrollers:initScrollers,
  monthView:monthView,
  get navCur(){ return navCur }, set navCur(v){ navCur = v },
  get navCurSig(){ return navCurSig }, set navCurSig(v){ navCurSig = v },
  get navHist(){ return navHist }, set navHist(v){ navHist = v },
  get pillInit(){ return pillInit }, set pillInit(v){ pillInit = v },
  reviewView:reviewView,
  searchView:searchView,
  settingsView:settingsView,
  get softT(){ return softT }, set softT(v){ softT = v },
  get ui(){ return ui },
  view:view,
  get viewAnim(){ return viewAnim }, set viewAnim(v){ viewAnim = v },
  whereView:whereView,
  window:window,
  calView:calView,
  syncView:syncView,
  usageView:usageView,
  usagePaint:usagePaint
});
function movePill(...a:any[]){ return (RENDERX.movePill as any)(...a) }
function render(...a:any[]){ return (RENDERX.render as any)(...a) }
function fadeIn(...a:any[]){ return (RENDERX.fadeIn as any)(...a) }
function swap(...a:any[]){ return (RENDERX.swap as any)(...a) }
function swapBack(...a:any[]){ return (RENDERX.swapBack as any)(...a) }
function swapLite(...a:any[]){ return (RENDERX.swapLite as any)(...a) }
function soft(...a:any[]){ return (RENDERX.soft as any)(...a) }
function setTab(...a:any[]){ return (RENDERX.setTab as any)(...a) }
/* the habits lock closes itself again after the app has been in the background a while */
HABLOCK.onReturn(function(){ try{ if(ui.tab==='habsx'||ui.tab==='admin'||(ui.tab==='day'&&(ui.dsub||'pray')==='habits'&&!ui.page)) render() }catch(e){} });
function navSnap(...a:any[]){ return (RENDERX.navSnap as any)(...a) }
function navSig(...a:any[]){ return (RENDERX.navSig as any)(...a) }
function navTrack(...a:any[]){ return (RENDERX.navTrack as any)(...a) }
function navRestore(...a:any[]){ return (RENDERX.navRestore as any)(...a) }
function closeMenu(...a:any[]){ return (RENDERX.closeMenu as any)(...a) }
function alarmTxt(...a:any[]){ return (RENDERX.alarmTxt as any)(...a) }

window.addEventListener('resize',function(){var p=gid('pill'); if(p){p.style.transition='none'; pillInit=false; movePill(); void p.offsetWidth; p.style.transition=''}});
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){var p=gid('pill'); if(p){p.style.transition='none'; pillInit=false; movePill(); void p.offsetWidth; p.style.transition=''}});
var viewAnim=null;
var softT=null;

/* ---------- in-app back stack ----------
   The native bridge and browser Back both dismiss the top visible layer first,
   then restore one recorded (tab, page, sub-tab, day) state. */
var navHist=[], navCur=null, navCurSig='';
function backLayer(): (() => void) | null {
  if(gid('shareSheet')) return shareClose;
  if(gid('cmdPage')) return cmdClose;
  // Both edit sheets use the same z-index, so the last one in the DOM is on top.
  var sheets=document.querySelectorAll('#calBox,#edBox');
  if(sheets.length) return sheets[sheets.length-1].id==='calBox' ? calEvClose : edClose;
  if(view.querySelector('.lightbox')) return function(){(A_ as any).momclose()};
  var menu=gid('menuP');
  if(menu&&!menu.hidden) return closeMenu;
  if(ui.tab==='review'&&ui.eMom) return function(){(A_ as any).emback()};
  if(ui.tkMenu&&view.querySelector('[data-act="tkmenu"][aria-expanded="true"]')) return function(){ui.tkMenu=null; render()};
  if(ui.wrOpen&&gid('wrW')) return function(){(A_ as any).wrcancel()};
  if(ui.tab==='cal'&&CAL.add&&gid('caT')) return function(){CAL.add=false; ui.calPick=false; render()};
  if(ui.tab==='exams'&&ui.xAdd) return function(){(A_ as any).xaddclose()};
  return null;
}
function backAtHome(){return ui.tab==='day'&&!ui.page&&(ui.dsub||'pray')==='pray'&&ui.dayKey===todayKey()}
function backOneStep(){
  var close=backLayer();
  if(close){close(); return true}
  if(navRestore()) return true;
  // There may be no previous snapshot on a deep link or when the date changed at midnight.
  if(!backAtHome()){
    navCur=null; ui.dsub='pray'; ui.dayKey=todayKey(); setTab('day'); return true;
  }
  return false;
}

/* Keep one same-document Back entry whenever the app can step back. The UI stack,
   not the browser, owns the individual screens/sheets: this also handles sheets
   dismissed by X, by saving, or by a command that opens another tab. */
var backEntryKey='yawmiBackEntry';
var backOnGuard=history.state?.[backEntryKey]==='guard', backDroppingGuard=false;
function syncBackEntry(){
  if(backDroppingGuard) return;
  var needed=!!(backLayer()||navHist.length||!backAtHome());
  try{
    if(needed===backOnGuard) return;
    if(needed){
      history.replaceState({...history.state,[backEntryKey]:'base'},'');
      history.pushState({...history.state,[backEntryKey]:'guard'},'');
      backOnGuard=true;
    }else{
      backDroppingGuard=true;
      history.back();
    }
  }catch(e){backDroppingGuard=false}
}
window.addEventListener('popstate',function(e){
  var wasGuard=backOnGuard, cleanup=backDroppingGuard;
  backOnGuard=e.state?.[backEntryKey]==='guard';
  backDroppingGuard=false;
  if(wasGuard&&e.state?.[backEntryKey]==='base'&&!cleanup) backOneStep();
  syncBackEntry();
});
/* The wrapper asks synchronously whether Android may leave. */
window.yawmiBack=function(){
  var used=backOneStep();
  syncBackEntry();
  return used;
};
// Observe only the roots that mount/remove sheets, repaint the view, or toggle the menu.
// The same observer catches button-driven changes and async closes after save/send.
var backObserver=new MutationObserver(syncBackEntry);
backObserver.observe(document.body,{childList:true});
backObserver.observe(view,{childList:true});
backObserver.observe(gid('menuP'),{attributes:true,attributeFilter:['hidden']});

/* ---------- the alarm card in settings: what the phone has actually armed ---------- */
function alarmPaint(){
  var b=gid('alarmBody'); if(!b) return;
  if(!window.yawmiAlarmState){ b.textContent='المنبه شغال في تطبيق الأندرويد بس'; return }
  window.yawmiAlarmState().then(function(st){
    var el=gid('alarmBody'); if(!el) return;
    if(!st){ el.textContent='مش قادر أقرأ حالة المنبه'; return }
    var out=[];
    out.push(st.armed? ('مسلّح: '+st.armed+' تنبيه'+(st.next? (' · أقربها '+alarmTxt(st.next)+(st.nextTitle? ' — '+st.nextTitle : '')):'')) : 'مفيش ولا تنبيه مسلّح دلوقتي');
    out.push(st.fullScreen? 'الشاشة الكاملة: مسموحة' : 'الشاشة الكاملة: مقفولة، افتح الإعدادات وفعّلها');
    out.push(st.exact? 'التنبيه في الميعاد بالظبط: مسموح' : 'التنبيه في الميعاد بالظبط: مش مسموح');
    if(st.lastFire) out.push('آخر تنبيه اتضرب: '+alarmTxt(st.lastFire)+(st.lastTitle? ' — '+st.lastTitle : ''));
    el.textContent=out.join(' · ');
  }).catch(function(){});
}
window.yawmiAlarmPaint=alarmPaint;
