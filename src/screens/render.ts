/* The page render: building the current screen into the view, keeping the focused field, the fade transitions, the tab switch, the back stack, and the alarm card line. */
export interface RenderDeps {
  alarmPaint: any;
  campView: any;
  connView: any;
  dayView: any;
  examsView: any;
  feedsView: any;
  gid: any;
  goalsView: any;
  habLeft: any;
  habsxView: any;
  initScrollers: any;
  monthView: any;
  navCur: any;
  navCurSig: any;
  navHist: any;
  pillInit: any;
  reviewView: any;
  searchView: any;
  usageView: any;
  usagePaint: any;
  settingsView: any;
  softT: any;
  themeLbl: any;
  ui: any;
  view: any;
  viewAnim: any;
  whereView: any;
  syncView: any;
  calView: any;
}

export function renderer(D: RenderDeps) {
function movePill(){
  var ap=D.gid('app'); if(ap) ap.classList.toggle('sub',!!D.ui.page); if(ap) ap.classList.toggle('sec',D.ui.tab==='review'||D.ui.tab==='goals'||D.ui.tab==='where'||D.ui.tab==='camp'||D.ui.tab==='conn'||D.ui.tab==='sync'||D.ui.tab==='habsx'||D.ui.tab==='spend'||D.ui.tab==='moments'||D.ui.tab==='fun'||D.ui.tab==='cal'||D.ui.tab==='settings'||D.ui.tab==='usage'||D.ui.tab==='search'||D.ui.tab==='exams');
  var b=document.querySelector('.tabs button[aria-selected="true"]'), p=D.gid('pill');
  if(p) p.style.opacity=b?1:0;
  Array.prototype.forEach.call(document.querySelectorAll('#menuP button'),function(x){x.setAttribute('aria-current',String(x.getAttribute('data-arg')===D.ui.tab||x.getAttribute('data-act')==='go'+D.ui.tab))});
  if(!b||!p) return;
  if(!D.pillInit){p.style.transition='none'; p.style.left=(b as any).offsetLeft+'px'; p.style.width=(b as any).offsetWidth+'px'; void (p as any).offsetWidth; p.style.transition=''; D.pillInit=true}
  else{p.style.left=(b as any).offsetLeft+'px'; p.style.width=(b as any).offsetWidth+'px'}
}
function render(){
  try{ if(window.yawmiWidgetPush) window.yawmiWidgetPush(); }catch(e){}
  navTrack();
  D.view.classList.remove('swap');
  var keep=[];
  Array.prototype.forEach.call(D.view.querySelectorAll('input[id],textarea[id],select[id]'),function(el){
    if(el.type==='file') return;
    keep.push({id:el.id,v:el.value,f:document.activeElement===el,s:el.selectionStart,e:el.selectionEnd});
  });
  var scrollY=window.scrollY;
  var html=D.ui.page==='feeds'?D.feedsView():D.ui.tab==='day'?D.dayView():D.ui.tab==='month'?D.monthView():D.ui.tab==='review'?D.reviewView():D.ui.tab==='where'?D.whereView():D.ui.tab==='camp'?D.campView():D.ui.tab==='conn'?D.connView():D.ui.tab==='sync'?D.syncView():D.ui.tab==='habsx'?D.habsxView():(D.ui.tab==='spend'||D.ui.tab==='moments'||D.ui.tab==='fun')?D.dayView():D.ui.tab==='cal'?D.calView():D.ui.tab==='search'?D.searchView():D.ui.tab==='usage'?D.usageView():D.ui.tab==='settings'?D.settingsView():D.ui.tab==='exams'?D.examsView():D.goalsView();
  D.view.innerHTML=html;
  try{ D.view.setAttribute('data-tab',D.ui.tab) }catch(e){}
  keep.forEach(function(o){
    var el=D.gid(o.id); if(!el) return;
    if(el.type!=='checkbox'&&!el.hasAttribute('data-goal')) el.value=o.v;
    if(el.hasAttribute('data-goal')&&o.f) el.value=o.v;
    if(o.f){el.focus(); try{el.setSelectionRange(o.s,o.e)}catch(e){}}
  });
  if(window.scrollY!==scrollY) window.scrollTo(0,scrollY);
  Array.prototype.forEach.call(document.querySelectorAll('.tabs button'),function(b){
    b.setAttribute('aria-selected',b.getAttribute('data-arg')===D.ui.tab);
  });
  movePill();
  try{D.themeLbl()}catch(e){}
  try{D.initScrollers()}catch(e){}
  try{if(window.YawmiMap) YawmiMap.autoMount()}catch(e){}
  if(D.ui.tab==='settings') setTimeout(function(){ try{D.alarmPaint()}catch(e){} },60);
  if(D.ui.tab==='usage') setTimeout(function(){ try{D.usagePaint()}catch(e){} },60);
  /* the habits tab closes the moment he leaves it: no waiting for the background timer */
  try{ if(D.habLeft) D.habLeft(D.ui.tab==='habsx'||(D.ui.tab==='day'&&(D.ui.dsub||'pray')==='habits'&&!D.ui.page)) }catch(e){}
}
function fadeIn(ms,dir){
  if(!D.view.animate||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)) return;
  if(D.viewAnim) D.viewAnim.cancel();
  var rtl=true; try{rtl=getComputedStyle(document.body).direction==='rtl'}catch(e){}
  /* RTL: a page coming forward slides in from the left; going back it comes from the right */
  var s=(dir<0?-1:1)*(rtl?-1:1)*18;
  D.viewAnim=D.view.animate([{opacity:0,transform:'translateX('+s+'px)'},{opacity:1,transform:'none'}],{duration:ms,easing:'cubic-bezier(.2,.7,.2,1)'});
}
function swap(){fadeIn(260,1)}
function swapBack(){fadeIn(220,-1)}
function swapLite(){fadeIn(200,1)}
function soft(){
  D.view.classList.add('soft'); clearTimeout(D.softT);
  D.softT=setTimeout(function(){D.view.classList.remove('soft')},260);
}
function setTab(t){
  D.ui.tab=t; D.ui.page=null; D.ui.eMom=false; D.ui.momBig=null; try{ if(location.hash!=='#'+t) history.replaceState(null,'','#'+t) }catch(e){}
  var mp=D.gid('menuP'); if(mp){mp.hidden=true; D.gid('menuB').setAttribute('aria-expanded','false')}
  render(); window.scrollTo(0,0); swap();
}
function navSnap(){return {t:D.ui.tab,p:D.ui.page||null,s:D.ui.dsub||null,k:D.ui.dayKey}}
function navSig(o){return [o.t,o.p||'',o.s||'',o.k||''].join('|')}
function navTrack(){
  var cur=navSnap(), sig=navSig(cur);
  if(D.navCur===null){D.navCur=cur; D.navCurSig=sig; return}
  if(sig!==D.navCurSig){
    D.navHist.push(D.navCur); if(D.navHist.length>60) D.navHist.shift(); D.navCur=cur; D.navCurSig=sig;
    /* in a browser this is what makes the back button walk the app instead of leaving the site */
    try{ history.pushState({y:D.navHist.length},'','#'+cur.t) }catch(e){}
  }
}
function navRestore(){
  if(!D.navHist.length) return false;
  var prev=D.navHist.pop();
  D.ui.tab=prev.t; D.ui.page=prev.p; D.ui.dsub=prev.s; D.ui.dayKey=prev.k;
  D.navCur=prev; D.navCurSig=navSig(prev);
  try{ if(location.hash!=='#'+prev.t) history.replaceState(null,'','#'+prev.t) }catch(e){}
  render(); window.scrollTo(0,0); swapBack();
  return true;
}
function closeMenu(){
  var mp=D.gid('menuP');
  if(!mp||mp.hidden) return false;
  mp.hidden=true; var mb=D.gid('menuB'); if(mb) mb.setAttribute('aria-expanded','false');
  return true;
}
function alarmTxt(t){ if(!t) return ''; var d=new Date(t), n=new Date(), h=d.getHours(), m=d.getMinutes();
  var tm=(h%12||12)+':'+(m<10?'0'+m:m)+(h<12?' ص':' م');
  var sameDay=d.toDateString()===n.toDateString();
  if(sameDay) return tm;
  var y=new Date(n.getTime()-86400000);
  if(d.toDateString()===y.toDateString()) return 'امبارح '+tm;
  return d.getDate()+'/'+(d.getMonth()+1)+' '+tm; }
  return { movePill, render, fadeIn, swap, swapBack, swapLite, soft, setTab, navSnap, navSig, navTrack, navRestore, closeMenu, alarmTxt };
}
