/* ---------- render ---------- */
var view=gid('view');
var pillInit=false;
function movePill(){
  var ap=gid('app'); if(ap) ap.classList.toggle('sub',!!ui.page); if(ap) ap.classList.toggle('sec',ui.tab==='review'||ui.tab==='goals'||ui.tab==='where'||ui.tab==='camp'||ui.tab==='conn'||ui.tab==='sync'||ui.tab==='habsx'||ui.tab==='spend'||ui.tab==='moments'||ui.tab==='fun'||ui.tab==='cal'||ui.tab==='settings'||ui.tab==='study'||ui.tab==='search');
  var b=document.querySelector('.tabs button[aria-selected="true"]'), p=gid('pill');
  if(p) p.style.opacity=b?1:0;
  Array.prototype.forEach.call(document.querySelectorAll('#menuP button'),function(x){x.setAttribute('aria-current',String(x.getAttribute('data-arg')===ui.tab||x.getAttribute('data-act')==='go'+ui.tab))});
  if(!b||!p) return;
  if(!pillInit){p.style.transition='none'; p.style.left=(b as any).offsetLeft+'px'; p.style.width=(b as any).offsetWidth+'px'; void (p as any).offsetWidth; p.style.transition=''; pillInit=true}
  else{p.style.left=(b as any).offsetLeft+'px'; p.style.width=(b as any).offsetWidth+'px'}
}
window.addEventListener('resize',function(){var p=gid('pill'); if(p){p.style.transition='none'; pillInit=false; movePill(); void p.offsetWidth; p.style.transition=''}});
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){var p=gid('pill'); if(p){p.style.transition='none'; pillInit=false; movePill(); void p.offsetWidth; p.style.transition=''}});
function render(){
  try{ if(window.yawmiWidgetPush) window.yawmiWidgetPush(); }catch(e){}
  navTrack();
  view.classList.remove('swap');
  var keep=[];
  Array.prototype.forEach.call(view.querySelectorAll('input[id],textarea[id],select[id]'),function(el){
    if(el.type==='file') return;
    keep.push({id:el.id,v:el.value,f:document.activeElement===el,s:el.selectionStart,e:el.selectionEnd});
  });
  var scrollY=window.scrollY;
  var html=ui.page==='feeds'?feedsView():ui.tab==='day'?dayView():ui.tab==='month'?monthView():ui.tab==='review'?reviewView():ui.tab==='where'?whereView():ui.tab==='camp'?campView():ui.tab==='conn'?connView():ui.tab==='sync'?syncView():ui.tab==='habsx'?habsxView():(ui.tab==='spend'||ui.tab==='moments'||ui.tab==='fun')?dayView():ui.tab==='cal'?calView():ui.tab==='study'?studyView():ui.tab==='search'?searchView():ui.tab==='settings'?settingsView():goalsView();
  view.innerHTML=html;
  try{ view.setAttribute('data-tab',ui.tab) }catch(e){}
  keep.forEach(function(o){
    var el=gid(o.id); if(!el) return;
    if(el.type!=='checkbox'&&!el.hasAttribute('data-goal')) el.value=o.v;
    if(el.hasAttribute('data-goal')&&o.f) el.value=o.v;
    if(o.f){el.focus(); try{el.setSelectionRange(o.s,o.e)}catch(e){}}
  });
  if(window.scrollY!==scrollY) window.scrollTo(0,scrollY);
  Array.prototype.forEach.call(document.querySelectorAll('.tabs button'),function(b){
    b.setAttribute('aria-selected',b.getAttribute('data-arg')===ui.tab);
  });
  movePill();
  try{themeLbl()}catch(e){}
  try{initScrollers()}catch(e){}
  try{if(window.YawmiMap) YawmiMap.autoMount()}catch(e){}
  if(ui.tab==='settings') setTimeout(function(){ try{alarmPaint()}catch(e){} },60);
}
var viewAnim=null;
function fadeIn(ms,dir){
  if(!view.animate||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)) return;
  if(viewAnim) viewAnim.cancel();
  var rtl=true; try{rtl=getComputedStyle(document.body).direction==='rtl'}catch(e){}
  /* RTL: a page coming forward slides in from the left; going back it comes from the right */
  var s=(dir<0?-1:1)*(rtl?-1:1)*18;
  viewAnim=view.animate([{opacity:0,transform:'translateX('+s+'px)'},{opacity:1,transform:'none'}],{duration:ms,easing:'cubic-bezier(.2,.7,.2,1)'});
}
function swap(){fadeIn(260,1)}
function swapBack(){fadeIn(220,-1)}
function swapLite(){fadeIn(200,1)}
var softT=null;
function soft(){
  view.classList.add('soft'); clearTimeout(softT);
  softT=setTimeout(function(){view.classList.remove('soft')},260);
}
function setTab(t){
  ui.tab=t; ui.page=null; ui.eMom=false; ui.momBig=null; try{ if(location.hash!=='#'+t) history.replaceState(null,'','#'+t) }catch(e){}
  var mp=gid('menuP'); if(mp){mp.hidden=true; gid('menuB').setAttribute('aria-expanded','false')}
  render(); window.scrollTo(0,0); swap();
}

/* ---------- in-app back stack ----------
   Android's back gesture must walk back through the app, not leave it. Every distinct
   (tab, page, sub-tab, day) state is recorded as render() runs, so no action has to
   remember to register itself. window.yawmiBack() is what the shell calls. */
var navHist=[], navCur=null, navCurSig='';
function navSnap(){return {t:ui.tab,p:ui.page||null,s:ui.dsub||null,k:ui.dayKey}}
function navSig(o){return [o.t,o.p||'',o.s||'',o.k||''].join('|')}
function navTrack(){
  var cur=navSnap(), sig=navSig(cur);
  if(navCur===null){navCur=cur; navCurSig=sig; return}
  if(sig!==navCurSig){
    navHist.push(navCur); if(navHist.length>60) navHist.shift(); navCur=cur; navCurSig=sig;
    /* in a browser this is what makes the back button walk the app instead of leaving the site */
    try{ history.pushState({y:navHist.length},'','#'+cur.t) }catch(e){}
  }
}
/* step back one recorded state; true when there was something to go back to */
function navRestore(){
  if(!navHist.length) return false;
  var prev=navHist.pop();
  ui.tab=prev.t; ui.page=prev.p; ui.dsub=prev.s; ui.dayKey=prev.k;
  navCur=prev; navCurSig=navSig(prev);
  try{ if(location.hash!=='#'+prev.t) history.replaceState(null,'','#'+prev.t) }catch(e){}
  render(); window.scrollTo(0,0); swapBack();
  return true;
}
function closeMenu(){
  var mp=gid('menuP');
  if(!mp||mp.hidden) return false;
  mp.hidden=true; var mb=gid('menuB'); if(mb) mb.setAttribute('aria-expanded','false');
  return true;
}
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
function alarmTxt(t){ if(!t) return ''; var d=new Date(t), n=new Date(), h=d.getHours(), m=d.getMinutes();
  var tm=(h%12||12)+':'+(m<10?'0'+m:m)+(h<12?' ص':' م');
  var sameDay=d.toDateString()===n.toDateString();
  if(sameDay) return tm;
  var y=new Date(n.getTime()-86400000);
  if(d.toDateString()===y.toDateString()) return 'امبارح '+tm;
  return d.getDate()+'/'+(d.getMonth()+1)+' '+tm; }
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
