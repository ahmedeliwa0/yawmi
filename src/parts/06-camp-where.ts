/* ---------- camp ---------- */
var EVT=[['sleep','نوم'],['wake','صحيت'],['eat','أكل'],['water','مية'],['work','شغل'],['study','مذاكرة'],['gym','رياضة'],['read','قراءة'],['rest','راحة'],['out','خروج']];
function evName(c){for(var i=0;i<EVT.length;i++) if(EVT[i][0]===c) return EVT[i][1]; return c}
function hl(h){return (h%12||12)+' '+(h>=12?'م':'ص')}

/* ---------- accumulated tasks / where am I ---------- */
function carryLink(){var n=carryList().length; return n?'<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><span>فيه <b class="num">'+n+'</b> مهمة متراكمة من أيام فاتت</span><button class="btn sm primary" data-act="gocarry">افتحها</button></div></div>':''}
function carryList(){var tk=todayKey(),out=[]; Object.keys(days).sort().forEach(function(k){ if(k>=tk) return; ((days[k]&&days[k].tasks)||[]).forEach(function(t){ if(!t.d&&!t.mv) out.push({k:k,t:t}) }) }); return out}
function carryMove(k,id,to){
  var d=editDay(k), td=editDay(to||todayKey()), n=0;
  d.tasks.forEach(function(t){
    if(t.mv||t.d||(id&&t.id!==id)) return;
    t.mv=true; n++;
    if(!td.tasks.some(function(x){return x.t===t.t})) td.tasks.push({id:uid(),t:t.t,k:t.k||'other',d:false,c:Date.now(),r:null,fr:k});
  });
  return n;
}
function carryPage(){
  var L=carryList(), h='<div class="card"><h2>مهام متراكمة'+(L.length?' <small class="num">'+L.length+'</small>':'')+'</h2>';
  if(!L.length) return h+'<div class="empty">مفيش مهام متراكمة. كله اتنفذ أو اترحّل ✓</div></div>';
  h+='<div class="row" style="gap:8px;margin:6px 0 4px"><button class="btn sm primary" data-act="cmvall">رحّل الكل لليوم</button></div>';
  var by={}; L.forEach(function(o){(by[o.k]=by[o.k]||[]).push(o.t)});
  Object.keys(by).sort().reverse().forEach(function(k){
    h+='<div class="muted" style="font-size:13px;margin:14px 0 4px">'+longDate(k)+'</div><ul class="list tk">'+by[k].map(function(t){
      var a=k+'|'+t.id;
      return '<li><button class="check" role="checkbox" aria-checked="false" data-act="ctoggle" data-arg="'+a+'" aria-label="تمت"></button><span class="tx"><span class="tt">'+esc(t.t)+'</span></span><button class="x ed" data-act="cmv" data-arg="'+a+'" aria-label="رحّلها لليوم" title="رحّلها لليوم">↪</button><button class="x" data-act="cdel" data-arg="'+a+'" aria-label="احذف">×</button></li>';
    }).join('')+'</ul>';
  });
  return h+'</div>';
}
function carryReview(keys,mode){
  var tot=0,und=0,open=0,mvd=0,grp={},ord=[];
  keys.forEach(function(k){var d=days[k]; if(!d) return;
    var g=mode==='month'?weekStart(k):mode==='year'?k.slice(0,7):k, u=0;
    d.tasks.forEach(function(t){if(t.fr) return; tot++; if(!t.d){und++; u++; if(t.mv) mvd++; else open++}});
    if(!(g in grp)){grp[g]=0; ord.push(g)} grp[g]+=u;
  });
  if(!und) return '';
  var mx=0; ord.forEach(function(g){mx=Math.max(mx,grp[g])});
  var lab=function(g){return mode==='month'?rangeLabel(g,addDays(g,6)):mode==='year'?MONTHS[+g.slice(5,7)-1]:shortD(g)};
  var op=!!ui.carryOpen;
  var h='<div class="card"><button class="fold" data-act="carrytog" aria-expanded="'+op+'" style="padding:0 0 4px"><span class="fold-t"><b>المهام المتراكمة</b><small class="num">'+und+' من '+tot+'</small></span><i class="chev'+(op?' open':'')+'">‹</i></button><div class="muted" style="font-size:13px;margin-bottom:8px">اتأجّلت: '+mvd+' · لسه مفتوحة: '+open+(op?'':' · اضغط لعرض التفاصيل')+'</div>';
  if(mode!=='day'&&ord.length>1) h+=ord.map(function(g){return meter(lab(g),'--task',grp[g]+' مهمة',mx?grp[g]/mx*100:0)}).join('');
  if(op){
    var ks=keys.filter(function(k){return days[k]&&days[k].tasks.some(function(t){return !t.fr&&!t.d})}).sort();
    h+='<div style="margin-top:12px">'+ks.map(function(k){
      return '<div class="dh">'+longDate(k)+'</div><ul class="list">'+days[k].tasks.filter(function(t){return !t.fr&&!t.d}).map(function(t){
        var a2=k+'|'+t.id; return '<li><span class="tx"><span class="tt">'+esc(t.t)+'</span></span><span class="tag">'+(t.mv?'اتأجّلت':'مفتوحة')+'</span>'+(t.mv?'':'<button class="x ed" data-act="cmv" data-arg="'+a2+'" aria-label="رحّلها لليوم" title="رحّلها لليوم">↪</button>')+'<button class="x" data-act="cdel" data-arg="'+a2+'" aria-label="احذف">×</button></li>'}).join('')+'</ul>'}).join('')+'</div>';
  }
  return h+'</div>';
}
function whereView(){
  var tk=todayKey(), K=function(n,off){var a=[]; for(var i=0;i<n;i++) a.push(addDays(tk,-(i+off))); return a};
  var a7=agg(K(7,0)), p7=agg(K(7,7)), a30=agg(K(30,0));
  var dd=(a7.avg!=null&&p7.avg!=null)?Math.round(a7.avg-p7.avg):null;
  var row=function(l,v,act){return (act?'<button class="row" data-act="'+act+'" style="width:100%;background:none;border:0;border-top:1px solid var(--line);color:inherit;font:inherit;text-align:inherit;justify-content:space-between;padding:9px 0;cursor:pointer">':'<div class="row" style="justify-content:space-between;padding:9px 0;border-top:1px solid var(--line)">')+'<span class="muted">'+l+'</span><b class="num">'+v+(act?' ‹':'')+'</b>'+(act?'</button>':'</div>')};
  var cl=carryList().length, ci=campInfo(), st=null, sa=0;
  (goals.g||[]).forEach(function(x){ if(glowC(x)) return; var a=Math.round((parse(tk)-parse(x.lt||x.s||tk))/864e5); if(a>=7&&a>sa){sa=a; st=x} });
  var stN=(goals.g||[]).filter(function(x){return !glowC(x)&&Math.round((parse(tk)-parse(x.lt||x.s||tk))/864e5)>=7}).length;
  return '<div class="pg" style="--pc:var(--task)"><div class="card"><h2>أنا فين دلوقتي</h2><div class="score-head"><div class="big num">'+(a7.avg==null?'—':Math.round(a7.avg))+'<small>%</small></div><div><div class="muted" style="font-size:13px">متوسط درجة اليوم (مهام + صلاة) · آخر 7 أيام</div>'+
    (dd==null?'':'<div class="delta '+(dd>=0?'up':'down')+' num">'+(dd===0?'زي الأسبوع اللي قبله':(dd>0?'▲ أحسن بـ '+dd+' نقطة':'▼ أقل بـ '+Math.abs(dd)+' نقطة')+' من الأسبوع اللي قبله')+'</div>')+'</div></div>'+
    row('درجة آخر 30 يوم',(a30.avg==null?'—':Math.round(a30.avg)+'%')+' · '+a30.tracked+' من 30 مسجل')+
    row('المهام (آخر 7 أيام)',a7.done+' من '+a7.total)+
    row('الصلوات (آخر 7 أيام)',a7.pray+' من '+((elapsedN(K(7,0))||7)*5))+
    row('مهام متراكمة',cl,'gocarry')+
    (ci?row('المعسكر','يوم '+Math.min(ci.n,ci.c.d)+' من '+ci.c.d,'gocamp'):'')+
    row('أهداف واقفة من 7+ أيام',stN,'goglow')+
    (st?'<div class="muted" style="font-size:13px;margin-top:6px">أقدمهم: '+esc(st.t)+' · من '+sa+' يوم'+(st.nx?' · الجاية: '+esc(st.nx):'')+'</div>':'')+
    '</div></div>';
}

