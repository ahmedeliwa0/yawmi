/* The camp card and the camp screen: the days left, the goal progress, the daily goals, and the
   card that summarises a finished camp. */

export interface CampViewDeps {
  campGStat: any;
  campInfo: any;
  campProg: any;
  campSum: any;
  campSumLine: any;
  cmDraftGoals: any;
  days: any;
  dr: any;
  esc: any;
  goals: any;
  longDate: any;
  shortD: any;
  todayKey: any;
}

export function campView(P: CampViewDeps) {
function campStatsCard(Z,len){
  var row=function(l,v){return v==null?'':'<li><span class="tx">'+l+'</span><span class="meta num" style="font-size:16px;color:var(--ink)">'+v+'</span></li>'};
  var evs='';
  var gr=(Z.g&&Z.g.length)?row('أهداف المعسكر (نسبة التنفيذ)',Z.gp+'%')+Z.g.map(function(g){return row('· '+P.esc(g.t),g.x+' من '+g.n+' يوم')}).join(''):'';
  var rows=row('الأيام المسجلة',Z.tr+' من '+len)+row('متوسط درجة اليوم',Z.avg==null?null:Z.avg+'%')+row('المهام',Z.total?Z.done+' من '+Z.total:null)+row('الصلوات',Z.pray+' ('+(Math.round(Z.pray/len*10)/10)+' في اليوم)')+gr+
    row('متوسط الطاقة',Z.e==null?null:Z.e+' / 5')+row('متوسط المزاج',Z.m==null?null:Z.m+' / 5')+row('متوسط التركيز',Z.f==null?null:Z.f+' / 5')+row('التزام العادات',Z.hp==null?null:Z.hp+'%')+
    row('المصروفات',Z.spend?Z.spend+' ج':null)+row('الرحلات',Z.bikeKm?Z.bikeKm+' كم':null)+row('أحسن يوم',Z.best?P.longDate(Z.best):null)+row('أضعف يوم',(Z.worst&&Z.worst!==Z.best)?P.longDate(Z.worst):null);
  return '<div class="card"><h2>إحصائيات المعسكر</h2><div class="muted" style="font-size:13px;margin-bottom:6px">كل اللي حصل في أيام المعسكر: المهام والصلاة والعادات والمراجعة والصرف وغيرهم.</div><ul class="list">'+rows+'</ul>'+(evs?'<div class="subj-sum" style="margin-top:12px">'+evs+'</div>':'')+'</div>';
}
function campView(){
  var ci=P.campInfo(), c=P.goals.camp, h='<div class="pg" style="--pc:var(--camp)">'+campCard();
  if(ci){
    var len=Math.min(ci.n,+c.d);
    h+=campStatsCard(P.campSum(c,len),len);
    if(ci.n>c.d) h+='<div class="card"><div class="muted">مدة المعسكر خلّصت. اضغط "إنهاء المعسكر" عشان نتيجته تتحفظ في السجل.</div></div>';
  }
  var hist=P.goals.camps||[];
  h+='<div class="card"><h2>معسكرات فاتت <small class="num">'+hist.length+'</small></h2>';
  if(!hist.length) h+='<div class="empty">لما تنهي معسكر هتتحفظ نتيجته هنا.</div>';
  else h+='<ul class="list">'+hist.map(function(x,i){return {x:x,i:i}}).reverse().map(function(o){var x=o.x;
    return '<li style="display:block"><div class="row" style="justify-content:space-between"><b>'+P.esc(x.n||'معسكر')+'</b><button class="x" data-act="delcamp" data-arg="'+o.i+'" aria-label="احذف">×</button></div><div class="muted num" style="font-size:13px">'+P.shortD(x.s)+' ← '+P.shortD(x.e)+' · '+x.len+' من '+x.d+' يوم · تقدّم الهدف '+(x.p||0)+'%</div>'+(x.t?'<div style="font-size:14px">'+P.esc(x.t)+'</div>':'')+((x.z&&x.z.g&&x.z.g.length)?'<div class="muted" style="font-size:13px;margin-top:4px">'+x.z.g.map(function(g){return P.esc(g.t)+' '+g.x+'/'+g.n}).join(' · ')+'</div>':'')+'<div class="muted num" style="font-size:13px;margin-top:4px">'+P.campSumLine(x.z,x.len)+'</div></li>'}).join('')+'</ul>';
  return h+'</div></div>';
}
function campCard(){
  var ci=P.campInfo(), c=P.goals.camp||{};
  if(!ci) return '<div class="card"><h2>معسكر مغلق</h2><label class="field-label" for="cmN">اسم المعسكر</label><input type="text" id="cmN" value="'+P.esc(P.dr().n)+'" placeholder="اسم المعسكر" autocomplete="off"><label class="field-label" for="cmD" style="margin-top:10px;display:block">عدد الأيام</label><input type="text" id="cmD" inputmode="numeric" value="'+P.esc(P.dr().d)+'" placeholder="90" autocomplete="off"><label class="field-label" for="cmT" style="margin-top:10px;display:block">الهدف الكبير</label><input type="text" id="cmT" value="'+P.esc(P.dr().t)+'" placeholder="الهدف اللي داخل عشانه" autocomplete="off">'+P.cmDraftGoals()+'<label class="field-label" for="cmR" style="margin-top:10px;display:block">تذكير يومي (اختياري)</label><input type="time" id="cmR" value="'+P.esc(P.dr().r)+'"><div style="margin-top:12px"><button class="btn primary" data-act="campstart">ابدأ المعسكر</button></div></div>';
  var pct=Math.min(100,Math.round(ci.n/c.d*100)), pr=P.campProg(c);
  function bar(v,col){return '<span class="track" style="display:block;margin:6px 0 14px"><span style="width:'+v+'%;background:'+col+'"></span></span>'}
  return '<div class="card"><h2>'+P.esc(c.n||'المعسكر')+' <small class="num">يوم '+Math.min(ci.n,c.d)+' من '+c.d+'</small></h2>'+(c.t?'<div style="font-size:16px;margin-bottom:12px">'+P.esc(c.t)+'</div>':'')+
    '<div class="muted num" style="font-size:13px">الوقت '+pct+'% · فاضل '+ci.left+' يوم</div>'+bar(pct,'var(--camp)')+
    '<div class="muted num" style="font-size:13px">تقدم الهدف '+pr+'%</div>'+bar(pr,'var(--pc-pray)')+
    '<div class="row" style="gap:8px;align-items:center;margin-bottom:12px"><label class="field-label" for="cmRt" style="margin:0">⏰ تذكير يومي</label><input type="time" id="cmRt" value="'+P.esc(c.r||'')+'" style="flex:0 0 110px"></div>'+
    (function(){var g=c.gs||[], td=P.days[P.todayKey()]||{}; return '<div class="field-label" style="margin:4px 0 6px">أهداف المعسكر (لكل يوم)'+(g.length?' <small class="num">'+pr+'%</small>':'')+'</div>'+
      (g.length?'<ul class="list tk">'+g.map(function(x){var q=P.campGStat(c,x), on=!!(td.cg&&td.cg[x.id]); return '<li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="campgt" data-arg="'+x.id+'" aria-label="تم النهارده">'+(on?'✓':'')+'</button><span class="tx">'+P.esc(x.t)+'<small class="num muted"> '+q.t+' من '+q.n+' يوم</small></span><button class="x" data-act="campgx" data-arg="'+x.id+'" aria-label="احذف">×</button></li>'}).join('')+'</ul><div class="muted" style="font-size:12px;margin-bottom:6px">العلامة بتعلّم النهارده بس. باقي الأيام من تاب اليوم ← أهداف المعسكر.</div>':'<div class="muted" style="font-size:13px;margin-bottom:6px">ضيف أهداف، وكل يوم من أيام المعسكر هتعلّمها من تاب اليوم.</div>')+
      '<div class="addmini" style="margin-bottom:12px"><input type="text" id="cmGn" placeholder="هدف جديد في المعسكر" aria-label="هدف المعسكر" data-enter="campgadd" autocomplete="off"><button class="btn primary" data-act="campgadd">أضف</button></div>'})()+'<div class="row" style="gap:8px">'+(c.gs&&c.gs.length?'':'<button class="btn sm" data-act="campp" data-arg="-10">−10%</button><button class="btn sm" data-act="campp" data-arg="10">+10%</button>')+'<button class="btn sm" data-act="campend">إنهاء المعسكر</button></div></div>';
}
  return { campStatsCard, campView, campCard };
}
