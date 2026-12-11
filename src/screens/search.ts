/* Search across everything: tasks, notes, appointments, expenses, moments, subjects and files. */

export interface SearchDeps {
  days: any;
  esc(s: any): string;
  goals: any;
  longDate(k: string): string;
  moms: any;
  stSize(n: number): string;
  studyData(): any;
  ui: any;
}

export function search(P: SearchDeps) {
function sqNorm(s){
  return String(s||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
}
function searchHits(q){
  var nq=sqNorm(q); if(nq.length<2) return [];
  var out=[], add=function(k,kind,txt,extra?,act?,arg?){ out.push({k:k||'',kind:kind,txt:String(txt||''),extra:extra||'',act:act||'sjump',arg:arg===undefined?(k||''):arg}) };
  var hit=function(s){ return sqNorm(s).indexOf(nq)>=0 };
  Object.keys(P.days).forEach(function(k){
    var d=P.days[k]; if(!d) return;
    (d.tasks||[]).forEach(function(t){ if(hit(t.t)) add(k,'مهمة',t.t,t.d?'خلصت':'مفتوحة') });
    (d.notes||[]).forEach(function(x){ if(hit(x.t)) add(k,'ملاحظة',x.t,x.at||'') });
    (d.evs||[]).forEach(function(e){ if(hit(e.t)) add(k,'موعد',e.t,'') });
    (d.expenses||[]).forEach(function(x){ if(hit(x.n)||hit(x.c)) add(k,'مصروف',(x.n||x.c||''),x.a?String(x.a):'') });
    (d.ev||[]).forEach(function(x){ if(hit(x.txt)) add(k,'تسجيل',x.txt,'') });
  });
  Object.keys(P.moms).forEach(function(id){ var m=P.moms[id]; if(hit(m.t)) add(m.k,'لحظة',m.t,m.at||'') });
  (P.goals.g||[]).forEach(function(x){ if(hit(x.t)) add('','هدف',x.t,'','sggoals','') });
  (P.goals.habs||[]).forEach(function(x){ if(hit(x.t)) add('','عادة',x.t,'','sggoals','') });
  var sd=P.studyData();
  sd.subs.forEach(function(s){ if(hit(s.name)) add('','مادة',s.name,s.exam?P.longDate(s.exam):'','sgstudy','') });
  sd.files.forEach(function(f){ if(hit(f.name)) add('','ملف',f.name,P.stSize(f.size),'sgstudy','') });
  return out.sort(function(a,b){ return (b.k||'')<(a.k||'')?-1:(b.k||'')>(a.k||'')?1:0 }).slice(0,80);
}
function searchBody(q){
  if(sqNorm(q).length<2) return '<div class="card srlist"><div class="srnote">اكتب حرفين على الأقل. البحث بيلف على كل المهام والملاحظات والمواعيد والمصروفات واللحظات والمواد، من أول يوم لآخر يوم.</div></div>';
  var hits=searchHits(q);
  if(!hits.length) return '<div class="card srlist"><div class="srnote">مفيش حاجة فيها «'+P.esc(q)+'».</div></div>';
  var h='<div class="card srlist">'+hits.map(function(x){
    return '<button class="srhit" data-act="'+x.act+'" data-arg="'+P.esc(x.arg)+'"><span class="srkind">'+x.kind+'</span><span class="st">'+P.esc(x.txt)+'</span><span class="sd num">'+(x.k?P.longDate(x.k):P.esc(x.extra))+'</span></button>';
  }).join('')+'</div>';
  h+='<div class="muted" style="font-size:11.5px;padding:2px 4px">'+hits.length+' نتيجة</div>';
  return h;
}
function searchView(){
  var q=P.ui.sq||'';
  return '<div class="pgh"><b>بحث</b></div>'+
    '<div class="card"><div class="sqbox"><span class="si"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></span>'+
    '<input type="search" id="sq" value="'+P.esc(q)+'" placeholder="مهمة، ملاحظة، موعد، ملف…" autocomplete="off" enterkeyhint="search"></div></div>'+
    '<div id="sres">'+searchBody(q)+'</div>';
}
  return { sqNorm, searchHits, searchBody, searchView };
}
