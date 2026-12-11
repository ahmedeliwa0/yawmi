/* ---------- views ---------- */
/* the numbers behind the screens live in src/data/calc.ts; the tables stay the same
   objects so every caller keeps working */
var CALC_DEPS:any = {
  esc:esc, num:num, r2:r2, habsActive:habsActive, todayKey:todayKey, addDays:addDays,
  get days(){ return days }, get goals(){ return goals }
};
var SPC = K.SPC, WRD = K.WRD, PR = K.PR;
function spName(c){ return K.calcSpName(CALC_DEPS,c) }
function spTotal(d){ return K.calcSpTotal(CALC_DEPS,d) }
function spGroups(ex){ return K.calcSpGroups(CALC_DEPS,ex) }
function wdN(d){ return K.calcWdN(CALC_DEPS,d) }
function fxm(a,b){ return K.calcFxm(CALC_DEPS,a,b) }
function ptimes(k){ return K.calcPtimes(CALC_DEPS,k) }
function pf(h){ return K.calcPf(CALC_DEPS,h) }
function nextP(k,T){ return K.calcNextP(CALC_DEPS,k,T) }
function prayN(d){ return K.calcPrayN(CALC_DEPS,d) }
function dsc(k){ return K.calcDsc(CALC_DEPS,k) }
/* ---------- views ---------- */
/* the day view lives in src/screens/dayview.ts */
var DAYVIEW = DAYVIEWX.dayView({ addDays:addDays, carryLink:function(...a:any[]){ return (carryLink as any)(...a) }, carryPage:function(...a:any[]){ return (carryPage as any)(...a) }, cgIn:function(...a:any[]){ return (cgIn as any)(...a) }, cgPage:function(...a:any[]){ return (cgPage as any)(...a) }, clock:function(...a:any[]){ return (clock as any)(...a) }, dayM:function(...a:any[]){ return (dayM as any)(...a) }, dayMeters:function(...a:any[]){ return (dayMeters as any)(...a) }, dur:function(...a:any[]){ return (dur as any)(...a) }, esc:esc, funCard:function(...a:any[]){ return (funCard as any)(...a) }, getDay:getDay, habitsPage:function(...a:any[]){ return (habitsPage as any)(...a) }, longDate:longDate, lvl:function(...a:any[]){ return (lvl as any)(...a) }, momPage:function(...a:any[]){ return (momPage as any)(...a) }, prayPage:function(...a:any[]){ return (prayPage as any)(...a) }, rvPage:function(...a:any[]){ return (rvPage as any)(...a) }, shortD:function(...a:any[]){ return (shortD as any)(...a) }, spendPage:function(...a:any[]){ return (spendPage as any)(...a) }, taskIcon:function(...a:any[]){ return (taskIcon as any)(...a) }, todayKey:todayKey, weekPage:function(...a:any[]){ return (weekPage as any)(...a) }, get ui(){ return ui } });
function dayView(...a){ return DAYVIEW.dayView(...a) }
/* the spend page lives in src/screens/spend.ts */
var SPEND = SPENDX.spend({ SPC:SPC, bikeStats:function(d){ return bikeStats(d) }, dayM:function(k){ return dayM(k) }, dayMeters:function(m,d,k){ return dayMeters(m,d,k) }, getDay:getDay, hrs:function(m){ return hrs(m) }, longDate:longDate, lvl:function(s){ return lvl(s) }, num:function(x){ return num(x) }, prayN:function(d){ return prayN(d) }, r2:function(x){ return r2(x) }, spGroups:function(x){ return spGroups(x) }, spTotal:function(d){ return spTotal(d) }, get ui(){ return ui } });
function spendPage(...a){ return SPEND.spendPage(...a) }
/* the prayer page and wird card live in src/screens/pray.ts */
var PRAY = PRAYX.pray({ prayN:function(d){ return prayN(d) }, ptimes:function(k){ return ptimes(k) }, nextP:function(k,T){ return nextP(k,T) }, PR:PR, WDS:WDS, WRD:WRD, esc:esc, todayKey:todayKey, addDays:addDays, weekStart:weekStart, getDay:getDay, longDate:longDate, elapsedN:function(w){ return elapsedN(w) }, pf:function(h){ return pf(h) }, wdN:function(d){ return wdN(d) }, get goals(){ return goals }, sleepBox:function(){ return sleepBox() } });
function prayPage(...a){ return PRAY.prayPage(...a) }
function prayPage0(...a){ return PRAY.prayPage0(...a) }
function wirdCard(...a){ return PRAY.wirdCard(...a) }
/* the review charts live in src/screens/review.ts */
var REVIEW = REVIEWX.review({ todayKey:todayKey, addDays:addDays, weekStart:weekStart, dsc:function(k){ return dsc(k) }, get days(){ return days } });
function heatReview(){ return REVIEW.heatReview() }
function moodReview(){ return REVIEW.moodReview() }



