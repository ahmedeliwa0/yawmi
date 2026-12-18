/* The day view: the date strip, the score panel, the cards for each part of the day, and the
   lists under them. */

export interface DayViewDeps {
  addDays: any;
  carryLink: any;
  carryPage: any;
  cgIn: any;
  cgPage: any;
  clock: any;
  dayM: any;
  dayMeters: any;
  dur: any;
  esc: any;
  funCard: any;
  getDay: any;
  habitsPage: any;
  longDate: any;
  lvl: any;
  momPage: any;
  prayPage: any;
  rvPage: any;
  shortD: any;
  spendPage: any;
  taskIcon: any;
  todayKey: any;
  ui: any;
  weekPage: any;
}

export function dayView(P: DayViewDeps) {
function dayView(){
  var k=P.ui.dayKey, d=P.getDay(k), m=P.dayM(k), isToday=(k===P.todayKey());
  var h='';
  h+='<div class="card"><div class="datenav">'+
    '<button class="icon-btn" data-act="dnext" aria-label="اليوم اللي بعده">›</button>'.replace('dnext','dprev')+
    '<div class="t"><b>'+P.longDate(k)+'</b><span>'+(isToday?'النهارده':'')+'&nbsp;</span></div>'+
    '<button class="icon-btn" data-act="dnext" aria-label="اليوم اللي بعده">‹</button></div>'+
    (isToday?'':'<div style="text-align:center;margin-top:8px"><button class="btn sm" data-act="dtoday">ارجع للنهارده</button></div>')+'</div>';

  var hNav=h; h='';
  hNav+='<button class="card cmdbar" data-act="cmdopen" aria-label="أوامر الإدارة"><span class="cb-i" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.3-3.3A7.5 7.5 0 1 1 20 11.5Z"/><path d="M9 11.5h.1m3.4 0h.1m3.4 0h.1"/></svg></span><span class="cb-t">اكتبلي أمرك… «بكره ٥ العصر دكتور»</span></button>';
  // summary
  var sc=m.tracked?Math.round(m.score):0;
  h+='<div class="card"><div class="score-head"><div class="big num">'+sc+'<small>%</small></div><div><div class="lvl">'+(m.tracked?P.lvl(m.score):'لسه ما بدأتش')+'</div><div class="muted" style="font-size:13px;margin-top:4px">درجة اليوم (مهام + صلاة)</div></div></div>'+P.dayMeters(m,d)+'</div>';

  var pSum=h; h='';

  // tasks + notes: a summary card on this page, each opens its own full page
  var yk=P.addDays(k,-1), yUndone=P.getDay(yk).tasks.filter(function(t){return !t.d&&!t.mv&&!d.tasks.some(function(x){return x.t===t.t})});
  var done=d.tasks.filter(function(t){return t.d}).length, total=d.tasks.length;
  function tkTime(t){return t.c||t.a||t.z||0}
  var tl=d.tasks.map(function(t,i){return {t:t,i:i}}).sort(function(a,b){return (tkTime(a.t)-tkTime(b.t))||(a.i-b.i)});
  var notes=d.notes.slice().sort(function(a,b){return a.at<b.at?-1:a.at>b.at?1:0});
  function mcard(id,title,count,pv,bar?){
    return '<button class="card mcard" data-act="openpage" data-arg="'+id+'"><span class="mc-h"><span class="fold-t"><b>'+title+'</b><small class="num">'+count+'</small></span><i class="chev" aria-hidden="true">‹</i></span>'+(bar||'')+'<span class="fold-pv">'+pv+'</span></button>';
  }
  var nx=tl.filter(function(x){return !x.t.d})[0], ln=notes.length?notes[notes.length-1]:null;
  h=mcard('tasks','المهام',total?done+' من '+total:'مفيش مهام',total?(nx?'التالي: '+P.esc(nx.t.t):'كل المهام خلصت'):'اضغط عشان تضيف مهمة',
      total?'<span class="track" style="display:block;margin-top:12px"><span style="width:'+(done/total*100)+'%;background:var(--task)"></span></span>':'')+
    mcard('notes','ملاحظات اليوم',notes.length?notes.length+' ملاحظة':'مفيش ملاحظات',ln?'<span class="num">'+ln.at+'</span> · '+P.esc(ln.t.length>80?ln.t.slice(0,80)+'…':ln.t):'اكتب ملاحظة');
  function pageHead(title,sub){
    return '<div class="pgh"><button class="btn sm" data-act="pageback">› رجوع</button><b>'+title+'</b></div>';
  }
  var tasksPage=pageHead('المهام',total?done+' من '+total:'')+'<div class="pg" style="--pc:var(--task)"><div class="card">'+
    '<div class="addmini"><textarea id="tkTx" rows="1" placeholder="اكتب مهمة جديدة" aria-label="المهمة" data-enter="addtask"></textarea><input type="time" id="tkRm" aria-label="وقت التنبيه" title="وقت التنبيه (اختياري)"><button class="btn primary" data-act="addtask">أضف</button></div>'+
    (yUndone.length?'<div style="margin:10px 0 2px"><button class="btn sm" data-act="carry">رحّل '+yUndone.length+' من امبارح</button></div>':'');
  tasksPage+='</div>';
  if(total){
    tasksPage+='<div class="card tkl">'+tl.map(function(o){
      var t=o.t, bits=[], open=(P.ui.tkMenu===t.id);
      if(t.a&&t.z) bits.push('من '+P.clock(t.a)+' ← '+P.clock(t.z)+((t.z-t.a>=60000)?' · '+P.dur(t.z-t.a):''));
      else if(t.z) bits.push('إلى '+P.clock(t.z));
      else if(t.a) bits.push('من '+P.clock(t.a));
      if(t.r) bits.push('⏰ '+P.esc(t.r));
      if(t.fr) bits.push('↪ '+P.shortD(t.fr));
      return '<div class="tkr'+(t.d?' done':'')+'"><button class="tkc" role="checkbox" aria-checked="'+(!!t.d)+'" data-act="toggletask" data-arg="'+t.id+'" aria-label="تمت">'+(t.d?'✓':'')+'</button>'+
      '<span class="tki" aria-hidden="true">'+P.taskIcon(t.t)+'</span><div class="tkt" data-act="edit" data-arg="task:'+t.id+'" role="button" aria-label="تعديل"><span class="tt">'+P.esc(t.t)+'</span>'+(bits.length?'<small class="num">'+bits.join(' · ')+'</small>':'')+'</div>'+
      '<div class="tkm">'+(open?'<button class="tkb'+((t.a&&!t.d)?' on':'')+'" data-act="starttask" data-arg="'+t.id+'" aria-label="ابدأ المهمة">▶</button><button class="tkb" data-act="edit" data-arg="task:'+t.id+'" aria-label="تعديل">✎</button><button class="tkb" data-act="deltask" data-arg="'+t.id+'" aria-label="احذف">×</button>':'')+
      '<button class="tkb" data-act="tkmenu" data-arg="'+t.id+'" aria-label="المزيد" aria-expanded="'+open+'">⋯</button></div></div>'}).join('')+'</div>';
  }else tasksPage+='<div class="card"><div class="empty">مفيش مهام لليوم ده.</div></div>';
  tasksPage+='</div>';
  var notesPage=pageHead('الملاحظات',notes.length?notes.length+' ملاحظة':'')+'<div class="pg" style="--pc:var(--task)"><div class="card">'+
    '<div class="addmini"><textarea id="ntTx" rows="1" placeholder="اكتب ملاحظة" aria-label="ملاحظة" data-enter="addnote"></textarea><button class="btn primary" data-act="addnote">سجّل</button></div></div>';
  if(notes.length) notesPage+=notes.map(function(n){return '<div class="card ic"><ul class="list nt"><li class="ni"><span class="notetime num">'+n.at+'</span><span class="tx" style="white-space:pre-wrap">'+P.esc(n.t)+'</span><span class="mact"><button class="x" data-act="edit" data-arg="note:'+n.id+'" aria-label="\u062a\u0639\u062f\u064a\u0644">✎</button><button class="x" data-act="delnote" data-arg="'+n.id+'" aria-label="احذف">×</button></span></li></ul></div>'}).join('');
  else notesPage+='<div class="card"><div class="empty">مفيش ملاحظات لسه.</div></div>';
  notesPage+='</div>';
  if(P.ui.page==='tasks') return tasksPage;
  if(P.ui.page==='notes') return notesPage;
  var pTasks=h, pFun=P.funCard(k,d), pg=P.ui.dsub||'pray', own=(P.ui.tab==='spend'||P.ui.tab==='moments'||P.ui.tab==='fun'); if(own) pg=P.ui.tab;
  var PG=[['pray','الصلاة','--pc-pray'],['tasks','المهام والملاحظات','--task'],['habits',P.cgIn(k)?'العادات والأهداف':'العادات','--camp'],['rv','مراجعة اليوم','--camp'],['wr','مراجعة الأسبوع','--camp']];
  var HID={fun:['الرحلات','--fun'],carry:['متراكمة','--task'],moments:['لحظات مثيرة','--log'],spend:['المصروفات','--spend']};
  if(pg==='cgoals') pg='habits'; if(pg==='quick') pg='pray';
  if(HID[pg]) PG.push([pg,HID[pg][0],HID[pg][1]]);
  var bar='<div class="subtabs" role="tablist" aria-label="أقسام اليوم">'+PG.map(function(x){return '<button role="tab" style="--c:var('+x[2]+')" data-act="dsub" data-arg="'+x[0]+'" aria-selected="'+(pg===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>';
  var body=pg==='wr'?P.weekPage(k):pg==='habits'?P.habitsPage(k,d):pg==='rv'?P.rvPage(k,d):pg==='tasks'?pSum+P.carryLink()+pTasks:pg==='carry'?P.carryPage():pg==='cgoals'?P.cgPage(k,d):pg==='fun'?pFun:pg==='moments'?P.momPage(k):pg==='spend'?P.spendPage(k,d):P.prayPage(k,d);
  var pcol=(pg==='habits'||pg==='rv'||pg==='wr')?'--camp':(pg==='tasks'||pg==='carry')?'--task':pg==='cgoals'?'--camp':pg==='fun'?'--fun':pg==='moments'?'--log':pg==='spend'?'--spend':'--pc-pray';
  if(own) return hNav+'<div class="pgh"><b style="color:var('+pcol+')">'+HID[pg][0]+'</b></div><div class="pg" style="--pc:var('+pcol+')">'+body+'</div>';
  return hNav+bar+'<div class="pg" style="--pc:var('+pcol+')">'+body+'</div>';
}
  return { dayView };
}
