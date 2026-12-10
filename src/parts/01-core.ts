/* One seam for the DOM. Every read of an element goes through gid/tgt, so the later
   steps have a single place to put real element types instead of casts in 300 spots. */
function gid(id){ return document.getElementById(id) as any }
function tgt(e){ return (e && e.target) as any }

var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var WD=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];       // week starts Saturday
var WDS=['سبت','أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة'];
var LS='yawmi.v1';
/* The web build's own version, one place to change. The Android app ignores this and reads
   the installed package instead, so the number always matches the APK. */
var APP_VER={name:'0.1.44'};

/* ---------- date helpers (local time) ---------- */
function p2(n){return n<10?'0'+n:''+n}
function key(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
function parse(k):any{var a=k.split('-');return new Date(+a[0],+a[1]-1,+a[2],12)}
function addDays(k,n){var d=parse(k);d.setDate(d.getDate()+n);return key(d)}
function wIdx(k){return (parse(k).getDay()+1)%7}
function weekStart(k){return addDays(k,-wIdx(k))}
function daysIn(y,m){return new Date(y,m+1,0).getDate()}
function dayNum(k){return +k.slice(8)}
function monthOf(k){return +k.slice(5,7)-1}
function todayKey(){return key(new Date())}
function longDate(k){var d=parse(k);return WD[wIdx(k)]+' '+d.getDate()+' '+MONTHS[d.getMonth()]}
function rangeLabel(a,b){
  var da=parse(a), db=parse(b);
  if(da.getMonth()===db.getMonth()) return da.getDate()+' – '+db.getDate()+' '+MONTHS[db.getMonth()];
  return da.getDate()+' '+MONTHS[da.getMonth()]+' – '+db.getDate()+' '+MONTHS[db.getMonth()];
}
function monthWeeks(y,m){
  var first=y+'-'+p2(m+1)+'-01', last=y+'-'+p2(m+1)+'-'+p2(daysIn(y,m));
  var s=weekStart(first), out=[];
  while(s<=last){out.push(s); s=addDays(s,7)}
  return out;
}

/* ---------- state ---------- */
/* the data roots: shapes are documented in norm() below; the interfaces arrive with the
   data layer step, so for now they are deliberately loose instead of half-inferred */
var days:any={}, goals:any={pray:5, taskRate:80}, st:any={u:0};
var moms:any={}, gone:any={};
var ui:any={
  tab:'day', dayKey:todayKey(),
  mY:new Date().getFullYear(), mM:new Date().getMonth(), sel:{},
  cY:new Date().getFullYear(), cM:new Date().getMonth(), cSel:todayKey(),
  cs:{}, eMode:'week', eAnchor:todayKey(), gMode:'week', gAnchor:todayKey(), dsub:'pray'
};
var col:any=null, synced=false, dirty:any={}, ver:any={}, timers:any={}, chain:any={}, loadTimer:any=null;

function uid(){return Math.random().toString(36).slice(2,9)}
function digits(t){return String(t).replace(/[\u0660-\u0669]/g,function(c){return ''+(c.charCodeAt(0)-1632)}).replace(/[\u06F0-\u06F9]/g,function(c){return ''+(c.charCodeAt(0)-1776)}).replace(/[\u066B\u060C]/g,'.')}
function numval(id){var el=gid(id) as HTMLInputElement; return el?parseFloat(digits(el.value)):NaN}
function r2(x){return Math.round(x*100)/100}
function clock(ms){var d=new Date(ms),h=d.getHours(); return (h%12||12)+':'+p2(d.getMinutes())+' '+(h>=12?'م':'ص')}
function dur(ms){var t=Math.max(0,Math.round(ms/60000)),h=Math.floor(t/60),m=t%60; return h?(h+' س'+(m?' و'+m+' د':'')):(m+' د')}
var toastT=null;
function hap(n){try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}}
function undoDay(k,sn){toast('اتحذف',function(){days[k]=norm(JSON.parse(sn)); commit(k)})}
function toast(msg,undo?){
  var el=gid('toast');
  if(!el){el=document.createElement('div'); el.id='toast'; el.setAttribute('role','status'); el.setAttribute('aria-live','polite'); document.body.appendChild(el)}
  el.textContent=undo?'':msg; el.style.pointerEvents='';
  if(undo){var ub=document.createElement('button'); ub.type='button'; ub.className='tund'; ub.textContent='تراجع'; el.style.pointerEvents='auto';
    ub.onclick=function(){clearTimeout(toastT); el.className=''; el.style.pointerEvents=''; try{undo()}catch(e){}}; el.appendChild(ub)}
  el.className='show'; hap(undo?[14,40,14]:12); clearTimeout(toastT); toastT=setTimeout(function(){el.className=''; el.style.pointerEvents=''},undo?2000:2200);
}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function norm(d){
  try{d=JSON.parse(JSON.stringify(d||{}))}catch(e){d={}}
  return {
    u:(typeof d.u==='number')?d.u:0,
    study:Array.isArray(d.study)?d.study:[],
    tasks:Array.isArray(d.tasks)?d.tasks:[],
    notes:Array.isArray(d.notes)?d.notes:[],
    bike:Array.isArray(d.bike)?d.bike:[],
    expenses:Array.isArray(d.expenses)?d.expenses:[],
    cash:(typeof d.cash==='number'&&isFinite(d.cash)&&d.cash>=0)?d.cash:null,
    pray:(d.pray&&typeof d.pray==='object'&&!Array.isArray(d.pray))?d.pray:{},
    glow:(d.glow&&typeof d.glow==='object'&&!Array.isArray(d.glow))?d.glow:{},
    ev:Array.isArray(d.ev)?d.ev:[],
    evs:Array.isArray(d.evs)?d.evs:[],
    hb:(d.hb&&typeof d.hb==='object'&&!Array.isArray(d.hb))?d.hb:{}, cg:(d.cg&&typeof d.cg==='object'&&!Array.isArray(d.cg))?d.cg:{},
    wd:(d.wd&&typeof d.wd==='object'&&!Array.isArray(d.wd))?d.wd:{},
    rv:(d.rv&&typeof d.rv==='object'&&!Array.isArray(d.rv))?d.rv:{}
  };
}
function getDay(k){return days[k]||norm()}
function editDay(k){if(!days[k]) days[k]=norm(); return days[k]}