/* ---------- camp tab ---------- */
function dr(){return ui.cmDraft||(ui.cmDraft={n:'',d:'',t:'',r:'',gs:[]})}
function cmSave(){var D=dr(); D.n=val('cmN'); D.d=val('cmD'); D.t=val('cmT'); D.r=val('cmR')}
function cmDraftGoals(){var g=dr().gs; return '<div class="field-label" style="margin-top:10px;display:block">أهداف المعسكر</div>'+(g.length?'<ul class="list tk">'+g.map(function(x,i){return '<li><span class="tx">'+esc(x)+'</span><button class="x" data-act="cmgdel" data-arg="'+i+'" aria-label="احذف">×</button></li>'}).join('')+'</ul>':'')+'<div class="addmini"><input type="text" id="cmGn0" placeholder="اكتب هدف واضغط أضف" aria-label="هدف المعسكر" data-enter="cmgadd" autocomplete="off"><button class="btn primary" data-act="cmgadd">أضف</button></div>'}
function campEnd(c){return addDays(c.s,(+c.d||1)-1)}
function cgIn(k){var ci=campInfo(); return !!(ci&&k>=ci.c.s&&k<=campEnd(ci.c))}
function campGStat(c,g){var st=(g.s&&g.s>c.s)?g.s:c.s, en=campEnd(c), tk=todayKey(), n=0, t=0; if(en>tk) en=tk; for(var k=st;k<=en;k=addDays(k,1)){n++; if(days[k]&&days[k].cg&&days[k].cg[g.id]) t++} return {n:n,t:t}}
function campProg(c){var g=(c&&c.gs)||[]; if(g.length){var n=0,t=0; g.forEach(function(x){var q=campGStat(c,x); n+=q.n; t+=q.t}); return n?Math.round(t/n*100):0} return Math.max(0,Math.min(100,+(c&&c.p)||0))}
function cgPage(k,d){
  var c=goals.camp, g=((c&&c.gs)||[]).filter(function(x){return !x.s||x.s<=k}), n=Math.round((parse(k)-parse(c.s))/864e5)+1, done=g.filter(function(x){return d.cg&&d.cg[x.id]}).length;
  var h='<div class="card"><h2>أهداف المعسكر <small class="num">يوم '+n+' من '+c.d+(g.length?' · '+done+' من '+g.length:'')+'</small></h2>';
  if(!g.length) return h+'<div class="empty">مفيش أهداف لسه. ضيفها من تاب المعسكر (☰).</div></div>';
  return h+'<ul class="list tk">'+g.map(function(x){var on=!!(d.cg&&d.cg[x.id]); return '<li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="cgt" data-arg="'+x.id+'" aria-label="تم">'+(on?'✓':'')+'</button><span class="tx">'+esc(x.t)+'</span></li>'}).join('')+'</ul></div>';
}
function campKeysFor(s,len){var a=[]; for(var i=0;i<len;i++) a.push(addDays(s,i)); return a}
function campSum(c,len){
  var ks=campKeysFor(c.s,len), S=campStats(ks), A=agg(ks), tr=0, best=null, worst=null;
  A.per.forEach(function(p){ if(p.m.tracked){tr++; if(!best||p.m.score>best.sc) best={k:p.k,sc:p.m.score}; if(!worst||p.m.score<worst.sc) worst={k:p.k,sc:p.m.score}} });
  var g=(c.gs||[]).map(function(x){var q=campGStat(c,x); return {t:x.t,x:q.t,n:q.n}});
  return {tr:tr,avg:A.avg==null?null:Math.round(A.avg),done:A.done,total:A.total,pray:A.pray,spend:A.spend,bikeKm:A.bikeKm,e:avgA(S.e),m:avgA(S.m),f:avgA(S.f),hp:S.hp,ev:S.ev,gp:campProg(c),g:g,best:best&&best.k,worst:worst&&worst.k};
}
function campSumLine(z,len){
  if(!z) return '';
  var a=['مسجّل '+z.tr+' من '+len+' يوم']; if(z.avg!=null) a.push('درجة اليوم '+z.avg+'%'); if(z.g&&z.g.length) a.push('أهداف '+z.gp+'%'); if(z.total) a.push('مهام '+z.done+'/'+z.total); a.push('صلوات '+(z.pray||0)); if(z.e!=null) a.push('طاقة '+z.e); if(z.m!=null) a.push('مزاج '+z.m); if(z.f!=null) a.push('تركيز '+z.f); if(z.hp!=null) a.push('عادات '+z.hp+'%');
  return a.join(' · ');
}
function campStatsCard(Z,len){
  var row=function(l,v){return v==null?'':'<li><span class="tx">'+l+'</span><span class="meta num" style="font-size:16px;color:var(--ink)">'+v+'</span></li>'};
  var evs='';
  var gr=(Z.g&&Z.g.length)?row('أهداف المعسكر (نسبة التنفيذ)',Z.gp+'%')+Z.g.map(function(g){return row('· '+esc(g.t),g.x+' من '+g.n+' يوم')}).join(''):'';
  var rows=row('الأيام المسجلة',Z.tr+' من '+len)+row('متوسط درجة اليوم',Z.avg==null?null:Z.avg+'%')+row('المهام',Z.total?Z.done+' من '+Z.total:null)+row('الصلوات',Z.pray+' ('+(Math.round(Z.pray/len*10)/10)+' في اليوم)')+gr+
    row('متوسط الطاقة',Z.e==null?null:Z.e+' / 5')+row('متوسط المزاج',Z.m==null?null:Z.m+' / 5')+row('متوسط التركيز',Z.f==null?null:Z.f+' / 5')+row('التزام العادات',Z.hp==null?null:Z.hp+'%')+
    row('المصروفات',Z.spend?Z.spend+' ج':null)+row('الرحلات',Z.bikeKm?Z.bikeKm+' كم':null)+row('أحسن يوم',Z.best?longDate(Z.best):null)+row('أضعف يوم',(Z.worst&&Z.worst!==Z.best)?longDate(Z.worst):null);
  return '<div class="card"><h2>إحصائيات المعسكر</h2><div class="muted" style="font-size:13px;margin-bottom:6px">كل اللي حصل في أيام المعسكر: المهام والصلاة والعادات والمراجعة والصرف وغيرهم.</div><ul class="list">'+rows+'</ul>'+(evs?'<div class="subj-sum" style="margin-top:12px">'+evs+'</div>':'')+'</div>';
}
function campView(){
  var ci=campInfo(), c=goals.camp, h='<div class="pg" style="--pc:var(--camp)">'+campCard();
  if(ci){
    var len=Math.min(ci.n,+c.d);
    h+=campStatsCard(campSum(c,len),len);
    if(ci.n>c.d) h+='<div class="card"><div class="muted">مدة المعسكر خلّصت. اضغط "إنهاء المعسكر" عشان نتيجته تتحفظ في السجل.</div></div>';
  }
  var hist=goals.camps||[];
  h+='<div class="card"><h2>معسكرات فاتت <small class="num">'+hist.length+'</small></h2>';
  if(!hist.length) h+='<div class="empty">لما تنهي معسكر هتتحفظ نتيجته هنا.</div>';
  else h+='<ul class="list">'+hist.map(function(x,i){return {x:x,i:i}}).reverse().map(function(o){var x=o.x;
    return '<li style="display:block"><div class="row" style="justify-content:space-between"><b>'+esc(x.n||'معسكر')+'</b><button class="x" data-act="delcamp" data-arg="'+o.i+'" aria-label="احذف">×</button></div><div class="muted num" style="font-size:13px">'+shortD(x.s)+' ← '+shortD(x.e)+' · '+x.len+' من '+x.d+' يوم · تقدّم الهدف '+(x.p||0)+'%</div>'+(x.t?'<div style="font-size:14px">'+esc(x.t)+'</div>':'')+((x.z&&x.z.g&&x.z.g.length)?'<div class="muted" style="font-size:13px;margin-top:4px">'+x.z.g.map(function(g){return esc(g.t)+' '+g.x+'/'+g.n}).join(' · ')+'</div>':'')+'<div class="muted num" style="font-size:13px;margin-top:4px">'+campSumLine(x.z,x.len)+'</div></li>'}).join('')+'</ul>';
  return h+'</div></div>';
}
function campInfo(){var c=goals.camp; if(!c||!c.s||!(+c.d>0)) return null; var n=Math.round((parse(todayKey())-parse(c.s))/864e5)+1; n=Math.max(1,n); return {c:c,n:n,left:Math.max(0,+c.d-n)}}
function openSleep(){
  var tk=todayKey(), last=null;
  [addDays(tk,-2),addDays(tk,-1),tk].forEach(function(k){var d=days[k]; if(!d) return; (d.ev||[]).forEach(function(e){if((e.k==='sleep'||e.k==='wake')&&(!last||e.at>last.at)) last=e})});
  return (last&&last.k==='sleep')?{e:last}:null;
}
function slTxt(o){var st=o.e.at+36e5, n=Date.now(); return n<st?'الحساب يبدأ بعد '+dur(st-n):dur(n-st)}
function sleepBox(){
  var o=openSleep();
  if(o) return '<div class="card slp"><div class="slr"><div><b>نهاية اليوم</b><small class="num">نايم · ضغطت '+clock(o.e.at)+' · الحساب من '+clock(o.e.at+36e5)+'</small></div><span class="num" id="slT">'+slTxt(o)+'</span></div><button class="btn sm primary" data-act="wakeup">صحيت</button></div>';
  return '<div class="card slp"><div class="slr"><div><b>نهاية اليوم</b></div></div><button class="btn sm primary" data-act="sleepgo">هنام</button></div>';
}
setInterval(function(){var e=gid('slT'), o=openSleep(); if(e&&o) e.textContent=slTxt(o)},30000);
function sleepTot(keys){var tk=todayKey(), t=0, n=0; keys.forEach(function(k){if(k>tk) return; var d=days[k]; if(!d) return; (d.ev||[]).forEach(function(e){if(e.k==='wake'&&e.dur>0){t+=e.dur; n++}})}); return {t:t,n:n}}
function sleepReview(keys,pkeys,mode){
  var S=sleepTot(keys), P=sleepTot(pkeys);
  if(!S.n) return '<div class="card"><h2>النوم</h2><div class="empty">مفيش نوم متسجل في الفترة دي.</div></div>';
  var av=S.t/S.n, d='';
  if(P.n&&mode!=='day'){var df=av-P.t/P.n; if(Math.abs(df)>=6e4) d='<small class="num" style="color:var('+(df>0?'--pc-pray':'--danger')+')">'+(df>0?'+':'−')+dur(Math.abs(df))+'</small>'}
  return '<div class="card"><h2>النوم</h2><ul class="list"><li><span class="tx">إجمالي النوم</span><span class="meta num" style="font-size:16px;color:var(--ink)">'+dur(S.t)+'</span></li>'+(mode==='day'?'':'<li><span class="tx">متوسط الليلة <small class="num">'+S.n+' ليلة</small></span>'+d+'<span class="meta num" style="font-size:16px;color:var(--ink)">'+dur(av)+'</span></li>')+'</ul></div>';
}
function habLv(x){return (x.lv||[]).map(function(l){return (typeof l==='string')?{n:l,d:14}:{n:l.n,d:Math.max(1,+l.d||14)}})}
function habStage(x){
  var L=habLv(x); if(!L.length) return null;
  var T=habStreak(x.id), cum=0, i;
  for(i=0;i<L.length;i++){ if(T<cum+L[i].d) return {i:i,L:L,T:T,in:T-cum,left:cum+L[i].d-T,done:false,total:L.reduce(function(a,b){return a+b.d},0)}; cum+=L[i].d }
  return {i:L.length-1,L:L,T:T,in:L[L.length-1].d,left:0,done:true,total:cum};
}
function hfCap(){
  ui.hf=ui.hf||{perm:true,n:30,lv:false,t:'',lvs:[],q:false};
  var t=gid('hbTx'); if(t) ui.hf.t=t.value;
  var n=gid('hbN'); if(n){var v=parseInt(digits(n.value),10); if(v>0) ui.hf.n=v}
  var rr=gid('hbR'); if(rr) ui.hf.r=rr.value;
  if(ui.hf.lvs) ui.hf.lvs.forEach(function(l,i){var a=gid('hbLn'+i), b=gid('hbLd'+i); if(a) l.n=a.value; if(b){var d=parseInt(digits(b.value),10); l.d=d>0?d:''}})
}
function habStreak(id){var x=(goals.habs||[]).filter(function(h){return h.id===id})[0]; if(!x) return 0; var n=0; Object.keys(days).forEach(function(k){if(habDone(x,k)) n++}); return n}
function habEnd(x){return (!x.perm&&x.s&&x.n)?addDays(x.s,x.n-1):null}
function habActive(x,k){if(x.s&&k<x.s) return false; var e=habEnd(x); return !(e&&k>e)}
function habDone(x,k){var d=days[k]; return !!(d&&d.hb&&d.hb[x.id])&&habActive(x,k)}
function habBest(x){var ks=Object.keys(days).filter(function(k){return habDone(x,k)}).sort(), b=0, c=0, prev=null; ks.forEach(function(k){c=(prev&&addDays(prev,1)===k)?c+1:1; if(c>b) b=c; prev=k}); return b}
function hab30(x){var n=0, tk=todayKey(); for(var i=0;i<30;i++) if(habDone(x,addDays(tk,-i))) n++; return n}
var TICONS=[[/شراء|اشتري|سوق/,'🛒'],[/حليب|لبن/,'🥛'],[/خبز|عيش/,'🍞'],[/خضار|خضر/,'🥦'],[/فاكه/,'🍎'],[/بيض/,'🥚'],[/شاي|قهوة/,'☕'],[/ذاكر|مذاكر|دراس|مراجع|امتحان|كتاب|قراء|اقرا/,'📚'],[/رياض|جري|تمرين|جيم|عجل|مشي/,'🏃'],[/صلا|قرآن|قران|ورد|ذكر/,'🕌'],[/نوم|نام/,'😴'],[/دفع|فاتور|حساب|فلوس|مصروف/,'💳'],[/اتصل|كلم|مكالم/,'📞'],[/ايميل|إيميل|رسال|بريد/,'✉️'],[/تنظيف|غسيل|نضف|مطبخ/,'🧹'],[/دكتور|طبيب|علاج|دواء|مستشف/,'🩺'],[/سفر|حجز|تذكر|مطار/,'✈️'],[/هدية|عيد/,'🎁'],[/حذاء|جزم/,'👟'],[/شغل|عمل|اجتماع|مشروع|تسليم/,'💼'],[/بيت|منزل|شقة/,'🏠']];
function taskIcon(t){for(var i=0;i<TICONS.length;i++) if(TICONS[i][0].test(t)) return TICONS[i][1]; return '📝'}
function habCur(x){var tk=todayKey(), k=tk, n=0; if(!habDone(x,k)) k=addDays(k,-1); while(habDone(x,k)&&n<4000){n++; k=addDays(k,-1)} return n}
function habsActive(k){return (goals.habs||[]).filter(function(x){return habActive(x,k)})}
function habsPage(k,d){
  var hb=habsActive(k), dn=hb.filter(function(x){return d.hb&&d.hb[x.id]}).length;
  var h='<div class="card"><h2>العادات <small class="num">'+(hb.length?dn+' من '+hb.length:'')+'</small></h2><button class="btn" data-act="tab" data-arg="habsx" style="width:100%">إدارة العادات وتخصيصها ‹</button></div>';
  if(!hb.length) return h+'<div class="card"><div class="empty">مفيش عادات شغالة في اليوم ده.</div></div>';
  return h+hb.map(function(x){
    var v=d.hb&&d.hb[x.id], on=!!v, s=habStreak(x.id), dots='', sub;
    for(var i=6;i>=0;i--){var dk=addDays(todayKey(),-i); dots+='<i class="hd'+(habDone(x,dk)?' on':'')+'"></i>'}
    if(!x.perm&&x.s&&x.n){var dn2=Math.min(x.n,Math.round((parse(k)-parse(x.s))/864e5)+1); sub='يوم '+dn2+' من '+x.n}
    else sub=s?(x.q?'امتنعت '+s+' يوم':'عملتها '+s+' يوم'):'لسه ما بدأتش';
    var sg=habStage(x), lv='';
    if(sg) lv='<span class="hlv"><span class="tag">'+(sg.done?'اتقنتها · '+esc(sg.L[sg.i].n):'المستوى '+(sg.i+1)+' من '+sg.L.length+' · '+esc(sg.L[sg.i].n))+'</span>'+(sg.done?'':'<span class="muted num" style="font-size:12px">'+sg.in+' من '+sg.L[sg.i].d+' يوم</span>')+'</span>';
    return '<div class="card ic"><ul class="list tk"><li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="togglehab" data-arg="'+x.id+'" aria-label="'+(x.q?'امتنعت النهارده':'تمت')+'">'+(on?'✓':'')+'</button><span class="tx">'+(x.q?'🚫 ':'')+esc(x.t)+'<small class="num">'+sub+'</small>'+lv+'</span><span class="notetime hds">'+dots+'</span></li></ul></div>'}).join('');
}
function habitsPage0(k,d){return habsPage(k,d)}
function habitsPage(k,d){return (cgIn(k)?cgPage(k,d):'')+habitsPage0(k,d)}
function habsxView(){
  var f=ui.hf=ui.hf||{perm:true,n:30,lv:false,t:'',lvs:[],q:false}, ed=ui.hedit, tk=todayKey();
  var h='<div class="pgh"><b style="color:var(--camp)">العادات</b></div>';
  var seg=function(act,pairs,cur){return '<div class="seg" role="group" style="display:flex;width:100%">'+pairs.map(function(p){return '<button style="flex:1" data-act="hfset" data-arg="'+act+':'+p[0]+'" aria-pressed="'+(cur===p[0])+'">'+p[1]+'</button>'}).join('')+'</div>'};
  h+='<div class="card"><h2>'+(ed?'تعديل العادة':(f.q?'عادة جديدة للإبطال':'عادة جديدة'))+'</h2>'+
    '<div><span class="field-label">نوع العادة</span>'+seg('q',[['0','🔁 عادة أعملها'],['1','🚫 عادة أبطلها']],f.q?'1':'0')+'</div>'+'<label class="field-label" for="hbTx" style="margin-top:14px;display:block">'+(f.q?'اسم العادة اللي هتبطلها':'اسم العادة')+'</label><input type="text" id="hbTx" value="'+esc(f.t||'')+'" placeholder="'+(f.q?'مثلًا: التدخين / السكر / السوشيال ميديا':'مثلًا: قراءة ورد')+'" autocomplete="off">'+
    '<div style="margin-top:14px"><span class="field-label">'+(f.q?'مدة الامتناع':'المدة')+'</span>'+seg('perm',[['1','للأبد'],['0','فترة مؤقتة']],f.perm?'1':'0')+'</div>'+
    (f.perm?'':'<div style="margin-top:12px"><label class="field-label" for="hbN">عدد الأيام</label><input type="text" id="hbN" inputmode="numeric" value="'+f.n+'" autocomplete="off"><div class="row" style="margin-top:8px">'+[7,21,30,66,90].map(function(n){return '<button class="chip" data-act="hfset" data-arg="n:'+n+'" aria-pressed="'+(+f.n===n)+'">'+n+' يوم</button>'}).join('')+'</div></div>')+
    '<div style="margin-top:14px"><label class="field-label" for="hbR">تذكير يومي (اختياري)</label><input type="time" id="hbR" value="'+esc(f.r||'')+'" style="max-width:160px"></div>'+
    '<div style="margin-top:14px"><span class="field-label">المستويات (بإجمالي الأيام اللي '+(f.q?'امتنعت':'تعملها')+' فيها)</span>'+seg('lv',[['0','من غير مستويات'],['1','بمستويات']],f.lv?'1':'0')+'</div>'+
    (f.lv?'<div style="margin-top:10px">'+(f.lvs||[]).map(function(l,i){return '<div class="addmini" style="margin-bottom:8px"><input type="text" id="hbLn'+i+'" value="'+esc(l.n||'')+'" placeholder="المستوى '+(i+1)+'" aria-label="اسم المستوى '+(i+1)+'"><input type="text" id="hbLd'+i+'" inputmode="numeric" value="'+(l.d||'')+'" placeholder="أيام" aria-label="أيام المستوى" style="flex:0 0 76px;text-align:center"><button class="x" data-act="hfdellv" data-arg="'+i+'" aria-label="احذف المستوى">×</button></div>'}).join('')+((f.lvs||[]).length<6?'<button class="btn sm" data-act="hfaddlv">+ مستوى</button>':'')+'<p class="muted" style="font-size:12px;margin:8px 0 0">تنتقل للمستوى اللي بعده لما تكمّل أيامه (مش لازم ورا بعض).</p></div>':'')+
    '<div class="row" style="margin-top:16px"><button class="btn primary" data-act="hfsave">'+(ed?'حفظ التعديل':(f.q?'أضف عادة الإبطال':'أضف العادة'))+'</button>'+(ed?'<button class="btn" data-act="hfcancel">إلغاء</button>':'')+'</div></div>';
  var hb=(goals.habs||[]).slice().sort(function(a,b){var fa=habEnd(a)&&tk>habEnd(a)?1:0, fb=habEnd(b)&&tk>habEnd(b)?1:0; return fa-fb}), shownF=false;
  if(!hb.length) return h+'<div class="card"><div class="empty">مفيش عادات لسه. ابدأ بأول عادة من فوق.</div></div>';
  h+=hb.map(function(x){
    var e=habEnd(x), fin=e&&tk>e, pend=x.s&&tk<x.s, tot=habStreak(x.id), cur=habCur(x), bar='', info;
    if(e){
      var passed=Math.max(0,Math.min(x.n,Math.round((parse(tk)-parse(x.s))/864e5)+1)), left=Math.max(0,x.n-passed);
      var pct=Math.round(tot/x.n*100);
      bar='<div class="track" style="margin:10px 0 4px"><span style="width:'+Math.min(100,pct)+'%;background:var(--camp)"></span></div>';
      info=(x.q?'امتنعت ':'عملتها ')+tot+' من '+x.n+' يوم · '+pct+'%'+(fin?' · خلصت':' · باقي '+left+' يوم');
    }else info=(x.q?'امتنعت ':'عملتها ')+tot+' يوم'+(cur?' · '+cur+' ورا بعض':'');
    var lvs='', sg=habStage(x);
    if(sg){
      lvs='<div style="display:flex;gap:4px;margin:10px 0 6px;direction:rtl">'+sg.L.map(function(l,i){var c=sg.L.slice(0,i).reduce(function(a,b){return a+b.d},0), f=Math.max(0,Math.min(1,(sg.T-c)/l.d)); return '<div style="flex:'+l.d+';min-width:0"><div class="track" style="height:8px"><span style="width:'+Math.round(f*100)+'%;background:var(--camp)"></span></div><div class="muted" style="font-size:11px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:'+(i===sg.i&&!sg.done?'var(--camp)':'var(--muted)')+'">'+esc(l.n)+'</div></div>'}).join('')+'</div>'+
      '<div class="num" style="font-size:13px;color:var(--ink2)">'+(sg.done?'خلصت كل المستويات · '+sg.total+' يوم':'أنت في المستوى '+(sg.i+1)+' من '+sg.L.length+' ('+esc(sg.L[sg.i].n)+') · عملت '+sg.in+' من '+sg.L[sg.i].d+' · باقي '+sg.left+' يوم')+'</div>';
    }
    var pre=''; if(fin&&!shownF){shownF=true; pre='<div class="dh">عادات منتهية</div>'}
    return pre+'<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><b style="font-size:17px">'+(x.q?'🚫 ':'')+esc(x.t)+'</b><div class="muted" style="font-size:13px;margin-top:2px">'+(x.q?'عادة بتبطلها · ':'')+((x.perm||!x.n)?'للأبد':'مؤقتة '+x.n+' يوم')+(x.lv&&x.lv.length?' · '+x.lv.length+' مستويات':'')+(pend?' · تبدأ '+shortD(x.s):'')+(x.r?' · ⏰ '+esc(x.r):'')+'</div></div><span class="mact" style="display:flex"><button class="x" data-act="hfedit" data-arg="'+x.id+'" aria-label="تعديل">✎</button><button class="x" data-act="delhab" data-arg="'+x.id+'" aria-label="احذف">×</button></span></div>'+bar+'<div class="muted num" style="font-size:13px">'+info+'</div><div class="muted num" style="font-size:12px;margin-top:2px">أطول فترة ورا بعض '+habBest(x)+' يوم · آخر 30 يوم '+hab30(x)+' يوم</div>'+lvs+'</div>'}).join('');
  return h;
}
function rvPage(k,d){
  var r=d.rv||{}, rid='rvL'+k.replace(/-/g,'');
  var h='<div class="card"><h2>مراجعة اليوم</h2>';
  [['e','الطاقة'],['m','المزاج'],['f','التركيز']].forEach(function(x){
    h+='<div class="field-label" style="margin-top:12px">'+x[1]+'</div><div class="row" style="gap:6px">'+[1,2,3,4,5].map(function(n){return '<button class="chip num" data-act="rvset" data-arg="'+x[0]+':'+n+'" aria-pressed="'+(r[x[0]]===n)+'">'+n+'</button>'}).join('')+'</div>';
  });
  return h+'<label class="field-label" for="'+rid+'" style="margin-top:14px;display:block">أهم درس النهارده</label><textarea id="'+rid+'" rows="3" style="width:100%" placeholder="اكتب أهم حاجة اتعلمتها" aria-label="الدرس">'+esc(r.l||'')+'</textarea><div style="margin-top:12px"><button class="btn primary" data-act="rvsave">احفظ</button></div></div>';
}
function campCard(){
  var ci=campInfo(), c=goals.camp||{};
  if(!ci) return '<div class="card"><h2>معسكر مغلق</h2><label class="field-label" for="cmN">اسم المعسكر</label><input type="text" id="cmN" value="'+esc(dr().n)+'" placeholder="اسم المعسكر" autocomplete="off"><label class="field-label" for="cmD" style="margin-top:10px;display:block">عدد الأيام</label><input type="text" id="cmD" inputmode="numeric" value="'+esc(dr().d)+'" placeholder="90" autocomplete="off"><label class="field-label" for="cmT" style="margin-top:10px;display:block">الهدف الكبير</label><input type="text" id="cmT" value="'+esc(dr().t)+'" placeholder="الهدف اللي داخل عشانه" autocomplete="off">'+cmDraftGoals()+'<label class="field-label" for="cmR" style="margin-top:10px;display:block">تذكير يومي (اختياري)</label><input type="time" id="cmR" value="'+esc(dr().r)+'"><div style="margin-top:12px"><button class="btn primary" data-act="campstart">ابدأ المعسكر</button></div></div>';
  var pct=Math.min(100,Math.round(ci.n/c.d*100)), pr=campProg(c);
  function bar(v,col){return '<span class="track" style="display:block;margin:6px 0 14px"><span style="width:'+v+'%;background:'+col+'"></span></span>'}
  return '<div class="card"><h2>'+esc(c.n||'المعسكر')+' <small class="num">يوم '+Math.min(ci.n,c.d)+' من '+c.d+'</small></h2>'+(c.t?'<div style="font-size:16px;margin-bottom:12px">'+esc(c.t)+'</div>':'')+
    '<div class="muted num" style="font-size:13px">الوقت '+pct+'% · فاضل '+ci.left+' يوم</div>'+bar(pct,'var(--camp)')+
    '<div class="muted num" style="font-size:13px">تقدم الهدف '+pr+'%</div>'+bar(pr,'var(--pc-pray)')+
    '<div class="row" style="gap:8px;align-items:center;margin-bottom:12px"><label class="field-label" for="cmRt" style="margin:0">⏰ تذكير يومي</label><input type="time" id="cmRt" value="'+esc(c.r||'')+'" style="flex:0 0 110px"></div>'+
    (function(){var g=c.gs||[], td=days[todayKey()]||{}; return '<div class="field-label" style="margin:4px 0 6px">أهداف المعسكر (لكل يوم)'+(g.length?' <small class="num">'+pr+'%</small>':'')+'</div>'+
      (g.length?'<ul class="list tk">'+g.map(function(x){var q=campGStat(c,x), on=!!(td.cg&&td.cg[x.id]); return '<li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="campgt" data-arg="'+x.id+'" aria-label="تم النهارده">'+(on?'✓':'')+'</button><span class="tx">'+esc(x.t)+'<small class="num muted"> '+q.t+' من '+q.n+' يوم</small></span><button class="x" data-act="campgx" data-arg="'+x.id+'" aria-label="احذف">×</button></li>'}).join('')+'</ul><div class="muted" style="font-size:12px;margin-bottom:6px">العلامة بتعلّم النهارده بس. باقي الأيام من تاب اليوم ← أهداف المعسكر.</div>':'<div class="muted" style="font-size:13px;margin-bottom:6px">ضيف أهداف، وكل يوم من أيام المعسكر هتعلّمها من تاب اليوم.</div>')+
      '<div class="addmini" style="margin-bottom:12px"><input type="text" id="cmGn" placeholder="هدف جديد في المعسكر" aria-label="هدف المعسكر" data-enter="campgadd" autocomplete="off"><button class="btn primary" data-act="campgadd">أضف</button></div>'})()+'<div class="row" style="gap:8px">'+(c.gs&&c.gs.length?'':'<button class="btn sm" data-act="campp" data-arg="-10">−10%</button><button class="btn sm" data-act="campp" data-arg="10">+10%</button>')+'<button class="btn sm" data-act="campend">إنهاء المعسكر</button></div></div>';
}
function campStats(keys){
  var tk=todayKey(), ks=keys.filter(function(x){return x<=tk}), hb=goals.habs||[];
  var s={n:ks.length,e:[],m:[],f:[],best:null,worst:null,hd:0,ev:{}};
  ks.forEach(function(x){var d=days[x]; if(!d) return; var r=d.rv||{};
    if(r.e) s.e.push(r.e); if(r.m) s.m.push(r.m); if(r.f) s.f.push(r.f);
    if(r.e&&r.m&&r.f){var sc=r.e+r.m+r.f; if(!s.best||sc>s.best.sc) s.best={k:x,sc:sc}; if(!s.worst||sc<s.worst.sc) s.worst={k:x,sc:sc}}
    hb.forEach(function(h){if(habActive(h,x)&&d.hb&&d.hb[h.id]) s.hd++});
    (d.ev||[]).forEach(function(e){s.ev[e.k]=(s.ev[e.k]||0)+1});
  });
  var ha=0; ks.forEach(function(x){ha+=hb.filter(function(h){return habActive(h,x)}).length}); s.hp=ha?Math.round(s.hd/ha*100):null;
  return s;
}
function avgA(a){return a.length?Math.round(a.reduce(function(x,y){return x+y},0)/a.length*10)/10:null}
function campReview(keys,pkeys,mode){
  if(mode!=='week'&&mode!=='month') return '';
  var S=campStats(keys), Pv=campStats(pkeys);
  function row(l,a,b,suf){
    if(a===null) return '';
    var dl=(b===null)?0:a-b, ds=(Math.abs(dl)<0.05)?'':'<small class="num" style="color:var('+(dl>0?'--pc-pray':'--danger')+')">'+(dl>0?'+':'−')+Math.abs(Math.round(dl*10)/10)+'</small>';
    return '<li><span class="tx">'+l+'</span>'+ds+'<span class="meta num" style="font-size:16px;color:var(--ink)">'+a+(suf||'')+'</span></li>';
  }
  var rows=row('متوسط الطاقة',avgA(S.e),avgA(Pv.e),' / 5')+row('متوسط المزاج',avgA(S.m),avgA(Pv.m),' / 5')+row('متوسط التركيز',avgA(S.f),avgA(Pv.f),' / 5')+row('التزام العادات',S.hp,Pv.hp,'%');
  var evs=EVT.filter(function(x){return S.ev[x[0]]}).map(function(x){return '<span class="tag num">'+x[1]+' '+S.ev[x[0]]+'</span>'}).join('');
  if(!rows&&!evs) return '<div class="card"><h2>مراجعة المعسكر</h2><div class="empty">سجّل مراجعة يومك وعاداتك وهتظهر هنا مراجعة تلقائية.</div></div>';
  var notes=[]; if(S.best) notes.push('أحسن يوم: '+longDate(S.best.k)); if(S.worst&&S.best&&S.worst.k!==S.best.k) notes.push('أضعف يوم: '+longDate(S.worst.k));
  var ca=avgA(S.e.concat(S.m,S.f)), cp=avgA(Pv.e.concat(Pv.m,Pv.f)), vd='';
  if(ca!==null&&cp!==null) vd=ca>cp+0.1?'أداؤك أحسن من الفترة اللي فاتت.':ca<cp-0.1?'أداؤك أقل من الفترة اللي فاتت.':'أداؤك ثابت مقارنة بالفترة اللي فاتت.';
  if(S.hp!==null&&S.hp<50) vd+=(vd?' ':'')+'التزام العادات أقل من 50%، قلّل العادات أو ركّز على اتنين.';
  return '<div class="card"><h2>مراجعة المعسكر</h2><ul class="list">'+rows+'</ul>'+(evs?'<div class="subj-sum" style="margin-top:12px">'+evs+'</div>':'')+(notes.length?'<p class="muted" style="font-size:13px;margin:12px 0 0">'+notes.join(' · ')+'</p>':'')+(vd?'<p style="font-size:14px;margin:10px 0 0">'+vd+'</p>':'')+'</div>';
}

