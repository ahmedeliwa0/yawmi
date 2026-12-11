/* The camp's numbers: what the days add up to, and the comparison against the period before. */

export interface CampStatsDeps {
  EVT: any;
  days: any;
  goals: any;
  habActive(x: any, k: string): boolean;
  longDate(k: string): string;
  todayKey(): string;
}

export function campStats(P: CampStatsDeps) {
function campStats(keys): any {
  var tk=P.todayKey(), ks=keys.filter(function(x){return x<=tk}), hb=P.goals.habs||[];
  var s: any = {n:ks.length,e:[],m:[],f:[],best:null,worst:null,hd:0,ev:{}};
  ks.forEach(function(x){var d=P.days[x]; if(!d) return; var r=d.rv||{};
    if(r.e) s.e.push(r.e); if(r.m) s.m.push(r.m); if(r.f) s.f.push(r.f);
    if(r.e&&r.m&&r.f){var sc=r.e+r.m+r.f; if(!s.best||sc>s.best.sc) s.best={k:x,sc:sc}; if(!s.worst||sc<s.worst.sc) s.worst={k:x,sc:sc}}
    hb.forEach(function(h){if(P.habActive(h,x)&&d.hb&&d.hb[h.id]) s.hd++});
    (d.ev||[]).forEach(function(e){s.ev[e.k]=(s.ev[e.k]||0)+1});
  });
  var ha=0; ks.forEach(function(x){ha+=hb.filter(function(h){return P.habActive(h,x)}).length}); s.hp=ha?Math.round(s.hd/ha*100):null;
  return s;
}
function avgA(a){return a.length?Math.round(a.reduce(function(x,y){return x+y},0)/a.length*10)/10:null}
function campReview(keys,pkeys,mode){
  if(mode!=='week'&&mode!=='month') return '';
  var S=campStats(keys), Pv=campStats(pkeys);
  function row(l,a?,b?,suf?){
    if(a===null) return '';
    var dl=(b===null)?0:a-b, ds=(Math.abs(dl)<0.05)?'':'<small class="num" style="color:var('+(dl>0?'--pc-pray':'--danger')+')">'+(dl>0?'+':'−')+Math.abs(Math.round(dl*10)/10)+'</small>';
    return '<li><span class="tx">'+l+'</span>'+ds+'<span class="meta num" style="font-size:16px;color:var(--ink)">'+a+(suf||'')+'</span></li>';
  }
  var rows=row('متوسط الطاقة',avgA(S.e),avgA(Pv.e),' / 5')+row('متوسط المزاج',avgA(S.m),avgA(Pv.m),' / 5')+row('متوسط التركيز',avgA(S.f),avgA(Pv.f),' / 5')+row('التزام العادات',S.hp,Pv.hp,'%');
  var evs=P.EVT.filter(function(x){return S.ev[x[0]]}).map(function(x){return '<span class="tag num">'+x[1]+' '+S.ev[x[0]]+'</span>'}).join('');
  if(!rows&&!evs) return '<div class="card"><h2>مراجعة المعسكر</h2><div class="empty">سجّل مراجعة يومك وعاداتك وهتظهر هنا مراجعة تلقائية.</div></div>';
  var notes=[]; if(S.best) notes.push('أحسن يوم: '+P.longDate(S.best.k)); if(S.worst&&S.best&&S.worst.k!==S.best.k) notes.push('أضعف يوم: '+P.longDate(S.worst.k));
  var ca=avgA(S.e.concat(S.m,S.f)), cp=avgA(Pv.e.concat(Pv.m,Pv.f)), vd='';
  if(ca!==null&&cp!==null) vd=ca>cp+0.1?'أداؤك أحسن من الفترة اللي فاتت.':ca<cp-0.1?'أداؤك أقل من الفترة اللي فاتت.':'أداؤك ثابت مقارنة بالفترة اللي فاتت.';
  if(S.hp!==null&&S.hp<50) vd+=(vd?' ':'')+'التزام العادات أقل من 50%، قلّل العادات أو ركّز على اتنين.';
  return '<div class="card"><h2>مراجعة المعسكر</h2><ul class="list">'+rows+'</ul>'+(evs?'<div class="subj-sum" style="margin-top:12px">'+evs+'</div>':'')+(notes.length?'<p class="muted" style="font-size:13px;margin:12px 0 0">'+notes.join(' · ')+'</p>':'')+(vd?'<p style="font-size:14px;margin:10px 0 0">'+vd+'</p>':'')+'</div>';
}
  return { campStats, avgA, campReview };
}
