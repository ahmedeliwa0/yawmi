/* ---------- camp + where ---------- */
/* the camp and the carried tasks live in src/data/camp.ts */
var CAMP_DEPS:any = {
  todayKey:todayKey, addDays:addDays, parse:parse,
  get days(){ return days }, get goals(){ return goals },
  campStats:function(keys){ return campStats(keys) }, agg:function(keys){ return agg(keys) }, avgA:function(n){ return avgA(n) }
};
var EVT = CMP.EVT;
function evName(c){ return CMP.evName(CAMP_DEPS,c) }
function hl(h){ return CMP.hl(CAMP_DEPS,h) }
function carryList(){ return CMP.carryList(CAMP_DEPS) }
function campEnd(c){ return CMP.campEnd(CAMP_DEPS,c) }
function cgIn(k){ return CMP.cgIn(CAMP_DEPS,k) }
function campGStat(c,g){ return CMP.campGStat(CAMP_DEPS,c,g) }
function campProg(c){ return CMP.campProg(CAMP_DEPS,c) }
function campKeysFor(s,len){ return CMP.campKeysFor(CAMP_DEPS,s,len) }
function campSum(c,len){ return CMP.campSum(CAMP_DEPS,c,len) }
function campSumLine(z,len){ return CMP.campSumLine(CAMP_DEPS,z,len) }
function campInfo(){ return CMP.campInfo(CAMP_DEPS) }
/* ---------- camp ---------- */



/* the carried tasks live in src/screens/carry.ts */
var CARRY = CARRYX.carry({ MONTHS:MONTHS, addDays:addDays, esc:esc, longDate:longDate, rangeLabel:rangeLabel, todayKey:todayKey, uid:uid, weekStart:weekStart, meter:function(...a:any[]){ return (meter as any)(...a) }, shortD:function(...a:any[]){ return (shortD as any)(...a) }, carryList:function(){ return carryList() }, get days(){ return days }, editDay:editDay, get ui(){ return ui } });
function carryLink(){ return CARRY.carryLink() }
function carryMove(...a:any[]){ return (CARRY.carryMove as any)(...a) }
function carryPage(){ return CARRY.carryPage() }
function carryReview(...a:any[]){ return (CARRY.carryReview as any)(...a) }

/* the where view lives in src/screens/whereview.ts */
var WHERE = WHEREX.where({ todayKey:todayKey, addDays:addDays, agg:function(k){ return agg(k) }, carryList:function(){ return carryList() }, campInfo:function(){ return campInfo() }, get goals(){ return goals }, glowC:function(x){ return glowC(x) }, parse:parse, elapsedN:function(k){ return elapsedN(k) }, esc:esc });
function whereView(){ return WHERE.whereView() }

/* ---------- camp tab ---------- */
var GOALSX2 = GOALSX2M.goalsViewFactory({
  addDays:addDays,
  agg:agg,
  carryList:carryList,
  elapsedN:elapsedN,
  esc:esc,
  gLbl:gLbl,
  gRes:gRes,
  gid:gid,
  glowC:glowC,
  get goals(){ return goals },
  pKey:pKey,
  parse:parse,
  rangeLabel:rangeLabel,
  shortD:shortD,
  todayKey:todayKey,
  get ui(){ return ui },
  val:val,
  weekStart:weekStart,
  get TICONS(){ return TICONS },
  connBody:connBody,
  dayM:dayM,
  digits:digits,
  lvl:lvl,
  pending:pending,
  wIdx:wIdx,
});
function goalsTop(...a:any[]){ return (GOALSX2.goalsTop as any)(...a) }
function goalPct(...a:any[]){ return (GOALSX2.goalPct as any)(...a) }
function goalTime(...a:any[]){ return (GOALSX2.goalTime as any)(...a) }
function goalStat(...a:any[]){ return (GOALSX2.goalStat as any)(...a) }
function hzTag(...a:any[]){ return (GOALSX2.hzTag as any)(...a) }
function wkRev(...a:any[]){ return (GOALSX2.wkRev as any)(...a) }
function weekPage(...a:any[]){ return (GOALSX2.weekPage as any)(...a) }
function weekCard(...a:any[]){ return (GOALSX2.weekCard as any)(...a) }
function wrCard(...a:any[]){ return (GOALSX2.wrCard as any)(...a) }
function glowProg(...a:any[]){ return (GOALSX2.glowProg as any)(...a) }
function glowView(...a:any[]){ return (GOALSX2.glowView as any)(...a) }
function syncView(...a:any[]){ return (GOALSX2.syncView as any)(...a) }
function connView(...a:any[]){ return (GOALSX2.connView as any)(...a) }
function settingsView(...a:any[]){ return (GOALSX2.settingsView as any)(...a) }
function goalsView(...a:any[]){ return (GOALSX2.goalsView as any)(...a) }
function dr(...a:any[]){ return (GOALSX2.dr as any)(...a) }
function cmSave(...a:any[]){ return (GOALSX2.cmSave as any)(...a) }
function cmDraftGoals(...a:any[]){ return (GOALSX2.cmDraftGoals as any)(...a) }
function cgPage(...a:any[]){ return (GOALSX2.cgPage as any)(...a) }
function rvPage(...a:any[]){ return (GOALSX2.rvPage as any)(...a) }
function hfCap(...a:any[]){ return (GOALSX2.hfCap as any)(...a) }
function taskIcon(...a:any[]){ return (GOALSX2.taskIcon as any)(...a) }