function goalsTop(){
  var mode=ui.gMode, pk=pKey(mode,ui.gAnchor), R=gRes(mode,pk), v=Object.assign({},R.v); v.taskRate=Math.min(100,v.taskRate); v.pray=Math.min(5,v.pray);
  var wk=(mode==='week'), per=wk?'الأسبوع':mode==='month'?'الشهر':'السنة';
  var title=gLbl(mode,pk), isCur=(pk===pKey(mode,todayKey()));
  var note=R.own?'':R.explicit?'موروثة من '+gLbl(mode,R.from):(wk?'':'محسوبة تلقائي');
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


function goalPct(x){var st=x.st||[]; if(!st.length) return glowC(x)?100:0; return Math.round(st.filter(function(y){return y.d}).length/st.length*100)}
function goalTime(x){if(!x.dl) return null; var tk=todayKey(), s0=x.s||tk, tot=Math.max(1,Math.round((parse(x.dl)-parse(s0))/864e5)), el=Math.round((parse(tk)-parse(s0))/864e5); return {left:Math.round((parse(x.dl)-parse(tk))/864e5), pct:Math.max(0,Math.min(100,Math.round(el/tot*100)))}}
function goalStat(x){var t=goalTime(x); if(!t||glowC(x)) return ''; var p=goalPct(x); if(t.left<0) return 'عدّى الميعاد بـ '+(-t.left)+' يوم'; return 'فاضل '+t.left+' يوم'+(p<t.pct-15?' · متأخر عن الخطة':' · ماشي كويس')}
function hzTag(x){return x.hz==='m'?'<span class="gtag">هدف الشهر</span>':x.hz==='y'?'<span class="gtag">هدف السنة</span>':''}
function wkRev(w){return (goals.wr&&goals.wr[w])||null}
function weekPage(k){
  if(k!==todayKey()) return '<div class="card"><h2>مراجعة الأسبوع</h2><div class="empty">مراجعة الأسبوع بتتلخّص في يوم النهارده. ارجع للنهارده تشوفها.</div><div style="margin-top:10px"><button class="btn sm" data-act="dtoday">ارجع للنهارده</button></div></div>';
  return weekCard(k);
}
function weekCard(k){
  if(ui.page) return '';
  var tk=todayKey(), ws=weekStart(tk), keys=[], i;
  for(i=0;i<7;i++) keys.push(addDays(ws,i));
  var el=keys.filter(function(x){return x<=tk}), pws=addDays(ws,-7), pel=[];
  for(i=0;i<el.length;i++) pel.push(addDays(pws,i));
  var A=agg(el), P=agg(pel), tr=[];
  el.forEach(function(x){var m=dayM(x); if(m.tracked) tr.push({k:x,s:m.score})});
  var h='<div class="card wk"><h2>الأسبوع ده <small class="num">'+rangeLabel(ws,addDays(ws,6))+'</small></h2>';
  if(!A.tracked){h+='<div class="muted" style="font-size:14px;margin:6px 0">لسه مفيش تسجيل الأسبوع ده. أول مهمة أو صلاة هتبدأ الملخص.</div>'}
  else{
    var av=Math.round(A.scoreSum/A.tracked), dl='';
    if(P.tracked){var d=av-Math.round(P.scoreSum/P.tracked); dl=d===0?'<div class="muted" style="font-size:13px">زي نفس الفترة الأسبوع اللي فات</div>':'<div style="font-size:13px;color:var('+(d>0?'--good':'--danger')+')">'+(d>0?'▲ أحسن':'▼ أقل')+' بـ '+Math.abs(d)+' نقطة من نفس الفترة الأسبوع اللي فات</div>'}
    h+='<div class="score-head"><div class="big num">'+av+'<small>%</small></div><div><div class="lvl">'+lvl(av)+'</div><div class="muted" style="font-size:13px;margin-top:2px">متوسط درجة اليوم (مهام + صلاة) · '+A.tracked+' من '+el.length+' يوم</div>'+dl+'</div></div>';
    if(tr.length>=2){
      var b=tr.slice().sort(function(a,c){return c.s-a.s})[0], w=tr.slice().sort(function(a,c){return a.s-c.s})[0];
      if(b.k!==w.k&&Math.round(b.s)!==Math.round(w.s)) h+='<div class="rw"><span>أحسن يوم</span><b>'+WD[wIdx(b.k)]+' · <span class="num">'+Math.round(b.s)+'%</span></b></div><div class="rw"><span>أضعف يوم</span><b>'+WD[wIdx(w.k)]+' · <span class="num">'+Math.round(w.s)+'%</span></b></div>';
    }
    h+='<div class="rw"><span>الصلاة</span><b class="num">'+A.pray+' من '+((elapsedN(el)||1)*5)+'</b></div><div class="rw"><span>المهام</span><b class="num">'+A.done+' من '+A.total+'</b></div>';
  }
  var cn=carryList().length; if(cn) h+='<div class="rw"><span>مهام متراكمة</span><b class="num">'+cn+'</b></div>';
  var gs=(goals.g||[]).filter(function(x){return !glowC(x)&&(x.hz||x.dl||(x.st&&x.st.length))}).sort(function(a,c){return (a.dl||'9')<(c.dl||'9')?-1:1}).slice(0,3);
  gs.forEach(function(x){var p=goalPct(x), st=goalStat(x); h+='<div class="gl"><div style="display:flex;justify-content:space-between;gap:8px"><span>'+esc(x.t)+hzTag(x)+'</span><b class="num">'+p+'%</b></div><div class="track"><span style="width:'+p+'%;background:var(--glow)"></span></div>'+(st?'<div class="muted" style="font-size:12px;margin-top:4px">'+st+'</div>':'')+'</div>'});
  var pr=wkRev(pws); if(pr&&pr.n) h+='<div class="nudge">قرّرت الأسبوع اللي فات: «'+esc(pr.n)+'»</div>';
  var cr=wkRev(ws), isFri=parse(tk).getDay()===5;
  if(ui.wrOpen){
    h+='<label class="field-label" for="wrW">إيه اللي نجح الأسبوع ده؟</label><textarea id="wrW" maxlength="400">'+esc(ui.wrW!==undefined?ui.wrW:(cr&&cr.w)||'')+'</textarea><label class="field-label" for="wrN">إيه اللي هغيّره الأسبوع الجاي؟</label><textarea id="wrN" maxlength="400">'+esc(ui.wrN!==undefined?ui.wrN:(cr&&cr.n)||'')+'</textarea><div style="display:flex;gap:8px"><button class="btn primary" data-act="wrsave">حفظ المراجعة</button><button class="btn" data-act="wrcancel">إلغاء</button></div>';
  }else{
    if(cr&&(cr.w||cr.n)) h+='<div class="rw" style="display:block">'+(cr.w?'<div><span class="muted">نجح: </span>'+esc(cr.w)+'</div>':'')+(cr.n?'<div style="margin-top:4px"><span class="muted">هغيّر: </span>'+esc(cr.n)+'</div>':'')+'</div>';
    else if(isFri) h+='<div class="nudge">النهارده آخر يوم في الأسبوع. خد دقيقتين وراجعه.</div>';
    h+='<div style="margin-top:10px"><button class="btn'+((isFri&&!cr)?' primary':'')+'" data-act="wropen">'+(cr?'عدّل مراجعة الأسبوع':'مراجعة الأسبوع')+'</button></div>';
  }
  return h+'</div>';
}
function wrCard(ws){var r=wkRev(ws); if(!r||(!r.w&&!r.n)) return ''; return '<div class="card"><h2>مراجعة الأسبوع</h2>'+(r.w?'<div style="margin-top:6px"><span class="muted">نجح: </span>'+esc(r.w)+'</div>':'')+(r.n?'<div style="margin-top:6px"><span class="muted">قرّرت تغيّر: </span>'+esc(r.n)+'</div>':'')+'</div>'}
function glowProg(x,on){
  var st=x.st||[]; if(!st.length&&!x.dl) return '';
  var p=goalPct(x), h='';
  if(st.length) h+='<span class="track" style="display:block;margin-top:8px;height:6px"><span style="width:'+p+'%;background:var(--glow)"></span></span><small class="muted num" style="display:block;margin-top:3px">'+st.filter(function(y){return y.d}).length+' من '+st.length+' خطوات · '+p+'%</small>';
  var sx=goalStat(x); if(sx&&!on) h+='<small class="muted" style="display:block;margin-top:2px">'+sx+'</small>';
  if(st.length&&!on) h+=st.map(function(y){return '<button class="stp'+(y.d?' on':'')+'" data-act="togglestep" data-arg="'+x.id+'|'+y.id+'">'+(y.d?'☑ ':'☐ ')+esc(y.t)+'</button>'}).join('');
  return h;
}
function glowView(){
  var g=goals.g||[], pend=g.filter(function(x){return !glowC(x)}), dn=g.filter(function(x){return glowC(x)}).sort(function(a,b){return glowC(a)<glowC(b)?1:-1});
  function li(x,on){return '<li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="toggleglow" data-arg="'+x.id+'" aria-label="\u062a\u0645">'+(on?'\u2713':'')+'</button><span class="tx"'+(on?' style="color:var(--ink2)"':'')+'>'+esc(x.t)+hzTag(x)+(x.ls?'<br><small class="muted">آخر خطوة: '+esc(x.ls)+'</small>':'')+(x.nx&&!on?'<br><small class="muted">الجاية: '+esc(x.nx)+'</small>':'')+glowProg(x,on)+'</span>'+(on?'<span class="meta num">'+shortD(glowC(x))+'</span>':(x.r?'<span class="meta num">⏰ '+esc(x.r)+'</span>':''))+'<button class="x ed" data-act="edit" data-arg="glow:'+x.id+'" aria-label="تعديل">✎</button><button class="x" data-act="delglow" data-arg="'+x.id+'" aria-label="\u0627\u062d\u0630\u0641">\u00d7</button></li>'}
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
  h+='<div class="card"><h2>حالة الاتصال</h2><div id="cnBody">'+connBody()+'</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" data-act="retrynow">إعادة المحاولة الآن</button></div></div>';
  return h;
}
function settingsView(){
  var n=pending();
  var h='<div class="pgh"><b>الإعدادات</b></div>';
  h+='<div class="card"><h2>حالة الاتصال</h2><div id="cnBody">'+connBody()+'</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" data-act="retrynow">إعادة المحاولة الآن</button></div></div>';
  h+='<div class="card"><h2>الإشعارات</h2><div class="muted" style="font-size:13px;margin-top:8px">تذكيرات الصلاة والأوراد بتتجدول على الموبايل نفسه، وبتشتغل والتطبيق مقفول.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn primary" data-act="notif">تفعيل الإشعارات</button><button class="btn" data-act="notifstatus">حالة الإشعارات</button></div></div>';
  if(window.yawmiAlarmState){
  h+='<div class="card"><h2>منبه المواعيد</h2><div id="alarmBody" class="muted" style="font-size:13px;margin-top:8px">جارٍ الفحص…</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="alarmtest">جرّب التنبيه دلوقتي</button><button class="btn" data-act="alarmset">إعدادات الشاشة الكاملة</button></div></div>';
  }

  h+='<div class="card"><h2>الحفظ والمزامنة</h2>'+
     '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="exportdata">تصدير نسخة احتياطية</button><button class="btn" data-act="importdata">استيراد نسخة</button></div>'+
     '<input type="file" id="impF" accept=".json,application/json" hidden>'+
     '<div class="muted" style="font-size:13px;margin-top:10px">'+(n?('مستني يرفع: '+n+' تعديل. سيب التطبيق مفتوح على النت لحد ما يخلص.'):'كل حاجة متزامنة مع حسابك.')+'</div></div>';
  h+='<div class="card"><h2>مشاركة البيانات</h2><div class="muted" style="font-size:13px;margin-top:8px">اختار كل البيانات أو أقسام معينة، وابعتها لأي مكان بنفسك.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="shareopen">مشاركة البيانات</button></div></div>';
  h+='<div class="card"><h2>المظهر</h2><button class="btn" data-act="theme" style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;gap:10px"><span>المظهر</span><b id="themeL" style="font-weight:500;color:var(--accent)"></b></button></div>';
  h+='<div class="card"><h2>الحساب</h2>'+
     '<div class="muted" style="font-size:13px;margin-top:8px">الخروج بيرجّعك لشاشة الدخول. بياناتك بتفضل على الجهاز زي ما هي، ومفيش حاجة بتتمسح.</div>'+
     '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="logout">تسجيل الخروج</button></div>'+
     '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><button class="btn" data-act="wipelocal" style="color:var(--danger)">مسح بيانات الجهاز</button><div class="muted" style="font-size:12px;margin-top:6px">ده بيمسح اللي محفوظ على الموبايل بس، واللي متزامن بيرجع لما تدخل تاني.</div></div></div>';
  return h;
}
function goalsView(){return glowView()}
