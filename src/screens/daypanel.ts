/* The small day panel that sits above a list: the day's score, its meters, and a line per thing
   that happened. */

export interface DayPanelDeps {
  bikeStats: any;
  dayM: any;
  dayMeters: any;
  getDay: any;
  hrs: any;
  longDate: any;
  lvl: any;
  num: any;
  prayN: any;
  spTotal: any;
}

export function dayPanel(P: DayPanelDeps) {
function dayPanel(k){
  var d=P.getDay(k), m=P.dayM(k);
  var h='<div class="panel"><div class="panel-h"><b>'+P.longDate(k)+'</b>';
  h+=m.tracked?'<span><span class="lvl">'+P.lvl(m.score)+'</span> <b class="num" style="margin-inline-start:6px">'+Math.round(m.score)+'%</b></span>':'<span class="muted" style="font-size:13px">يوم من غير تسجيل</span>';
  h+='</div>'+P.dayMeters(m,d,k);
  var pn=P.prayN(d); if(pn) h+='<div class="subj-sum"><span class="tag pray">صلاة '+pn+' من 5</span></div>';
  var spT=P.spTotal(d); if(spT) h+='<div class="subj-sum"><span class="tag" style="background:color-mix(in srgb,var(--spend) 16%,transparent);color:var(--spend)">مصروفات '+P.num(spT)+' جنيه</span></div>'; var bk=P.bikeStats(d); if(bk.n) h+='<div class="subj-sum"><span class="tag fun">🚲 '+P.num(bk.km)+' كم'+(bk.m?' · '+P.hrs(bk.m):'')+'</span></div>';
  h+='<div class="panel-foot"><span class="muted" style="font-size:13px">'+(d.notes.length?d.notes.length+' ملاحظات':'مفيش ملاحظات')+'</span><button class="btn sm" data-act="openday" data-arg="'+k+'">عرض اليوم</button></div></div>';
  return h;
}
  return { dayPanel };
}
