/* The goals, glow-up, week and settings pages, plus the camp draft helpers and the goal progress lines. */
import { WD } from '../core/dates';

export interface GoalsViewDeps {
  addDays: any;
  agg: any;
  carryList: any;
  elapsedN: any;
  esc: any;
  gLbl: any;
  gRes: any;
  gid: any;
  glowC: any;
  goals: any;
  pKey: any;
  parse: any;
  rangeLabel: any;
  shortD: any;
  todayKey: any;
  ui: any;
  val: any;
  weekStart: any;
  TICONS: any;
  connBody: any;
  dayM: any;
  digits: any;
  lvl: any;
  pending: any;
  wIdx: any;
}

export function goalsViewFactory(D: GoalsViewDeps) {
function goalsTop(){
  var mode=D.ui.gMode, pk=D.pKey(mode,D.ui.gAnchor), R=D.gRes(mode,pk), v=Object.assign({},R.v); v.taskRate=Math.min(100,v.taskRate); v.pray=Math.min(5,v.pray);
  var wk=(mode==='week'), per=wk?'الأسبوع':mode==='month'?'الشهر':'السنة';
  var title=D.gLbl(mode,pk), isCur=(pk===D.pKey(mode,D.todayKey()));
  var note=R.own?'':R.explicit?'موروثة من '+D.gLbl(mode,R.from):(wk?'':'محسوبة تلقائي');
  var h='<div class="card"><h2>أهداف الصلاة والمهام</h2><div class="row" style="justify-content:space-between;margin-bottom:14px"><div class="seg" role="group" aria-label="نوع الهدف">'+
    ['week','month','year'].map(function(m){return '<button data-act="gmode" data-arg="'+m+'" aria-pressed="'+(mode===m)+'">'+(m==='week'?'أسبوعي':m==='month'?'شهري':'سنوي')+'</button>'}).join('')+'</div>'+
    (isCur?'':'<button class="btn sm" data-act="gnow">'+per+' ده</button>')+'</div>'+
    '<div class="datenav"><button class="icon-btn" data-act="gprev" aria-label="الفترة اللي قبلها">›</button><div class="t"><b class="num">'+title+'</b><span>'+(isCur?'الفترة الحالية':'فترة تانية')+'</span></div><button class="icon-btn" data-act="gnext" aria-label="الفترة اللي بعدها">‹</button></div>'+
    '<div class="goalgrid" style="margin-top:14px">'+
    
    '<div><label class="field-label" for="gTask">إنجاز المهام (%)</label><input type="text" id="gTask" data-goal="taskRate" value="'+v.taskRate+'" inputmode="numeric" autocomplete="off"></div>'+
    '<div><label class="field-label" for="gPray">الصلوات في اليوم (من 5)</label><input type="text" id="gPray" data-goal="pray" value="'+v.pray+'" inputmode="numeric" autocomplete="off"></div></div>'+
    (note?'<p class="muted" style="font-size:13px;margin:12px 0 0">'+note+'</p>':'')+'</div>';
  
  return h;
}
function goalPct(x){var st=x.st||[]; if(!st.length) return D.glowC(x)?100:0; return Math.round(st.filter(function(y){return y.d}).length/st.length*100)}
function goalTime(x){if(!x.dl) return null; var tk=D.todayKey(), s0=x.s||tk, tot=Math.max(1,Math.round((D.parse(x.dl)-D.parse(s0))/864e5)), el=Math.round((D.parse(tk)-D.parse(s0))/864e5); return {left:Math.round((D.parse(x.dl)-D.parse(tk))/864e5), pct:Math.max(0,Math.min(100,Math.round(el/tot*100)))}}
function goalStat(x){var t=goalTime(x); if(!t||D.glowC(x)) return ''; var p=goalPct(x); if(t.left<0) return 'عدّى الميعاد بـ '+(-t.left)+' يوم'; return 'فاضل '+t.left+' يوم'+(p<t.pct-15?' · متأخر عن الخطة':' · ماشي كويس')}
function hzTag(x){return x.hz==='m'?'<span class="gtag">هدف الشهر</span>':x.hz==='y'?'<span class="gtag">هدف السنة</span>':''}
function wkRev(w){return (D.goals.wr&&D.goals.wr[w])||null}
function weekPage(k){
  if(k!==D.todayKey()) return '<div class="card"><h2>مراجعة الأسبوع</h2><div class="empty">مراجعة الأسبوع بتتلخّص في يوم النهارده. ارجع للنهارده تشوفها.</div><div style="margin-top:10px"><button class="btn sm" data-act="dtoday">ارجع للنهارده</button></div></div>';
  return weekCard(k);
}
function weekCard(k){
  if(D.ui.page) return '';
  var tk=D.todayKey(), ws=D.weekStart(tk), keys=[], i;
  for(i=0;i<7;i++) keys.push(D.addDays(ws,i));
  var el=keys.filter(function(x){return x<=tk}), pws=D.addDays(ws,-7), pel=[];
  for(i=0;i<el.length;i++) pel.push(D.addDays(pws,i));
  var A=D.agg(el), P=D.agg(pel), tr=[];
  el.forEach(function(x){var m=D.dayM(x); if(m.tracked) tr.push({k:x,s:m.score})});
  var h='<div class="card wk"><h2>الأسبوع ده <small class="num">'+D.rangeLabel(ws,D.addDays(ws,6))+'</small></h2>';
  if(!A.tracked){h+='<div class="muted" style="font-size:14px;margin:6px 0">لسه مفيش تسجيل الأسبوع ده. أول مهمة أو صلاة هتبدأ الملخص.</div>'}
  else{
    var av=Math.round(A.scoreSum/A.tracked), dl='';
    if(P.tracked){var d=av-Math.round(P.scoreSum/P.tracked); dl=d===0?'<div class="muted" style="font-size:13px">زي نفس الفترة الأسبوع اللي فات</div>':'<div style="font-size:13px;color:var('+(d>0?'--good':'--danger')+')">'+(d>0?'▲ أحسن':'▼ أقل')+' بـ '+Math.abs(d)+' نقطة من نفس الفترة الأسبوع اللي فات</div>'}
    h+='<div class="score-head"><div class="big num">'+av+'<small>%</small></div><div><div class="D.lvl">'+D.lvl(av)+'</div><div class="muted" style="font-size:13px;margin-top:2px">متوسط درجة اليوم (مهام + صلاة) · '+A.tracked+' من '+el.length+' يوم</div>'+dl+'</div></div>';
    if(tr.length>=2){
      var b=tr.slice().sort(function(a,c){return c.s-a.s})[0], w=tr.slice().sort(function(a,c){return a.s-c.s})[0];
      if(b.k!==w.k&&Math.round(b.s)!==Math.round(w.s)) h+='<div class="rw"><span>أحسن يوم</span><b>'+WD[D.wIdx(b.k)]+' · <span class="num">'+Math.round(b.s)+'%</span></b></div><div class="rw"><span>أضعف يوم</span><b>'+WD[D.wIdx(w.k)]+' · <span class="num">'+Math.round(w.s)+'%</span></b></div>';
    }
    h+='<div class="rw"><span>الصلاة</span><b class="num">'+A.pray+' من '+((D.elapsedN(el)||1)*5)+'</b></div><div class="rw"><span>المهام</span><b class="num">'+A.done+' من '+A.total+'</b></div>';
  }
  var cn=D.carryList().length; if(cn) h+='<div class="rw"><span>مهام متراكمة</span><b class="num">'+cn+'</b></div>';
  var gs=(D.goals.g||[]).filter(function(x){return !D.glowC(x)&&(x.hz||x.dl||(x.st&&x.st.length))}).sort(function(a,c){return (a.dl||'9')<(c.dl||'9')?-1:1}).slice(0,3);
  gs.forEach(function(x){var p=goalPct(x), st=goalStat(x); h+='<div class="gl"><div style="display:flex;justify-content:space-between;gap:8px"><span>'+D.esc(x.t)+hzTag(x)+'</span><b class="num">'+p+'%</b></div><div class="track"><span style="width:'+p+'%;background:var(--glow)"></span></div>'+(st?'<div class="muted" style="font-size:12px;margin-top:4px">'+st+'</div>':'')+'</div>'});
  var pr=wkRev(pws); if(pr&&pr.n) h+='<div class="nudge">قرّرت الأسبوع اللي فات: «'+D.esc(pr.n)+'»</div>';
  var cr=wkRev(ws), isFri=D.parse(tk).getDay()===5;
  if(D.ui.wrOpen){
    h+='<label class="field-label" for="wrW">إيه اللي نجح الأسبوع ده؟</label><textarea id="wrW" maxlength="400">'+D.esc(D.ui.wrW!==undefined?D.ui.wrW:(cr&&cr.w)||'')+'</textarea><label class="field-label" for="wrN">إيه اللي هغيّره الأسبوع الجاي؟</label><textarea id="wrN" maxlength="400">'+D.esc(D.ui.wrN!==undefined?D.ui.wrN:(cr&&cr.n)||'')+'</textarea><div style="display:flex;gap:8px"><button class="btn primary" data-act="wrsave">حفظ المراجعة</button><button class="btn" data-act="wrcancel">إلغاء</button></div>';
  }else{
    if(cr&&(cr.w||cr.n)) h+='<div class="rw" style="display:block">'+(cr.w?'<div><span class="muted">نجح: </span>'+D.esc(cr.w)+'</div>':'')+(cr.n?'<div style="margin-top:4px"><span class="muted">هغيّر: </span>'+D.esc(cr.n)+'</div>':'')+'</div>';
    else if(isFri) h+='<div class="nudge">النهارده آخر يوم في الأسبوع. خد دقيقتين وراجعه.</div>';
    h+='<div style="margin-top:10px"><button class="btn'+((isFri&&!cr)?' primary':'')+'" data-act="wropen">'+(cr?'عدّل مراجعة الأسبوع':'مراجعة الأسبوع')+'</button></div>';
  }
  return h+'</div>';
}
function wrCard(ws){var r=wkRev(ws); if(!r||(!r.w&&!r.n)) return ''; return '<div class="card"><h2>مراجعة الأسبوع</h2>'+(r.w?'<div style="margin-top:6px"><span class="muted">نجح: </span>'+D.esc(r.w)+'</div>':'')+(r.n?'<div style="margin-top:6px"><span class="muted">قرّرت تغيّر: </span>'+D.esc(r.n)+'</div>':'')+'</div>'}
function glowProg(x,on){
  var st=x.st||[]; if(!st.length&&!x.dl) return '';
  var p=goalPct(x), h='';
  if(st.length) h+='<span class="track" style="display:block;margin-top:8px;height:6px"><span style="width:'+p+'%;background:var(--glow)"></span></span><small class="muted num" style="display:block;margin-top:3px">'+st.filter(function(y){return y.d}).length+' من '+st.length+' خطوات · '+p+'%</small>';
  var sx=goalStat(x); if(sx&&!on) h+='<small class="muted" style="display:block;margin-top:2px">'+sx+'</small>';
  if(st.length&&!on) h+=st.map(function(y){return '<button class="stp'+(y.d?' on':'')+'" data-act="togglestep" data-arg="'+x.id+'|'+y.id+'">'+(y.d?'☑ ':'☐ ')+D.esc(y.t)+'</button>'}).join('');
  return h;
}
function glowView(){
  var g=D.goals.g||[], pend=g.filter(function(x){return !D.glowC(x)}), dn=g.filter(function(x){return D.glowC(x)}).sort(function(a,b){return D.glowC(a)<D.glowC(b)?1:-1});
  function li(x,on){return '<li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="toggleglow" data-arg="'+x.id+'" aria-label="\u062a\u0645">'+(on?'\u2713':'')+'</button><span class="tx"'+(on?' style="color:var(--ink2)"':'')+'>'+D.esc(x.t)+hzTag(x)+(x.ls?'<br><small class="muted">آخر خطوة: '+D.esc(x.ls)+'</small>':'')+(x.nx&&!on?'<br><small class="muted">الجاية: '+D.esc(x.nx)+'</small>':'')+glowProg(x,on)+'</span>'+(on?'<span class="meta num">'+D.shortD(D.glowC(x))+'</span>':(x.r?'<span class="meta num">⏰ '+D.esc(x.r)+'</span>':''))+'<button class="x ed" data-act="edit" data-arg="glow:'+x.id+'" aria-label="تعديل">✎</button><button class="x" data-act="delglow" data-arg="'+x.id+'" aria-label="\u0627\u062d\u0630\u0641">\u00d7</button></li>'}
  var h='<div class="pg" style="--pc:var(--glow)">'+'<div class="card"><h2>Glow up \u2728 <small class="num">'+(g.length?dn.length+' \u0645\u0646 '+g.length+' \u0627\u062a\u062d\u0642\u0642':'')+'</small></h2>'+
    '<div class="addmini"><input type="text" id="glTx" placeholder="\u0627\u0643\u062a\u0628 \u0647\u062f\u0641 \u062c\u062f\u064a\u062f" aria-label="\u0627\u0644\u0647\u062f\u0641" data-enter="addglow" autocomplete="off"><input type="time" id="glRm" aria-label="وقت التنبيه" title="تنبيه يومي (اختياري)"><button class="btn primary" data-act="addglow">\u0623\u0636\u0641</button></div>'+
    '</div>';
  if(!g.length) return h+'<div class="card"><div class="empty">مفيش أهداف لسه.</div></div></div>';
  h+='<div class="dh">\u0644\u0633\u0647 \u0645\u0633\u062a\u0646\u064a\u0629 <span class="num">'+pend.length+'</span></div>'+(pend.length?'<div class="card"><ul class="list prl">'+pend.map(function(x){return li(x,false)}).join('')+'</ul></div>':'<div class="card"><div class="empty">\u062e\u0644\u0651\u0635\u062a \u0643\u0644 \u0623\u0647\u062f\u0627\u0641\u0643.</div></div>');
  if(dn.length) h+='<div class="dh">\u0627\u062a\u062d\u0642\u0642\u062a <span class="num">'+dn.length+'</span></div><div class="card"><ul class="list prl">'+dn.map(function(x){return li(x,true)}).join('')+'</ul></div>';
  return h+'</div>';
}
function syncView(){
  var h='<div class="pgh"><b>الحفظ والمزامنة</b></div>';
  h+='<div class="card"><h2>الحفظ والمزامنة</h2><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="exportdata">تصدير نسخة احتياطية</button><button class="btn" data-act="importdata">استيراد نسخة</button><button class="btn" data-act="logout">تسجيل خروج / تبديل الحساب</button></div><input type="file" id="impF" accept=".json,application/json" hidden></div>';
  return h;
}
function connView(){
  var h='<div class="pgh"><b>حالة الاتصال</b></div>';
  h+='<div class="card"><h2>حالة الاتصال</h2><div id="cnBody">'+D.connBody()+'</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" data-act="retrynow">إعادة المحاولة الآن</button></div></div>';
  return h;
}
function settingsView(){
  var n=D.pending();
  var h='<div class="pgh"><b>الإعدادات</b></div>';
  h+='<div class="card"><h2>حالة الاتصال</h2><div id="cnBody">'+D.connBody()+'</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" data-act="retrynow">إعادة المحاولة الآن</button></div></div>';
  h+='<div class="card"><h2>الإشعارات</h2><div class="muted" style="font-size:13px;margin-top:8px">تذكيرات الأوراد والمهام والمواعيد بتتجدول على الموبايل نفسه، وبتشتغل والتطبيق مقفول.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn primary" data-act="notif">تفعيل الإشعارات</button><button class="btn" data-act="notifstatus">حالة الإشعارات</button></div></div>';
  if(window.yawmiAlarmState){
  h+='<div class="card"><h2>منبه المواعيد</h2><div id="alarmBody" class="muted" style="font-size:13px;margin-top:8px">جارٍ الفحص…</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="alarmtest">جرّب التنبيه دلوقتي</button><button class="btn" data-act="alarmset">إعدادات الشاشة الكاملة</button></div></div>';
  }

  h+='<div class="card"><h2>الحفظ والمزامنة</h2>'+
     '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="exportdata">تصدير نسخة احتياطية</button><button class="btn" data-act="importdata">استيراد نسخة</button></div>'+
     '<input type="file" id="impF" accept=".json,application/json" hidden>'+
     '<div class="muted" style="font-size:13px;margin-top:10px">'+(n?('مستني يرفع: '+n+' تعديل. سيب التطبيق مفتوح على النت لحد ما يخلص.'):'كل حاجة متزامنة مع حسابك.')+'</div></div>';
  h+='<div class="card"><h2>مشاركة البيانات</h2><div class="muted" style="font-size:13px;margin-top:8px">اختار كل البيانات أو أقسام معينة، وابعتها لأي مكان بنفسك.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="shareopen">مشاركة البيانات</button></div></div>';
  h+='<div class="card"><h2>استخدام التطبيقات</h2><div class="muted" style="font-size:13px;margin-top:8px">قد إيه قعدت على كل تطبيق في آخر ٢٤ ساعة، من سجل أندرويد نفسه. محتاج صلاحية «الوصول للاستخدام».</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="tab" data-arg="usage">افتح سجل الاستخدام</button></div></div>';
  var appearance=window.__yawmiTheme();
  h+='<div class="card appearance"><h2>المظهر</h2><label class="field-label" for="themeL">الثيم</label><select id="themeL">'+
    [['night','ليل سينمائي'],['dawn','فجر دافي'],['forest','غابة هادية'],['dusk','بنفسج الغروب']].map(function(option){
      return '<option value="'+option[0]+'"'+(appearance===option[0]?' selected':'')+'>'+option[1]+'</option>';
    }).join('')+'</select></div>';
  h+='<div class="card"><h2>الحساب</h2>'+
     '<div class="muted" style="font-size:13px;margin-top:8px">الخروج بيرجّعك لشاشة الدخول. بياناتك بتفضل على الجهاز زي ما هي، ومفيش حاجة بتتمسح.</div>'+
     '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="logout">تسجيل الخروج</button></div>'+
     '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><button class="btn" data-act="wipelocal" style="color:var(--danger)">مسح بيانات الجهاز</button><div class="muted" style="font-size:12px;margin-top:6px">ده بيمسح اللي محفوظ على الموبايل بس، واللي متزامن بيرجع لما تدخل تاني.</div></div></div>';
  return h;
}
function goalsView(){return glowView()}
function dr(){return D.ui.cmDraft||(D.ui.cmDraft={n:'',d:'',t:'',r:'',gs:[]})}
function cmSave(){var C=dr(); C.n=D.val('cmN'); C.d=D.val('cmD'); C.t=D.val('cmT'); C.r=D.val('cmR')}
function cmDraftGoals(){var g=dr().gs; return '<div class="field-label" style="margin-top:10px;display:block">أهداف المعسكر</div>'+(g.length?'<ul class="list tk">'+g.map(function(x,i){return '<li><span class="tx">'+D.esc(x)+'</span><button class="x" data-act="cmgdel" data-arg="'+i+'" aria-label="احذف">×</button></li>'}).join('')+'</ul>':'')+'<div class="addmini"><input type="text" id="cmGn0" placeholder="اكتب هدف واضغط أضف" aria-label="هدف المعسكر" data-enter="cmgadd" autocomplete="off"><button class="btn primary" data-act="cmgadd">أضف</button></div>'}
function cgPage(k,d){
  var c=D.goals.camp, g=((c&&c.gs)||[]).filter(function(x){return !x.s||x.s<=k}), n=Math.round((D.parse(k)-D.parse(c.s))/864e5)+1, done=g.filter(function(x){return d.cg&&d.cg[x.id]}).length;
  var h='<div class="card"><h2>أهداف المعسكر <small class="num">يوم '+n+' من '+c.d+(g.length?' · '+done+' من '+g.length:'')+'</small></h2>';
  if(!g.length) return h+'<div class="empty">مفيش أهداف لسه. ضيفها من تاب المعسكر (☰).</div></div>';
  return h+'<ul class="list tk">'+g.map(function(x){var on=!!(d.cg&&d.cg[x.id]); return '<li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="cgt" data-arg="'+x.id+'" aria-label="تم">'+(on?'✓':'')+'</button><span class="tx">'+D.esc(x.t)+'</span></li>'}).join('')+'</ul></div>';
}
function rvPage(k,d){
  var r=d.rv||{}, rid='rvL'+k.replace(/-/g,'');
  var h='<div class="card"><h2>مراجعة اليوم</h2>';
  [['e','الطاقة'],['m','المزاج'],['f','التركيز']].forEach(function(x){
    h+='<div class="field-label" style="margin-top:12px">'+x[1]+'</div><div class="row" style="gap:6px">'+[1,2,3,4,5].map(function(n){return '<button class="chip num" data-act="rvset" data-arg="'+x[0]+':'+n+'" aria-pressed="'+(r[x[0]]===n)+'">'+n+'</button>'}).join('')+'</div>';
  });
  return h+'<label class="field-label" for="'+rid+'" style="margin-top:14px;display:block">أهم درس النهارده</label><textarea id="'+rid+'" rows="3" style="width:100%" placeholder="اكتب أهم حاجة اتعلمتها" aria-label="الدرس">'+D.esc(r.l||'')+'</textarea><div style="margin-top:12px"><button class="btn primary" data-act="rvsave">احفظ</button></div></div>';
}
function hfCap(){
  D.ui.hf=D.ui.hf||{perm:true,n:30,lv:false,t:'',lvs:[],q:false};
  var t=D.gid('hbTx'); if(t) D.ui.hf.t=t.value;
  var n=D.gid('hbN'); if(n){var v=parseInt(D.digits(n.value),10); if(v>0) D.ui.hf.n=v}
  var rr=D.gid('hbR'); if(rr) D.ui.hf.r=rr.value;
  if(D.ui.hf.lvs) D.ui.hf.lvs.forEach(function(l,i){var a=D.gid('hbLn'+i), b=D.gid('hbLd'+i); if(a) l.n=a.value; if(b){var d=parseInt(D.digits(b.value),10); l.d=d>0?d:''}})
}
function taskIcon(t){for(var i=0;i<D.TICONS.length;i++) if((D.TICONS[i][0] as RegExp).test(t)) return D.TICONS[i][1]; return '📝'}
  return { goalsTop, goalPct, goalTime, goalStat, hzTag, wkRev, weekPage, weekCard, wrCard, glowProg, glowView, syncView, connView, settingsView, goalsView, dr, cmSave, cmDraftGoals, cgPage, rvPage, hfCap, taskIcon };
}
