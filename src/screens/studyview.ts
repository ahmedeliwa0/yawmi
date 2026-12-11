/* The study page and its editor: the nearest exam, each subject with its files, and the sheet
   that adds or edits a subject with a day picker. */

export interface StudyViewDeps {
  MONTHS: any;
  daysIn: any;
  esc: any;
  gid: any;
  longDate: any;
  p2: any;
  stDisp: any;
  stFilesOf: any;
  stLeft: any;
  stLeftTxt: any;
  stNearest: any;
  stSeed: any;
  stSize: any;
  stSorted: any;
  stSub: any;
  todayKey: any;
  wIdx: any;
  stUI: any;
}

export function studyView(P: StudyViewDeps) {
function stEdit(id){
  var s=id?P.stSub(id):null;
  P.stUI={id:id||'',name:s?s.name:'',exam:(s&&s.exam)||'',note:(s&&s.note)||'',ym:(s&&s.exam?s.exam.slice(0,7):P.todayKey().slice(0,7)),pick:false};
  stEditDraw();
}
function stCalHtml(){
  var u=P.stUI, ym=u.ym||P.todayKey().slice(0,7), y=+ym.slice(0,4), m=+ym.slice(5,7)-1;
  var lead=P.wIdx(y+'-'+P.p2(m+1)+'-01'), n=P.daysIn(y,m), tk=P.todayKey(), h='';
  h+='<div class="h"><button type="button" class="btn ghost sm" data-act="dpPrev" aria-label="الشهر اللي قبله">›</button><b>'+P.MONTHS[m]+' '+y+'</b><button type="button" class="btn ghost sm" data-act="dpNext" aria-label="الشهر اللي بعده">‹</button></div><div class="g">';
  ['سبت','أحد','اثن','ثلا','أرب','خمي','جمع'].forEach(function(w){h+='<span class="wd">'+w+'</span>'});
  for(var i=0;i<lead;i++) h+='<span></span>';
  for(var d=1;d<=n;d++){
    var k=y+'-'+P.p2(m+1)+'-'+P.p2(d);
    h+='<button type="button" class="d'+(k===u.exam?' on':'')+(k===tk?' today':'')+'" data-act="dpPick" data-arg="'+k+'" aria-label="'+P.longDate(k)+'">'+d+'</button>';
  }
  h+='</div>'+(u.exam?'<div class="foot"><button type="button" class="btn ghost sm" data-act="dpClear">امسح اليوم</button></div>':'');
  return h;
}
function dpPaint(){
  var u=P.stUI; if(!u) return;
  var b=P.gid('stE');
  if(b) b.innerHTML='<b>'+(u.exam?P.longDate(u.exam):'اختار اليوم')+'</b><span>'+(u.exam?u.exam:'من غير يوم')+'</span>';
  var c=P.gid('stCal');
  if(c) c.innerHTML=u.pick?('<div class="dpcal">'+stCalHtml()+'</div>'):'';
}
function stEditDraw(){
  var old=P.gid('stBox'); if(old&&old.parentNode) old.parentNode.removeChild(old);
  var u=P.stUI; if(!u) return;
  var box=document.createElement('div'); box.id='stBox'; box.className='edb';
  box.innerHTML='<div class="sh" role="dialog" aria-label="مادة">'+
    '<h3>'+(u.id?'تعديل المادة':'مادة جديدة')+'</h3>'+
    '<div class="bd">'+
      '<div><label class="field-label" for="stN">اسم المادة</label><input type="text" id="stN" value="'+P.esc(u.name)+'" placeholder="مثال: فيزياء ١" autocomplete="off"></div>'+
      '<div><span class="field-label">يوم الامتحان</span>'+
        '<button type="button" class="dp" id="stE" data-act="dpOpen"><b>—</b><span></span></button>'+
        '<div id="stCal"></div></div>'+
      '<div><label class="field-label" for="stM">ملاحظة (اختياري)</label><input type="text" id="stM" value="'+P.esc(u.note)+'" placeholder="الوقت أو اللجنة"></div>'+
    '</div>'+
    '<div class="acts"><button class="btn primary" data-act="stsave">حفظ</button><button class="btn" data-act="stcancel">إلغاء</button>'+(u.id?'<button class="btn" data-act="stdelsub" style="color:var(--danger)">احذف</button>':'')+'</div></div>';
  document.body.appendChild(box);
  dpPaint();
}
function studyView(){
  P.stSeed();
  var subs=P.stSorted(), near=P.stNearest(), h='';
  h+='<div class="pgh"><b>الدراسة</b><button class="btn sm" data-act="stnewsub">+ مادة</button></div>';
  if(near){
    var nn=P.stLeft(near.exam), nf=P.stFilesOf(near.id).length;
    h+='<div class="card stband"><div class="stband-h"><span class="tag">أقرب امتحان</span><b class="num">'+P.stLeftTxt(nn)+'</b></div>'+
      '<div class="stband-n">'+P.esc(near.name)+'</div>'+
      '<div class="stband-m">'+P.longDate(near.exam)+(near.note?' · '+P.esc(near.note):'')+(nf?' · '+nf+' ملف':' · مفيش ملفات')+'</div></div>';
  }
  if(!subs.length){
    h+='<div class="card"><div class="muted" style="font-size:14px;line-height:1.6">ابدأ بمادة واحدة: اسمها ويوم امتحانها، وبعد كده ارفع ملفاتها.</div>'+
      '<button class="btn primary" data-act="stnewsub" style="width:100%;margin-top:12px">+ مادة جديدة</button></div>';
  }
  subs.forEach(function(s){
    var fs=P.stFilesOf(s.id), n=P.stLeft(s.exam);
    h+='<div class="card stsub"><div class="stsub-h"><div style="min-width:0"><b>'+P.esc(s.name)+'</b>'+
      '<span class="stsub-m'+(n!==null&&n>=0&&n<=3?' soon':'')+'">'+(s.exam?P.longDate(s.exam)+' · '+P.stLeftTxt(n):'من غير يوم امتحان')+(s.note?' · '+P.esc(s.note):'')+'</span></div>'+
      '<span class="stbadge num">'+(fs.length?fs.length+' ملف':'فاضي')+'</span></div>';
    if(fs.length){
      h+='<ul class="list stfiles">'+fs.map(function(f){
        return '<li><span class="pdfi">PDF</span><button class="tx" data-act="stopen" data-arg="'+f.id+'" style="background:none;border:0;padding:0;text-align:right;color:inherit;font:inherit;flex:1;min-width:0"><b>'+P.esc(P.stDisp(f.name))+'</b><small>'+(P.stSize(f.size)||'ملف')+'</small></button><button class="x" data-act="stdel" data-arg="'+f.id+'" aria-label="احذف الملف">×</button></li>';
      }).join('')+'</ul>';
    }
    h+='<div class="row" style="gap:8px;margin-top:'+(fs.length?'8px':'12px')+'"><button class="btn sm" data-act="stpick" data-arg="'+s.id+'">+ ارفع PDF</button>'+
      '<button class="btn ghost sm" data-act="stedit" data-arg="'+s.id+'">تعديل</button></div>'+
      '<input class="stfile" type="file" accept="application/pdf,.pdf" id="stf-'+s.id+'"></div>';
  });
  h+='<div class="muted" style="font-size:11.5px;line-height:1.6;padding:2px 4px">الملفات محفوظة على الجهاز اللي رفعتها منه. المواد وأيام الامتحانات وقايمة الملفات بتتزامن مع كل أجهزتك.</div>';
  return h;
}
  return { stEdit, stCalHtml, dpPaint, stEditDraw, studyView };
}
