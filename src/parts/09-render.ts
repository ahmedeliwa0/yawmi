/* ---------- render ---------- */
/* the app-usage page: how long each app was on screen, read from Android's own log
   through the YawmiUsage plugin. It needs the special Usage access permission, which
   only he can switch on, so the page explains that and opens the screen for him. */
var USAGEV = USAGEVIEWX.usageView({ esc:esc, gid:gid, toast:toast, window:window });
function usageView(){ return USAGEV.usageView() }
function usagePaint(){ return USAGEV.paint() }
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
  themeLbl:themeLbl,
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
HABLOCK.onReturn(function(){ try{ if(ui.tab==='habsx'||(ui.tab==='day'&&(ui.dsub||'pray')==='habits'&&!ui.page)) render() }catch(e){} });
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
   Android's back gesture must walk back through the app, not leave it. Every distinct
   (tab, page, sub-tab, day) state is recorded as render() runs, so no action has to
   remember to register itself. window.yawmiBack() is what the shell calls. */
var navHist=[], navCur=null, navCurSig='';
/* step back one recorded state; true when there was something to go back to */
/* true = the app used the back press; false = nothing left to close, Android may leave the app */
window.yawmiBack=function(){
  try{
    if(closeMenu()) return true;
    if(ui.tkMenu){ui.tkMenu=null; render(); return true}
    if(ui.eMom){ui.eMom=false; ui.momBig=null; render(); return true}
    if(ui.wrOpen){ui.wrOpen=false; ui.wrW=ui.wrN=undefined; render(); return true}
    return navRestore();
  }catch(e){}
  return false;
};
/* browser back (and the phone's back gesture on the web) walks the same stack */
window.addEventListener('popstate',function(){ if(navHist.length) navRestore() });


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