/* the day panel lives in src/screens/daypanel.ts */
var DAYPANEL = DAYPANELX.dayPanel({ bikeStats:function(d){ return bikeStats(d) }, dayM:function(k){ return dayM(k) }, dayMeters:function(m,d,k){ return dayMeters(m,d,k) }, getDay:getDay, hrs:function(m){ return hrs(m) }, longDate:longDate, lvl:function(s){ return lvl(s) }, num:function(x){ return num(x) }, prayN:function(d){ return prayN(d) }, spTotal:function(d){ return spTotal(d) } });
function dayPanel(...a){ return DAYPANEL.dayPanel(...a) }

function monthView(){
  var y=ui.mY, m=ui.mM, weeks=monthWeeks(y,m), tk=todayKey();
  var h='<div class="card"><div class="datenav"><button class="icon-btn" data-act="mprev" aria-label="الشهر اللي قبله">›</button>'+
    '<div class="t"><b>'+MONTHS[m]+' '+y+'</b><span>'+daysIn(y,m)+' يوم · '+weeks.length+' أسابيع</span></div>'+
    '<button class="icon-btn" data-act="mnext" aria-label="الشهر اللي بعده">‹</button></div>'+
    ((y!==new Date().getFullYear()||m!==new Date().getMonth())?'<div style="text-align:center;margin-top:8px"><button class="btn sm" data-act="mtoday">ارجع لشهر النهارده</button></div>':'')+
    '<div style="text-align:center;margin-top:10px"><button class="btn sm" data-act="mstats">إحصائيات الشهر ›</button></div></div>';

  weeks.forEach(function(ws,wi){
    var keys=[]; for(var j=0;j<7;j++) keys.push(addDays(ws,j));
    var W=agg(keys), selK=ui.sel[ws];
    if(!selK && keys.indexOf(tk)>=0) selK=tk;
    h+='<section class="week" aria-label="الأسبوع '+(wi+1)+'"><div class="week-h"><b>الأسبوع '+(wi+1)+' <span class="num">· '+rangeLabel(keys[0],keys[6])+'</span></b>'+
      '<span class="num">'+(W.avg==null?'لسه':Math.round(W.avg)+'%')+(W.bikeKm?' · 🚲 '+num(W.bikeKm)+' كم':'')+'</span></div><div class="daysrow">';
    keys.forEach(function(dk,di){
      var dm=dayM(dk), inM=(monthOf(dk)===m);
      h+='<button class="dc'+(inM?'':' off')+(dk===tk?' today':'')+'" data-act="selday" data-arg="'+dk+'" data-wk="'+ws+'" aria-pressed="'+(dk===selK)+'" aria-label="'+longDate(dk)+'">'+
        '<span class="w">'+WDS[di]+'</span><span class="d num">'+dayNum(dk)+'</span><span class="bar"><i style="width:'+(dm.tracked?Math.round(dm.score):0)+'%"></i></span></button>';
    });
    h+='</div>';
    if(selK) h+=dayPanel(selK);
    else h+='<div class="empty" style="margin-top:10px">اختار يوم</div>';
    h+='</section>';
  });
  return h;
}

