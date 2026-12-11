/* The tasks that piled up from earlier days: the banner, moving one forward, and the page that
   shows them by period. */

export interface CarryDeps {
  MONTHS: any;
  addDays: any;
  carryList: any;
  days: any;
  editDay: any;
  esc: any;
  longDate: any;
  meter: any;
  rangeLabel: any;
  shortD: any;
  todayKey: any;
  ui: any;
  uid: any;
  weekStart: any;
}

export function carry(P: CarryDeps) {
function carryLink(){var n=P.carryList().length; return n?'<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><span>فيه <b class="num">'+n+'</b> مهمة متراكمة من أيام فاتت</span><button class="btn sm primary" data-act="gocarry">افتحها</button></div></div>':''}
function carryMove(k,id?,to?){
  var d=P.editDay(k), td=P.editDay(to||P.todayKey()), n=0;
  d.tasks.forEach(function(t){
    if(t.mv||t.d||(id&&t.id!==id)) return;
    t.mv=true; n++;
    if(!td.tasks.some(function(x){return x.t===t.t})) td.tasks.push({id:P.uid(),t:t.t,k:t.k||'other',d:false,c:Date.now(),r:null,fr:k});
  });
  return n;
}
function carryPage(){
  var L=P.carryList(), h='<div class="card"><h2>مهام متراكمة'+(L.length?' <small class="num">'+L.length+'</small>':'')+'</h2>';
  if(!L.length) return h+'<div class="empty">مفيش مهام متراكمة. كله اتنفذ أو اترحّل ✓</div></div>';
  h+='<div class="row" style="gap:8px;margin:6px 0 4px"><button class="btn sm primary" data-act="cmvall">رحّل الكل لليوم</button></div>';
  var by={}; L.forEach(function(o){(by[o.k]=by[o.k]||[]).push(o.t)});
  Object.keys(by).sort().reverse().forEach(function(k){
    h+='<div class="muted" style="font-size:13px;margin:14px 0 4px">'+P.longDate(k)+'</div><ul class="list tk">'+by[k].map(function(t){
      var a=k+'|'+t.id;
      return '<li><button class="check" role="checkbox" aria-checked="false" data-act="ctoggle" data-arg="'+a+'" aria-label="تمت"></button><span class="tx"><span class="tt">'+P.esc(t.t)+'</span></span><button class="x ed" data-act="cmv" data-arg="'+a+'" aria-label="رحّلها لليوم" title="رحّلها لليوم">↪</button><button class="x" data-act="cdel" data-arg="'+a+'" aria-label="احذف">×</button></li>';
    }).join('')+'</ul>';
  });
  return h+'</div>';
}
function carryReview(keys,mode){
  var tot=0,und=0,open=0,mvd=0,grp={},ord=[];
  keys.forEach(function(k){var d=P.days[k]; if(!d) return;
    var g=mode==='month'?P.weekStart(k):mode==='year'?k.slice(0,7):k, u=0;
    d.tasks.forEach(function(t){if(t.fr) return; tot++; if(!t.d){und++; u++; if(t.mv) mvd++; else open++}});
    if(!(g in grp)){grp[g]=0; ord.push(g)} grp[g]+=u;
  });
  if(!und) return '';
  var mx=0; ord.forEach(function(g){mx=Math.max(mx,grp[g])});
  var lab=function(g){return mode==='month'?P.rangeLabel(g,P.addDays(g,6)):mode==='year'?P.MONTHS[+g.slice(5,7)-1]:P.shortD(g)};
  var op=!!P.ui.carryOpen;
  var h='<div class="card"><button class="fold" data-act="carrytog" aria-expanded="'+op+'" style="padding:0 0 4px"><span class="fold-t"><b>المهام المتراكمة</b><small class="num">'+und+' من '+tot+'</small></span><i class="chev'+(op?' open':'')+'">‹</i></button><div class="muted" style="font-size:13px;margin-bottom:8px">اتأجّلت: '+mvd+' · لسه مفتوحة: '+open+(op?'':' · اضغط لعرض التفاصيل')+'</div>';
  if(mode!=='day'&&ord.length>1) h+=ord.map(function(g){return P.meter(lab(g),'--task',grp[g]+' مهمة',mx?grp[g]/mx*100:0)}).join('');
  if(op){
    var ks=keys.filter(function(k){return P.days[k]&&P.days[k].tasks.some(function(t){return !t.fr&&!t.d})}).sort();
    h+='<div style="margin-top:12px">'+ks.map(function(k){
      return '<div class="dh">'+P.longDate(k)+'</div><ul class="list">'+P.days[k].tasks.filter(function(t){return !t.fr&&!t.d}).map(function(t){
        var a2=k+'|'+t.id; return '<li><span class="tx"><span class="tt">'+P.esc(t.t)+'</span></span><span class="tag">'+(t.mv?'اتأجّلت':'مفتوحة')+'</span>'+(t.mv?'':'<button class="x ed" data-act="cmv" data-arg="'+a2+'" aria-label="رحّلها لليوم" title="رحّلها لليوم">↪</button>')+'<button class="x" data-act="cdel" data-arg="'+a2+'" aria-label="احذف">×</button></li>'}).join('')+'</ul>'}).join('')+'</div>';
  }
  return h+'</div>';
}
  return { carryLink, carryMove, carryPage, carryReview };
}