/* ---------- storage ---------- */
function lsFull(){ if(saveLocal.w) return; saveLocal.w=1; setTimeout(function(){saveLocal.w=0},60000); setTimeout(function(){toast('مساحة الجهاز امتلأت')},0) }
function saveLocal(){
  try{localStorage.setItem(LS,JSON.stringify({days:days,goals:goals,state:st}))}catch(e){lsFull()}
  try{localStorage.setItem(LS+'.m',JSON.stringify(moms))}catch(e){lsFull()}
}
function loadLocal(){
  try{var mm=JSON.parse(localStorage.getItem(LS+'.m')||'{}'); Object.keys(mm).forEach(function(i){moms[i]=normMom(mm[i],i)})}catch(e){}
  try{
    var raw=localStorage.getItem(LS); if(!raw) return;
    var o=JSON.parse(raw);
    if(o.days) Object.keys(o.days).forEach(function(k){days[k]=norm(o.days[k])});
    if(o.goals) goals=Object.assign(goals,o.goals);
    if(o.state) st=Object.assign(st,o.state);
  }catch(e){}
}
var conn:any={s:'wait',t:'جاري الاتصال',at:0,lastUp:0};
function agoTxt(ts){
  if(!ts) return 'لسه';
  var d=Math.round((Date.now()-ts)/1000);
  if(d<10) return 'دلوقتي';
  if(d<60) return 'من '+d+' ثانية';
  var m=Math.round(d/60); if(m<60) return 'من '+m+' دقيقة';
  var hh=Math.round(m/60); if(hh<24) return 'من '+hh+' ساعة';
  return 'من '+Math.round(hh/24)+' يوم';
}
function setStatus(s,t){
  conn.s=s; conn.t=t; conn.at=Date.now();
  var el=gid('sync');
  if(el){ el.setAttribute('data-s',s); el.setAttribute('aria-label',t); el.setAttribute('title',t);
    var sp=el.querySelector('span'); if(sp) sp.textContent=t; }
  paintConn();
}
function crow(lab,ok,txt){
  return '<div class="cnr"><span>'+lab+'</span><b class="'+(ok===1?'cnok':ok===0?'cnbad':'cnwait')+'">'+esc(txt)+'</b></div>';
}
function connBody(){
  var C=window.__yawmiConn||{}, n=pending();
  var db=C.db==='ok'?1:(C.db==='err'?0:-1);
  var au=C.auth==='ok'?1:((C.auth==='none'||C.auth==='err')?0:-1);
  var up=conn.s==='ok'?1:(conn.s==='err'?0:-1);
  var h='';
  h+=crow('قاعدة البيانات',db,db===1?'متصل':db===0?'غير متصل':'جاري الاتصال');
  h+=crow('الحساب',au,au===1?'مسجّل دخول':au===0?'مش مسجّل دخول':'جاري التحقق');
  h+=crow('المزامنة',up,conn.s==='ok'?'كل حاجة متزامنة':conn.s==='err'?'فيه مشكلة':'جاري المزامنة');
  h+=crow('الرفع',up,n?('مستني يرفع: '+n+' تعديل'):(conn.lastUp?'آخر رفع ناجح '+agoTxt(conn.lastUp):'مفيش حاجة في الانتظار'));
  if(C.err||conn.s==='err') h+='<div class="cnerr"><b>تفاصيل الخطأ</b><div>'+esc(C.err||conn.t)+'</div></div>';
  h+='<div class="cnfoot">آخر تحديث '+agoTxt(conn.at||Date.now())+'</div>';
  return h;
}
function paintConn(){var b=gid('cnBody'); if(b) b.innerHTML=connBody()}
setInterval(paintConn,5000);
document.addEventListener('yawmi-conn',function(){ if(!col) return; var C=window.__yawmiConn||{}; if(C.db==='err') setStatus('err',C.err||'فشل الاتصال بالقاعدة'); else if(C.db==='ok'&&conn.s==='err') showStatus(); else paintConn(); });
/* outbox: every pending write is persisted, so closing the app or losing the net never loses a change */
var QK=LS+'.q', retry={n:0};
function loadOutbox(){try{var q=JSON.parse(localStorage.getItem(QK)||'{}'); dirty=q.dirty||{}; gone=q.gone||{}; Object.keys(dirty).forEach(function(k){ver[k]=1})}catch(e){}}
function saveOutbox(){try{localStorage.setItem(QK,JSON.stringify({dirty:dirty,gone:gone}))}catch(e){}}
function pending(){return Object.keys(dirty).length}
var lastOk=0;
function showStatus(){
  if(!col) return;
  var C0=window.__yawmiConn||{};
  if(C0.db==='err'){ setStatus('err',C0.err||'فشل الاتصال بالقاعدة'); return }
  var n=pending();
  /* navigator.onLine is unreliable inside the app's webview: only trust it when changes are waiting and nothing has synced recently */
  if(n&&!navigator.onLine&&Date.now()-lastOk>15000) setStatus('err','أوفلاين، '+n+' في الانتظار');
  else if(n) setStatus('wait','جاري الرفع ('+n+')');
  else setStatus('ok','متزامن');
}