/* ---------- charts ---------- */
function chartW(){var v=gid('view'); return Math.max(260,(v?v.clientWidth:340)-38)}
/* the chart furniture lives in src/screens/chart.ts */
function topRound(...a){ return CHART.topRound(...a) }
function frame(...a){ return CHART.frame(...a) }
function evalKeys(anchor,mode){
  if(mode==='day') return [anchor];
  if(mode==='year') return periodKeys('year',anchor);
  var out=[];
  if(mode==='week'){var s=weekStart(anchor); for(var i=0;i<7;i++) out.push(addDays(s,i))}
  else{var d=parse(anchor), y=d.getFullYear(), m=d.getMonth(); for(var j=1;j<=daysIn(y,m);j++) out.push(y+'-'+p2(m+1)+'-'+p2(j))}
  return out;
}
function shiftAnchor(anchor,mode,dir){
  if(mode==='day') return addDays(anchor,dir);
  if(mode==='week') return addDays(anchor,7*dir);
  if(mode==='year') return (+anchor.slice(0,4)+dir)+'-01-01';
  var d=parse(anchor); d.setDate(1); d.setMonth(d.getMonth()+dir); return key(d);
}
function reviewView(){
  CH={};
  var mode=ui.eMode, keys=evalKeys(ui.eAnchor,mode), A=agg(keys), W=PW(mode);
  var pk0=evalKeys(shiftAnchor(ui.eAnchor,mode,-1),mode), tk0=todayKey(), el0=keys.filter(function(k){return k<=tk0}).length;
  PARTIAL=(mode!=='day'&&el0>0&&el0<keys.length&&keys[0]<=tk0);
  var P=agg(PARTIAL?pk0.slice(0,el0):pk0);
  var ed=parse(ui.eAnchor), tk=todayKey();
  var title=mode==='day'?longDate(ui.eAnchor):mode==='week'?rangeLabel(keys[0],keys[keys.length-1]):mode==='month'?MONTHS[ed.getMonth()]+' '+ed.getFullYear():String(ed.getFullYear());
  var cur=mode==='day'?(ui.eAnchor===tk):mode==='week'?(weekStart(tk)===weekStart(ui.eAnchor)):mode==='month'?(tk.slice(0,7)===ui.eAnchor.slice(0,7)):(tk.slice(0,4)===ui.eAnchor.slice(0,4));
  if(ui.eMom) return momsReview(keys,title);
  var sub=mode==='day'?ed.getFullYear()+' · '+(A.tracked?'مسجل':'مفيش تسجيل'):A.tracked+' من '+A.n+' يوم مسجل';
  var SEG=[['day','يومي'],['week','أسبوعي'],['month','شهري'],['year','سنوي']];
  var h='<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:14px"><div class="seg" role="group" aria-label="الفترة">'+
    SEG.map(function(s){return '<button data-act="emode" data-arg="'+s[0]+'" aria-pressed="'+(mode===s[0])+'">'+s[1]+'</button>'}).join('')+'</div>'+
    (cur?'':'<button class="btn sm" data-act="enow">'+W.now+'</button>')+'</div>'+
    '<div class="datenav"><button class="icon-btn" data-act="eprev" aria-label="الفترة اللي قبلها">›</button><div class="t"><b class="num">'+title+'</b><span>'+sub+'</span></div><button class="icon-btn" data-act="enext" aria-label="الفترة اللي بعدها">‹</button></div></div>';

  if(mode==='week') h+=wrCard(keys[0]);
  h+=carryReview(keys,mode);
  h+=sleepReview(keys,evalKeys(shiftAnchor(ui.eAnchor,mode,-1),mode),mode);
  var delta='';
  if(A.avg!=null&&P.avg!=null){
    var dd=Math.round(A.avg-P.avg);
    delta='<div class="delta '+(dd>=0?'up':'down')+' num">'+(dd===0?'زي '+W.prev:(dd>0?'▲ أحسن بـ '+dd+' نقطة':'▼ أقل بـ '+Math.abs(dd)+' نقطة')+' من '+W.prev)+'</div>';
  }
  var tg=0, pgl=0;
  keys.forEach(function(k){var g=gw(k); pgl+=g.pray; tg+=g.taskRate});
  pgl=Math.round(pgl/keys.length*10)/10; tg=Math.round(tg/keys.length);
  if(mode==='month'||mode==='year'){var MG=gRes(mode,mode==='month'?ui.eAnchor.slice(0,7):ui.eAnchor.slice(0,4)); if(MG.explicit){pgl=Math.min(5,MG.v.pray); tg=Math.min(100,MG.v.taskRate)}}
  var PP=prayProg(A,keys,pgl);
  var tPct=A.total?A.done/A.total*100:0;
  h+='<div class="card"><div class="score-head"><div class="big num">'+(A.avg==null?'—':Math.round(A.avg))+'<small>%</small></div><div><div class="lvl">'+(A.avg==null?'مفيش بيانات':lvl(A.avg))+'</div><div class="muted" style="font-size:13px;margin:4px 0 2px">متوسط درجة اليوم (مهام + صلاة)</div>'+delta+'</div></div>'+
    '<div class="meters">'+
    meter('المهام','--task',A.total?A.done+' من '+A.total+' (هدفك '+tg+'%)':'مفيش مهام',tPct)+
    meter('الصلاة','--pc-pray',PP.txt,PP.pct)+'</div></div>';

  h+='<button class="card mcard" data-act="emoms"><span class="mc-h"><span class="fold-t"><b>لحظات مثيرة</b></span><i class="chev" aria-hidden="true">‹</i></span><span class="big num" style="display:block;margin-top:6px">'+momsIn(keys).length+'</span></button>';

  var gs=chartGroups(mode,ui.eAnchor), si=scoreItems(gs);
  h+='<div class="card chartbox"><h2>درجة الإنجاز (مهام + صلاة) '+(mode==='year'?'شهر بشهر':'يوم بيوم')+'</h2>'+
    proChart('score',si,{max:100,ticks:[0,50,100],fmt:function(t){return t+'%'},color:'--score',aria:'إنجاز المهام',h:190,sel:defSel(gs,si,mode,ui.eAnchor),legend:'<span><i class="dot" style="background:var(--score)"></i>'+(mode==='year'?'متوسط الشهر':'تحقيق اليوم')+'</span><span>100% = حققت هدف المهام والصلاة</span>'})+'</div>';

  h+=prayReview(A,P,mode);
  h+=glowReview(A,P,mode);
  h+=spendReview(A,P,mode);
  h+=funReview(A,P,mode);
  h+=moodReview()+heatReview();
  return h;
}

function gShift(a,mode,dir){
  if(mode==='week') return addDays(a,7*dir);
  if(mode==='month') return shiftAnchor(a,'month',dir);
  return (+a.slice(0,4)+dir)+'-01-01';
}
function gLbl(m,k){return m==='week'?rangeLabel(k,addDays(k,6)):m==='month'?MONTHS[+k.slice(5,7)-1]+' '+k.slice(0,4):k}
