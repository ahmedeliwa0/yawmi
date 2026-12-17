/* The habits list on a day, and the page that manages habits: the type, the length, the levels,
   and each habit with its progress. */

export interface HabitsViewDeps {
  addDays: any;
  cgIn: any;
  cgPage: any;
  esc: any;
  goals: any;
  hab30: any;
  habActive: any;
  habBest: any;
  habCur: any;
  habDone: any;
  habEnd: any;
  habStage: any;
  habStreak: any;
  lock: any;
  parse: any;
  shortD: any;
  todayKey: any;
  ui: any;
}

export function habitsView(P: HabitsViewDeps) {
function habsActive(k){return (P.goals.habs||[]).filter(function(x){return P.habActive(x,k)})}
function habsPage(k,d){
  var hb=habsActive(k), dn=hb.filter(function(x){return d.hb&&d.hb[x.id]}).length;
  var h='<div class="card"><h2>العادات <small class="num">'+(hb.length?dn+' من '+hb.length:'')+'</small></h2><button class="btn" data-act="tab" data-arg="habsx" style="width:100%">إدارة العادات وتخصيصها ‹</button></div>';
  if(!hb.length) return h+'<div class="card"><div class="empty">مفيش عادات شغالة في اليوم ده.</div></div>';
  return h+hb.map(function(x){
    var v=d.hb&&d.hb[x.id], on=!!v, s=P.habStreak(x.id), dots='', sub;
    for(var i=6;i>=0;i--){var dk=P.addDays(P.todayKey(),-i); dots+='<i class="hd'+(P.habDone(x,dk)?' on':'')+'"></i>'}
    if(!x.perm&&x.s&&x.n){var dn2=Math.min(x.n,Math.round((P.parse(k)-P.parse(x.s))/864e5)+1); sub='يوم '+dn2+' من '+x.n}
    else sub=s?(x.q?'امتنعت '+s+' يوم':'عملتها '+s+' يوم'):'لسه ما بدأتش';
    var sg=P.habStage(x), lv='';
    if(sg) lv='<span class="hlv"><span class="tag">'+(sg.done?'اتقنتها · '+P.esc(sg.L[sg.i].n):'المستوى '+(sg.i+1)+' من '+sg.L.length+' · '+P.esc(sg.L[sg.i].n))+'</span>'+(sg.done?'':'<span class="muted num" style="font-size:12px">'+sg.in+' من '+sg.L[sg.i].d+' يوم</span>')+'</span>';
    return '<div class="card ic"><ul class="list tk"><li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="togglehab" data-arg="'+x.id+'" aria-label="'+(x.q?'امتنعت النهارده':'تمت')+'">'+(on?'✓':'')+'</button><span class="tx">'+(x.q?'🚫 ':'')+P.esc(x.t)+'<small class="num">'+sub+'</small>'+lv+'</span><span class="notetime hds">'+dots+'</span></li></ul></div>'}).join('');
}
function habitsPage0(k,d){return habsPage(k,d)}
function habitsPage(k,d){
  var g=P.lock.gateBody(P.esc); if(g) return g;
  return (P.cgIn(k)?P.cgPage(k,d):'')+habitsPage0(k,d);
}
function habsxView(){
  var g=P.lock.gate(P.esc); if(g) return g;
  return habsxView0();
}
function habsxView0(){
  var f=P.ui.hf=P.ui.hf||{perm:true,n:30,lv:false,t:'',lvs:[],q:false}, ed=P.ui.hedit, tk=P.todayKey();
  var h='<div class="pgh"><b style="color:var(--camp)">العادات</b></div>'+P.lock.strip(P.esc);
  var seg=function(act,pairs,cur){return '<div class="seg" role="group" style="display:flex;width:100%">'+pairs.map(function(p){return '<button style="flex:1" data-act="hfset" data-arg="'+act+':'+p[0]+'" aria-pressed="'+(cur===p[0])+'">'+p[1]+'</button>'}).join('')+'</div>'};
  h+='<div class="card"><h2>'+(ed?'تعديل العادة':(f.q?'عادة جديدة للإبطال':'عادة جديدة'))+'</h2>'+
    '<div><span class="field-label">نوع العادة</span>'+seg('q',[['0','🔁 عادة أعملها'],['1','🚫 عادة أبطلها']],f.q?'1':'0')+'</div>'+'<label class="field-label" for="hbTx" style="margin-top:14px;display:block">'+(f.q?'اسم العادة اللي هتبطلها':'اسم العادة')+'</label><input type="text" id="hbTx" value="'+P.esc(f.t||'')+'" placeholder="'+(f.q?'مثلًا: التدخين / السكر / السوشيال ميديا':'مثلًا: قراءة ورد')+'" autocomplete="off">'+
    '<div style="margin-top:14px"><span class="field-label">'+(f.q?'مدة الامتناع':'المدة')+'</span>'+seg('perm',[['1','للأبد'],['0','فترة مؤقتة']],f.perm?'1':'0')+'</div>'+
    (f.perm?'':'<div style="margin-top:12px"><label class="field-label" for="hbN">عدد الأيام</label><input type="text" id="hbN" inputmode="numeric" value="'+f.n+'" autocomplete="off"><div class="row" style="margin-top:8px">'+[7,21,30,66,90].map(function(n){return '<button class="chip" data-act="hfset" data-arg="n:'+n+'" aria-pressed="'+(+f.n===n)+'">'+n+' يوم</button>'}).join('')+'</div></div>')+
    '<div style="margin-top:14px"><label class="field-label" for="hbR">تذكير يومي (اختياري)</label><input type="time" id="hbR" value="'+P.esc(f.r||'')+'" style="max-width:160px"></div>'+
    '<div style="margin-top:14px"><span class="field-label">المستويات (بإجمالي الأيام اللي '+(f.q?'امتنعت':'تعملها')+' فيها)</span>'+seg('lv',[['0','من غير مستويات'],['1','بمستويات']],f.lv?'1':'0')+'</div>'+
    (f.lv?'<div style="margin-top:10px">'+(f.lvs||[]).map(function(l,i){return '<div class="addmini" style="margin-bottom:8px"><input type="text" id="hbLn'+i+'" value="'+P.esc(l.n||'')+'" placeholder="المستوى '+(i+1)+'" aria-label="اسم المستوى '+(i+1)+'"><input type="text" id="hbLd'+i+'" inputmode="numeric" value="'+(l.d||'')+'" placeholder="أيام" aria-label="أيام المستوى" style="flex:0 0 76px;text-align:center"><button class="x" data-act="hfdellv" data-arg="'+i+'" aria-label="احذف المستوى">×</button></div>'}).join('')+((f.lvs||[]).length<6?'<button class="btn sm" data-act="hfaddlv">+ مستوى</button>':'')+'<p class="muted" style="font-size:12px;margin:8px 0 0">تنتقل للمستوى اللي بعده لما تكمّل أيامه (مش لازم ورا بعض).</p></div>':'')+
    '<div class="row" style="margin-top:16px"><button class="btn primary" data-act="hfsave">'+(ed?'حفظ التعديل':(f.q?'أضف عادة الإبطال':'أضف العادة'))+'</button>'+(ed?'<button class="btn" data-act="hfcancel">إلغاء</button>':'')+'</div></div>';
  var hb=(P.goals.habs||[]).slice().sort(function(a,b){var fa=P.habEnd(a)&&tk>P.habEnd(a)?1:0, fb=P.habEnd(b)&&tk>P.habEnd(b)?1:0; return fa-fb}), shownF=false;
  if(!hb.length) return h+'<div class="card"><div class="empty">مفيش عادات لسه. ابدأ بأول عادة من فوق.</div></div>';
  h+=hb.map(function(x){
    var e=P.habEnd(x), fin=e&&tk>e, pend=x.s&&tk<x.s, tot=P.habStreak(x.id), cur=P.habCur(x), bar='', info;
    if(e){
      var passed=Math.max(0,Math.min(x.n,Math.round((P.parse(tk)-P.parse(x.s))/864e5)+1)), left=Math.max(0,x.n-passed);
      var pct=Math.round(tot/x.n*100);
      bar='<div class="track" style="margin:10px 0 4px"><span style="width:'+Math.min(100,pct)+'%;background:var(--camp)"></span></div>';
      info=(x.q?'امتنعت ':'عملتها ')+tot+' من '+x.n+' يوم · '+pct+'%'+(fin?' · خلصت':' · باقي '+left+' يوم');
    }else info=(x.q?'امتنعت ':'عملتها ')+tot+' يوم'+(cur?' · '+cur+' ورا بعض':'');
    var lvs='', sg=P.habStage(x);
    if(sg){
      lvs='<div style="display:flex;gap:4px;margin:10px 0 6px;direction:rtl">'+sg.L.map(function(l,i){var c=sg.L.slice(0,i).reduce(function(a,b){return a+b.d},0), f=Math.max(0,Math.min(1,(sg.T-c)/l.d)); return '<div style="flex:'+l.d+';min-width:0"><div class="track" style="height:8px"><span style="width:'+Math.round(f*100)+'%;background:var(--camp)"></span></div><div class="muted" style="font-size:11px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:'+(i===sg.i&&!sg.done?'var(--camp)':'var(--muted)')+'">'+P.esc(l.n)+'</div></div>'}).join('')+'</div>'+
      '<div class="num" style="font-size:13px;color:var(--ink2)">'+(sg.done?'خلصت كل المستويات · '+sg.total+' يوم':'أنت في المستوى '+(sg.i+1)+' من '+sg.L.length+' ('+P.esc(sg.L[sg.i].n)+') · عملت '+sg.in+' من '+sg.L[sg.i].d+' · باقي '+sg.left+' يوم')+'</div>';
    }
    var pre=''; if(fin&&!shownF){shownF=true; pre='<div class="dh">عادات منتهية</div>'}
    return pre+'<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><b style="font-size:17px">'+(x.q?'🚫 ':'')+P.esc(x.t)+'</b><div class="muted" style="font-size:13px;margin-top:2px">'+(x.q?'عادة بتبطلها · ':'')+((x.perm||!x.n)?'للأبد':'مؤقتة '+x.n+' يوم')+(x.lv&&x.lv.length?' · '+x.lv.length+' مستويات':'')+(pend?' · تبدأ '+P.shortD(x.s):'')+(x.r?' · ⏰ '+P.esc(x.r):'')+'</div></div><span class="mact" style="display:flex"><button class="x" data-act="hfedit" data-arg="'+x.id+'" aria-label="تعديل">✎</button><button class="x" data-act="delhab" data-arg="'+x.id+'" aria-label="احذف">×</button></span></div>'+bar+'<div class="muted num" style="font-size:13px">'+info+'</div><div class="muted num" style="font-size:12px;margin-top:2px">أطول فترة ورا بعض '+P.habBest(x)+' يوم · آخر 30 يوم '+P.hab30(x)+' يوم</div>'+lvs+'</div>'}).join('');
  return h;
}
  return { habsActive, habsPage, habitsPage0, habitsPage, habsxView };
}
