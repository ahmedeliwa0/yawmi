/* ---------- views ---------- */
/* the numbers behind the screens live in src/data/calc.ts; the tables stay the same
   objects so every caller keeps working */
var CALC_DEPS:any = {
  esc:esc, num:num, r2:r2, habsActive:habsActive, todayKey:todayKey, addDays:addDays,
  get days(){ return days }, get goals(){ return goals }
};
var SPC = K.SPC, WRD = K.WRD, PR = K.PR;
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

/* the month view lives in src/screens/monthview.ts */
var MONTHVIEW = MONTHVIEWX.monthView({ parse:parse, addDays:addDays, key:key, p2:p2, todayKey:todayKey, daysIn:daysIn, monthOf:monthOf, dayNum:dayNum, longDate:longDate, monthWeeks:monthWeeks, weekStart:weekStart, rangeLabel:rangeLabel, MONTHS:MONTHS, WDS:WDS, agg:agg, num:num, dayM:function(k){ return dayM(k) }, dayPanel:function(k){ return dayPanel(k) }, periodKeys:function(m,a){ return periodKeys(m,a) }, get ui(){ return ui } });
function monthView(...a:any[]){ return (MONTHVIEW.monthView as any)(...a) }
function evalKeys(...a:any[]){ return (MONTHVIEW.evalKeys as any)(...a) }
function shiftAnchor(...a:any[]){ return (MONTHVIEW.shiftAnchor as any)(...a) }

/* ---------- charts ---------- */
function chartW(){var v=gid('view'); return Math.max(260,(v?v.clientWidth:340)-38)}
/* the chart furniture lives in src/screens/chart.ts */
function topRound(...a){ return CHART.topRound(...a) }
function frame(...a){ return CHART.frame(...a) }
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

  /* رسم واحد للصفحة: آخر ٧ أيام، وأزرار صغيرة تغيّر المقياس من غير ما الصفحة تتحرك */
  var MET=[['score','درجة','--score'],['pray','صلاة','--pc-pray'],['task','مهام','--task'],['spend','مصروف','--spend'],['fun','ركوب','--fun']];
  var em=ui.eMetric||'score';
  var g7=week7();
  var it7=em==='task'?taskItems(g7):em==='spend'?spendItems(g7):em==='fun'?funItems(g7):em==='pray'?prayItems(g7):scoreItems(g7);
  var mx7=0; it7.forEach(function(x){if(x.v>mx7) mx7=x.v});
  var nm7=niceMax(mx7,10), sum7=0, cnt7=0;
  it7.forEach(function(x){if(x.v!=null){sum7+=+x.v||0; cnt7++}});
  var cfg7=em==='pray'?{max:5,ticks:[0,5],fmt:function(t){return t},color:'--pc-pray',aria:'الصلوات في آخر 7 أيام'}
          :em==='task'?{max:100,ticks:[0,50,100],fmt:function(t){return t+'%'},color:'--task',aria:'نسبة المهام في آخر 7 أيام'}
          :em==='spend'?{max:nm7,ticks:[0,nm7/2,nm7],fmt:function(t){return num(t)},color:'--spend',aria:'المصروفات في آخر 7 أيام'}
          :em==='fun'?{max:nm7,ticks:[0,nm7/2,nm7],fmt:function(t){return num(t)},color:'--fun',aria:'كيلومترات الرحلات في آخر 7 أيام'}
          :{max:100,ticks:[0,50,100],fmt:function(t){return t+'%'},color:'--score',aria:'درجة اليوم في آخر 7 أيام'};
  var lab7=em==='pray'?(Math.round(sum7)+' صلاة'):em==='task'?(cnt7?(Math.round(sum7/cnt7)+'% متوسط'):'مفيش مهام'):em==='spend'?(num(r2(sum7))+' ج'):em==='fun'?(num(r2(sum7))+' كم'):(cnt7?(Math.round(sum7/cnt7)+'% متوسط'):'مفيش بيانات');
  h+='<div class="card chartbox yc-one"><div class="yc-hd"><b>آخر 7 أيام</b><span class="num">'+lab7+'</span></div>'+
    '<div class="yc-seg" role="group" aria-label="المقياس">'+MET.map(function(m){return '<button data-act="emetric" data-arg="'+m[0]+'" aria-pressed="'+(em===m[0])+'" style="--c:var('+m[2]+')">'+m[1]+'</button>'}).join('')+'</div>'+
    proChart('one',it7,{max:cfg7.max,ticks:cfg7.ticks,fmt:cfg7.fmt,color:cfg7.color,aria:cfg7.aria,h:150,fit:true,sel:defSel(g7,it7,'week',todayKey())})+'</div>';

  if(mode==='week') h+=wrCard(keys[0]);
  h+=carryReview(keys,mode);
  h+=sleepReview(keys,evalKeys(shiftAnchor(ui.eAnchor,mode,-1),mode),mode);
  var delta='';
  if(A.avg!=null&&P.avg!=null){
    var dd=Math.round(A.avg-P.avg);
    delta='<span class="delta '+(dd>=0?'up':'down')+' num">'+(dd===0?'زي '+W.prev:(dd>0?'▲ أحسن بـ '+dd:'▼ أقل بـ '+Math.abs(dd))+' من '+W.prev)+'</span>';
  }
  var tg=0, pgl=0;
  keys.forEach(function(k){var g=gw(k); pgl+=g.pray; tg+=g.taskRate});
  pgl=Math.round(pgl/keys.length*10)/10; tg=Math.round(tg/keys.length);
  if(mode==='month'||mode==='year'){var MG=gRes(mode,mode==='month'?ui.eAnchor.slice(0,7):ui.eAnchor.slice(0,4)); if(MG.explicit){pgl=Math.min(5,MG.v.pray); tg=Math.min(100,MG.v.taskRate)}}
  var PP=prayProg(A,keys,pgl);
  var tPct=A.total?A.done/A.total*100:0;
  h+='<div class="card"><div class="yc-hd"><b>درجة اليوم</b><span>متوسط مهام + صلاة</span></div>'+
    '<div class="yc-big"><b class="num">'+(A.avg==null?'—':Math.round(A.avg))+'%</b><span class="lvl">'+(A.avg==null?'مفيش بيانات':lvl(A.avg))+'</span>'+delta+'</div>'+
    '<div class="yc-2m">'+
    meter('المهام','--task',A.total?A.done+' من '+A.total+' (هدفك '+tg+'%)':'مفيش مهام',tPct)+
    meter('الصلاة','--pc-pray',PP.txt,PP.pct)+'</div></div>';

  h+='<button class="card yc-row" data-act="emoms"><b>لحظات مثيرة</b><span class="num">'+momsIn(keys).length+'</span><i class="chev" aria-hidden="true">‹</i></button>';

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
