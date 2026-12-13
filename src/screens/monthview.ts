/* The month view: the calendar grid for a month, the days it spans, and the period keys the
   charts use. */

export interface MonthViewDeps {
  parse: any;
  MONTHS: any;
  WDS: any;
  addDays: any;
  agg: any;
  dayM: any;
  dayNum: any;
  dayPanel: any;
  daysIn: any;
  key: any;
  longDate: any;
  monthOf: any;
  monthWeeks: any;
  num: any;
  p2: any;
  periodKeys: any;
  rangeLabel: any;
  todayKey: any;
  ui: any;
  weekStart: any;
}

export function monthView(P: MonthViewDeps) {
function monthView(){
  var y=P.ui.mY, m=P.ui.mM, weeks=P.monthWeeks(y,m), tk=P.todayKey();
  var h='<div class="card"><div class="datenav"><button class="icon-btn" data-act="mprev" aria-label="الشهر اللي قبله">›</button>'+
    '<div class="t"><b>'+P.MONTHS[m]+' '+y+'</b><span>'+P.daysIn(y,m)+' يوم · '+weeks.length+' أسابيع</span></div>'+
    '<button class="icon-btn" data-act="mnext" aria-label="الشهر اللي بعده">‹</button></div>'+
    ((y!==new Date().getFullYear()||m!==new Date().getMonth())?'<div style="text-align:center;margin-top:8px"><button class="btn sm" data-act="mtoday">ارجع لشهر النهارده</button></div>':'')+
    '<div style="text-align:center;margin-top:10px"><button class="btn sm" data-act="mstats">إحصائيات الشهر ›</button></div></div>';

  weeks.forEach(function(ws,wi){
    var keys=[]; for(var j=0;j<7;j++) keys.push(P.addDays(ws,j));
    var W=P.agg(keys), selK=P.ui.sel[ws];
    if(!selK && keys.indexOf(tk)>=0) selK=tk;
    h+='<section class="week" aria-label="الأسبوع '+(wi+1)+'"><div class="week-h"><b>الأسبوع '+(wi+1)+' <span class="num">· '+P.rangeLabel(keys[0],keys[6])+'</span></b>'+
      '<span class="num">'+(W.avg==null?'لسه':Math.round(W.avg)+'%')+(W.bikeKm?' · 🚲 '+P.num(W.bikeKm)+' كم':'')+'</span></div><div class="daysrow">';
    keys.forEach(function(dk,di){
      var dm=P.dayM(dk), inM=(P.monthOf(dk)===m);
      h+='<button class="dc'+(inM?'':' off')+(dk===tk?' today':'')+'" data-act="selday" data-arg="'+dk+'" data-wk="'+ws+'" aria-pressed="'+(dk===selK)+'" aria-label="'+P.longDate(dk)+'">'+
        '<span class="w">'+P.WDS[di]+'</span><span class="d num">'+P.dayNum(dk)+'</span><span class="bar"><i style="width:'+(dm.tracked?Math.round(dm.score):0)+'%"></i></span></button>';
    });
    h+='</div>';
    if(selK) h+=P.dayPanel(selK);
    else h+='<div class="empty" style="margin-top:10px">اختار يوم</div>';
    h+='</section>';
  });
  return h;
}
function evalKeys(anchor,mode){
  if(mode==='day') return [anchor];
  if(mode==='year') return P.periodKeys('year',anchor);
  var out=[];
  if(mode==='week'){var s=P.weekStart(anchor); for(var i=0;i<7;i++) out.push(P.addDays(s,i))}
  else{var d=P.parse(anchor), y=d.getFullYear(), m=d.getMonth(); for(var j=1;j<=P.daysIn(y,m);j++) out.push(y+'-'+P.p2(m+1)+'-'+P.p2(j))}
  return out;
}
function shiftAnchor(anchor,mode,dir){
  if(mode==='day') return P.addDays(anchor,dir);
  if(mode==='week') return P.addDays(anchor,7*dir);
  if(mode==='year') return (+anchor.slice(0,4)+dir)+'-01-01';
  var d=P.parse(anchor); d.setDate(1); d.setMonth(d.getMonth()+dir); return P.key(d);
}
  return { monthView, evalKeys, shiftAnchor };
}