/* the camp card and screen live in src/screens/campview.ts */
var CAMPVIEW = CAMPVIEWX.campView({ campGStat:function(c,g){ return campGStat(c,g) }, campInfo:function(){ return campInfo() }, campProg:function(c){ return campProg(c) }, campSum:function(c,l){ return campSum(c,l) }, campSumLine:function(z,l){ return campSumLine(z,l) }, cmDraftGoals:function(){ return cmDraftGoals() }, get days(){ return days }, dr:function(){ return dr() }, esc:esc, get goals(){ return goals }, longDate:longDate, shortD:shortD, todayKey:todayKey });
function campStatsCard(...a:any[]){ return (CAMPVIEW.campStatsCard as any)(...a) }
function campView(){ return CAMPVIEW.campView() }
function campCard(){ return CAMPVIEW.campCard() }

/* the sleep marker lives in src/screens/sleep.ts */
var SLEEP = SLEEPX.sleep({ addDays:addDays, clock:clock, get days(){ return days }, dur:dur, todayKey:todayKey });
function openSleep(){ return SLEEP.openSleep() }
function slTxt(o){ return SLEEP.slTxt(o) }
function sleepBox(){ return SLEEP.sleepBox() }
function sleepTot(...a:any[]){ return (SLEEP.sleepTot as any)(...a) }
function sleepReview(...a:any[]){ return (SLEEP.sleepReview as any)(...a) }
setInterval(function(){var e=gid('slT'), o=openSleep(); if(e&&o) e.textContent=slTxt(o)},30000);
/* the habit maths lives in src/data/habits.ts */
var HABITS = HABITSX.habits({ get goals(){ return goals }, get days(){ return days }, addDays:addDays, todayKey:todayKey });
function habLv(...a:any[]){ return (HABITS.habLv as any)(...a) }
function habStage(...a:any[]){ return (HABITS.habStage as any)(...a) }
function habStreak(...a:any[]){ return (HABITS.habStreak as any)(...a) }
function habEnd(...a:any[]){ return (HABITS.habEnd as any)(...a) }
function habActive(...a:any[]){ return (HABITS.habActive as any)(...a) }
function habDone(...a:any[]){ return (HABITS.habDone as any)(...a) }
function habBest(...a:any[]){ return (HABITS.habBest as any)(...a) }
function hab30(...a:any[]){ return (HABITS.hab30 as any)(...a) }
function habCur(...a:any[]){ return (HABITS.habCur as any)(...a) }
var TICONS=[[/شراء|اشتري|سوق/,'🛒'],[/حليب|لبن/,'🥛'],[/خبز|عيش/,'🍞'],[/خضار|خضر/,'🥦'],[/فاكه/,'🍎'],[/بيض/,'🥚'],[/شاي|قهوة/,'☕'],[/ذاكر|مذاكر|دراس|مراجع|امتحان|كتاب|قراء|اقرا/,'📚'],[/رياض|جري|تمرين|جيم|عجل|مشي/,'🏃'],[/صلا|قرآن|قران|ورد|ذكر/,'🕌'],[/نوم|نام/,'😴'],[/دفع|فاتور|حساب|فلوس|مصروف/,'💳'],[/اتصل|كلم|مكالم/,'📞'],[/ايميل|إيميل|رسال|بريد/,'✉️'],[/تنظيف|غسيل|نضف|مطبخ/,'🧹'],[/دكتور|طبيب|علاج|دواء|مستشف/,'🩺'],[/سفر|حجز|تذكر|مطار/,'✈️'],[/هدية|عيد/,'🎁'],[/حذاء|جزم/,'👟'],[/شغل|عمل|اجتماع|مشروع|تسليم/,'💼'],[/بيت|منزل|شقة/,'🏠']];
/* the habits views live in src/screens/habitsview.ts */
var HABVIEW = HABVIEWX.habitsView({ addDays:addDays, cgIn:function(k){ return cgIn(k) }, cgPage:function(k,d){ return cgPage(k,d) }, esc:esc, lock:HABLOCK, get goals(){ return goals }, hab30:function(x){ return hab30(x) }, habActive:function(x,k){ return habActive(x,k) }, habBest:function(x){ return habBest(x) }, habCur:function(x){ return habCur(x) }, habDone:function(x,k){ return habDone(x,k) }, habEnd:function(x){ return habEnd(x) }, habStage:function(x){ return habStage(x) }, habStreak:function(id){ return habStreak(id) }, parse:parse, shortD:shortD, todayKey:todayKey, get ui(){ return ui } });
function habsActive(...a:any[]){ return (HABVIEW.habsActive as any)(...a) }
function habsPage(...a:any[]){ return (HABVIEW.habsPage as any)(...a) }
function habitsPage0(...a:any[]){ return (HABVIEW.habitsPage0 as any)(...a) }
function habitsPage(...a:any[]){ return (HABVIEW.habitsPage as any)(...a) }
function habsxView(){ return HABVIEW.habsxView() }
/* the camp numbers live in src/data/campstats.ts */
var CAMPSTATS = CAMPSTATSX.campStats({ EVT:EVT, get days(){ return days }, get goals(){ return goals }, habActive:function(x,k){ return habActive(x,k) }, longDate:longDate, todayKey:todayKey });
function campStats(...a:any[]){ return (CAMPSTATS.campStats as any)(...a) }
function avgA(...a:any[]){ return (CAMPSTATS.avgA as any)(...a) }
function campReview(...a:any[]){ return (CAMPSTATS.campReview as any)(...a) }



