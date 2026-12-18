/* The calendar page and the appointment sheet: the month grid with its day list, and the sheet
   that opens one appointment to read, edit, move or delete it. */

export interface CalendarPageDeps {
  CAL: any;
  MONTHS: any;
  WDS: any;
  calAll: any;
  calCells: any;
  calEnsure: any;
  calLabel: any;
  calMeta: any;
  calNative: any;
  calOwnTimes: any;
  calTarget: any;
  calTime: any;
  dayNum: any;
  daysIn: any;
  esc: any;
  evKey: any;
  evRec: any;
  feedLabel: any;
  feeds: any;
  examsLabel: any;
  gid: any;
  key: any;
  longDate: any;
  monthOf: any;
  p2: any;
  pf: any;
  todayKey: any;
  ui: any;
  calEvUI: any;
}

export function calendarPage(P: CalendarPageDeps) {
function calView(){
  P.calEnsure();
  var y=P.ui.cY, m=P.ui.cM, tk=P.todayKey(), ks=P.calCells(), sel=P.ui.cSel||tk;
  if(P.monthOf(sel)!==m||+sel.slice(0,4)!==y) sel=(y===new Date().getFullYear()&&m===new Date().getMonth())?tk:y+'-'+P.p2(m+1)+'-01';
  var h='<div class="pgh"><b>التقويم</b>'+(P.calNative()&&P.CAL.granted?'<button class="btn sm" data-act="calrefresh">تحديث</button>':'')+'</div>';

  h+='<div class="card calcard"><div class="datenav"><button class="icon-btn" data-act="calprev" aria-label="الشهر اللي قبله">›</button>'+
    '<div class="t"><b>'+P.MONTHS[m]+' '+y+'</b><span class="num">'+P.daysIn(y,m)+' يوم</span></div>'+
    '<button class="icon-btn" data-act="calnext" aria-label="الشهر اللي بعده">‹</button></div>'+
    ((y!==new Date().getFullYear()||m!==new Date().getMonth())?'<div style="text-align:center;margin-top:8px"><button class="btn sm" data-act="caltoday">ارجع لشهر النهارده</button></div>':'')+
    '<div class="calwd">'+P.WDS.map(function(w){return '<span>'+w+'</span>'}).join('')+'</div><div class="calgrid">';

  ks.forEach(function(k){
    var ev=P.calAll(k), inM=(P.monthOf(k)===m&&+k.slice(0,4)===y);
    h+='<button class="calc'+(inM?'':' off')+(k===tk?' today':'')+(k===sel?' sel':'')+'" data-act="calsel" data-arg="'+k+'" aria-pressed="'+(k===sel)+'" aria-label="'+P.longDate(k)+(ev.length?' · '+ev.length+' موعد':'')+'">'+
      '<span class="d num">'+P.dayNum(k)+'</span><span class="dots">'+
      ev.slice(0,3).map(function(e){return '<i style="background:'+P.esc(e.color||'var(--accent)')+'"></i>'}).join('')+'</span></button>';
  });
  h+='</div>';
  if(!P.calNative()) h+='<div class="calnote">تقويم الموبايل بيظهر جوه تطبيق أندرويد بس. اللي هنا مواعيد الإدارة.</div>';
  else if(P.CAL.err) h+='<div class="calnote">'+P.esc(P.CAL.err)+'</div>';
  h+='</div>';

  /* the day */
  h+='<div class="card calday"><h2>'+P.longDate(sel)+'</h2>';
  var evList=P.calAll(sel);
  if(evList.length) h+='<ul class="list calev">'+evList.map(function(e){
    var mt=P.calMeta(e);
    return '<li data-act="calev" data-arg="'+P.esc(String(e.eventId||''))+'|'+(+e.begin||0)+'|'+P.esc(e.recId||'')+'|'+P.esc(e.recDay||'')+'"><span class="tx"><span class="l1"><span class="cdot" style="background:'+P.esc(e.color||'var(--accent)')+'"></span><b>'+P.esc(e.title)+'</b><small class="num">'+P.calTime(e)+'</small></span>'+(mt?'<em class="l2">'+mt+'</em>':'')+'</span></li>';
  }).join('')+'</ul>';
  else if(P.calNative()&&P.CAL.granted) h+='<div class="empty">'+(P.CAL.busy?'بنجيب مواعيد اليوم…':'مفيش مواعيد في اليوم ده.')+'</div>';
  h+='<div class="own-h">مواعيد الإدارة · توقيت مطاي</div><ul class="list calev">'+P.calOwnTimes(sel).map(function(o){
    return '<li><span class="tx"><span class="l1"><span class="cdot" style="background:var(--accent)"></span><b>'+P.esc(o.n)+'</b><small class="num">'+P.pf(o.t)+'</small></span></span></li>';
  }).join('')+'</ul></div>';

  /* جدول الامتحانات: التاب اللي فيه كل الامتحانات مع بعض */
  h+='<button class="card mcard" data-act="tab" data-arg="exams"><span class="mc-h"><span class="fold-t"><b>الامتحانات</b><small class="num">'+P.esc(P.examsLabel()||'')+'</small></span><i class="chev" aria-hidden="true">‹</i></span><span class="fold-pv">جدول الامتحانات كله في مكان واحد</span></button>';

  /* imported P.feeds */
  h+='<button class="card mcard" data-act="feedopen"><span class="mc-h"><span class="fold-t"><b>استيراد تقويم</b><small class="num">'+(P.feeds().length||'')+'</small></span><i class="chev" aria-hidden="true">‹</i></span><span class="fold-pv">مواعيد Moodle أو أي ملف ics</span></button>';

  /* adding */
  if(!P.calNative()){
    h+='<div class="card"><div class="muted" style="font-size:13px">إضافة موعد للتقويم متاحة في تطبيق أندرويد.</div></div>';
  }else if(!P.CAL.granted){
    h+='<div class="card"><b style="font-size:16px">محتاجين إذن التقويم</b>'+
      '<div class="muted" style="font-size:13px;margin-top:6px">الإدارة بيقرا مواعيد فونك ويعرضها هنا، ويقدر يضيف موعد جديد. مفيش حاجة بتطلع من الفون.</div>'+
      '<button class="btn primary" data-act="calask" style="margin-top:12px;width:100%">'+(P.CAL.asked?'جرّب تسمح تاني':'اسمح بالتقويم')+'</button>'+
      '<div class="muted" style="font-size:12px;margin-top:8px">لو شاشة الإذن مش ظاهرة: الإعدادات › التطبيقات › الإدارة › الأذونات › التقويم.</div></div>';
  }else if(P.CAL.add){
    var nn=new Date(), hh=nn.getHours(), mm2=nn.getMinutes()>=30?30:0;
    var defT=P.p2(Math.min(23,hh+1))+':'+P.p2(mm2), tg=P.calTarget();
    h+='<div class="card"><h2>موعد جديد <small>'+P.longDate(P.ui.cSel||P.todayKey())+'</small></h2>'+
      '<label class="field-label" for="caT">اسم الموعد</label><input type="text" id="caT" placeholder="مثال: دكتور" data-enter="calsave" autocomplete="off">'+
      '<div class="row" style="gap:8px;margin-top:10px"><div style="flex:1 1 130px"><label class="field-label" for="caD">اليوم</label><input type="date" id="caD" value="'+(P.ui.cSel||P.todayKey())+'"></div>'+
      '<div style="flex:1 1 100px"><label class="field-label" for="caS">الساعة</label><input type="time" id="caS" value="'+defT+'"></div></div>'+
      '<div class="field-label" style="margin-top:10px">المدة</div><div class="row" style="gap:6px">'+[[30,'30 د'],[60,'ساعة'],[90,'ساعة ونص'],[120,'ساعتين']].map(function(x){
        return '<button class="chip num" data-act="caldur" data-arg="'+x[0]+'" aria-pressed="'+(+P.CAL.dur===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
      ((P.CAL.cals.length>1&&P.ui.calPick)?'<label class="field-label" for="caC" style="margin-top:10px">التقويم</label><select id="caC">'+P.CAL.cals.map(function(c){
        return '<option value="'+P.esc(c.id)+'"'+(tg&&String(c.id)===String(tg.id)?' selected':'')+(c.writable?'':' disabled')+'>'+P.esc(P.calLabel(c))+'</option>'}).join('')+'</select>'+
        '<button class="btn ghost sm" data-act="calpick" data-arg="0" style="margin-top:8px">خليه زي ما هو</button>':
        (tg?'<div class="muted" style="font-size:13px;margin-top:10px">هيتحفظ في: '+P.esc(P.calLabel(tg))+(P.CAL.cals.length>1?' <button class="btn ghost sm" data-act="calpick" data-arg="1">تغيير</button>':'')+'</div>':''))+
      '<div class="row" style="gap:8px;margin-top:14px"><button class="btn primary" style="flex:1" data-act="calsave">'+(P.CAL.saving?'بينزل…':'أضف الموعد')+'</button><button class="btn" style="flex:1" data-act="caladdclose">إلغاء</button></div>'+
      '<div class="muted" style="font-size:12px;margin-top:8px">الموعد بيتحفظ في تقويم الفون نفسه، فهيظهر في أي تطبيق تقويم عندك.</div></div>';
  }else{
    h+='<div class="card caladd"><button class="btn primary" data-act="caladdopen" style="width:100%">+ إضافة موعد</button></div>';
  }
  return h;
}
function calEvClose(){var b=P.gid('calBox'); if(b&&b.parentNode) b.parentNode.removeChild(b); P.calEvUI=null}
function calEvFind(a){
  var p=String(a||'').split('|'), pid=p[0]||'', b=+p[1]||0, rid=p[2]||'', dk=p[3]||'';
  var rec=rid?P.evRec(dk,rid):null;
  var inst=pid?(P.CAL.ev||[]).filter(function(e){return String(e.eventId)===pid&&+e.begin===b})[0]:null;
  if(!inst&&!rec) return null;
  return {inst:inst||null,rec:rec||null,day:dk||(rec?P.evKey(rec):P.key(new Date(b||Date.now())))};
}
function calEvOpen(a,dur){
  var f=calEvFind(a); if(!f) return;
  /* a browser cannot reach the phone's calendar: there an appointment opens only when الإدارة has
     its own record of it, and saving changes that record */
  if(!f.rec&&!P.calNative()) return;
  var inst=f.inst, rec=f.rec;
  var title=inst?inst.title:(rec?rec.t:'');
  var begin=inst?(+inst.begin):(rec?+rec.s:0);
  var end=inst?(+inst.end):(rec?+rec.e:begin);
  var allDay=inst?!!inst.allDay:false;
  var calId=inst?String(inst.cal||''):(rec?String(rec.cal||''):'');
  var loc=inst?(inst.loc||''):(rec?(rec.loc||''):'');
  var c=(P.CAL.cals||[]).filter(function(x){return String(x.id)===calId})[0];
  var beg=new Date(+begin), mins=Math.max(5,Math.round((end-begin)/60000))||60;
  calEvClose();
  P.calEvUI={eventId:inst?String(inst.eventId):'',recId:rec?rec.id:'',day:f.day,begin:begin,allDay:allDay,
           dur:+dur||mins,cal:calId,loc:loc};
  var dk=P.key(beg), tm=P.p2(beg.getHours())+':'+P.p2(beg.getMinutes());
  var h='<h3>تعديل الموعد</h3>'+
    '<label class="field-label" for="ceT">اسم الموعد</label><input type="text" id="ceT" value="'+P.esc(title)+'" data-enter="calevsave" autocomplete="off">';
  if(!allDay){
    h+='<div class="fr"><div><label class="field-label" for="ceD">اليوم</label><input type="date" id="ceD" value="'+dk+'"></div>'+
       '<div><label class="field-label" for="ceS">الساعة</label><input type="time" id="ceS" value="'+tm+'"></div></div>'+
       '<div class="field-label">المدة</div><div class="row" style="gap:6px">'+[[30,'30 د'],[60,'ساعة'],[90,'ساعة ونص'],[120,'ساعتين']].map(function(x){
         return '<button class="chip num" data-act="calevdur" data-arg="'+x[0]+'" aria-pressed="'+(+P.calEvUI.dur===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>';
  }else{
    h+='<div class="muted" style="font-size:13px">موعد طوال اليوم: تقدر تغيّر اسمه أو تحذفه.</div>';
  }
  h+='<div class="muted" style="font-size:13px">التقويم: '+P.esc(c?P.calLabel(c):'الإدارة')+'</div>'+
     (rec&&rec.feed?'<div class="muted" style="font-size:12px">مستورد من: '+P.esc(P.feedLabel(rec.feed)||'تقويم')+'</div>':'')+
     (P.calNative()?'':'<div class="muted" style="font-size:12px">التعديل هنا في الإدارة، وبيتزامن مع تقويم الفون أول ما تفتح التطبيق.</div>')+
     '<div class="acts"><button class="btn primary" data-act="calevsave">حفظ</button><button class="btn" data-act="calevcancel">إلغاء</button><button class="btn" data-act="calevdel" style="color:var(--danger)">احذف</button></div>';
  var box=document.createElement('div'); box.id='calBox'; box.className='edb'; box.setAttribute('data-act','calevcancel');
  box.innerHTML='<div class="sh" data-act="calstop" role="dialog" aria-label="تعديل الموعد">'+h+'</div>';
  document.body.appendChild(box);
  var fe=box.querySelector('input'); if(fe){fe.focus(); try{var n=fe.value.length; fe.setSelectionRange(n,n)}catch(err){}}
}
  return { calView, calEvClose, calEvFind, calEvOpen };
}
