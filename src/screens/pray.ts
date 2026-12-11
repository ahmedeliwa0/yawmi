/* The prayer page and the wird card: the five prayers with their times, the remembrance list
   with its reminder times, and the week strip under them. */

export interface PrayDeps {
  prayN: any;
  ptimes: any;
  nextP: any;
  PR: any;
  WDS: any;
  WRD: any;
  esc: any;
  todayKey: any;
  addDays: any;
  weekStart: any;
  getDay: any;
  longDate: any;
  elapsedN: any;
  pf: any;
  wdN: any;
  goals: any;
  sleepBox: any;
}

export function pray(P: PrayDeps) {
function prayPage(k,d){return prayPage0(k,d)+(k===P.todayKey()?P.sleepBox():'')}
function prayPage0(k,d){
  var n=P.prayN(d), PT=P.ptimes(k);
  var h='<div class="card"><h2>الصلوات <small class="num">'+n+' من 5</small></h2>'+P.nextP(k,PT)+'<div class="track" style="margin-bottom:4px"><span style="width:'+(n/5*100)+'%;background:var(--pc)"></span></div><ul class="list prl">'+P.PR.map(function(p){var on=!!(d.pray&&d.pray[p[0]]);
    return '<li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="togglepray" data-arg="'+p[0]+'" aria-label="'+p[1]+'">'+(on?'✓':'')+'</button><span class="tx"'+(on?' style="color:var(--ink)"':' style="color:var(--ink2)"')+'>'+p[1]+'</span><span class="meta num">'+P.pf(PT[p[0]])+(on?' · تمت':'')+'</span></li>'}).join('')+'</ul></div>';
  h+=wirdCard(k,d);
  var ws=P.weekStart(k), tot=0, row='', wk=[];
  for(var i=0;i<7;i++){var dk=P.addDays(ws,i), c=P.prayN(P.getDay(dk)); tot+=c; wk.push(dk);
    row+='<button class="dc'+(dk===P.todayKey()?' today':'')+'" data-act="openday" data-arg="'+dk+'" aria-pressed="'+(dk===k)+'" aria-label="'+P.longDate(dk)+'"><span class="w">'+P.WDS[i]+'</span><span class="d num">'+c+'</span><span class="bar"><i style="width:'+(c/5*100)+'%;background:var(--pc)"></i></span></button>'}
  h+='<div class="card"><h2>الأسبوع <small class="num">'+tot+' من '+((P.elapsedN(wk)||7)*5)+' صلاة</small></h2><div class="daysrow">'+row+'</div></div>';
  return h;
}
function wirdCard(k,d){
  var n=P.wdN(d), WRv=(P.goals.wr&&typeof P.goals.wr==='object')?P.goals.wr:{}, anyT=false;
  var rows=P.WRD.map(function(w){
    var on=!!(d.wd&&d.wd[w[0]]), tv=WRv[w[0]]||''; if(tv) anyT=true;
    return '<li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="togglewd" data-arg="'+w[0]+'" aria-label="'+w[1]+'">'+(on?'✓':'')+'</button>'+
      '<span class="tx"'+(on?' style="color:var(--ink)"':' style="color:var(--ink2)"')+'>'+w[1]+'</span>'+
      '<input type="time" class="wrt'+(tv?' has':'')+'" id="wrt-'+w[0]+'" data-wr="'+w[0]+'" value="'+P.esc(tv)+'" step="60" title="وقت التذكير (اختياري)" aria-label="وقت تذكير '+w[1]+'">'+
      '<span class="meta">'+(on?'تم':'')+'</span></li>';
  }).join('');
  return '<div class="card"><h2>الورد والأذكار <small class="num">'+n+' من '+P.WRD.length+'</small></h2><div class="track" style="margin-bottom:4px"><span style="width:'+(n/P.WRD.length*100)+'%;background:var(--pc)"></span></div><ul class="list prl">'+rows+'</ul>'+
    (anyT?'':'<div class="muted" style="font-size:12px;margin-top:8px">حطّ وقت جنب أي ورد يوصلك تذكير بيه</div>')+'</div>';
}
  return { prayPage, prayPage0, wirdCard };
}
