/* ---------- الامتحانات ----------
   تاب جدول الامتحانات: قايمة واحدة في goals، وكل امتحان منها بيتحط كمان كموعد في يومه
   عشان التقويم وشاشة اليوم يشوفوه من غير أي حاجة زيادة. الرابط بيتقري من طبقة أندرويد
   جوه الأبك (مفيش CORS هناك)، وفي المتصفح بنجرّب وبنشرح لو اترفض. */
var EXAM_LEVEL1_URL = '';
/* جوه الأبك نفس الملف متحطوط جوه التطبيق (feeds/level1-exams.ics)، فبيتقرا من غير نت. */
function examDefaultUrl(){
  var C0=(window as any).Capacitor;
  if(C0&&C0.isNativePlatform&&C0.isNativePlatform()) return location.origin+'/feeds/level1-exams.ics';
  return location.origin+'/yawmi/feeds/level1-exams.ics';
}
var EXAM_STORE = EXAMX.examsStore({
  get days(){ return days },
  get goals(){ return goals },
  key:key,
  editDay:editDay,
  commit:commit,
  render:render,
  toast:toast,
  get ui(){ return ui },
  icsParse:icsParse,
  feedFetch:feedFetch,
  feedErr:feedErr,
  feedHost:feedHost,
  feedDrop:feedDrop,
  feeds:feeds
});
function exams(){ return EXAM_STORE.list() }
function examsSync(){ return EXAM_STORE.sync() }
function examsImport(u){ return EXAM_STORE.importUrl(u) }
function examsRefresh(m){ return EXAM_STORE.refresh(m) }
function examsDrop(){ return EXAM_STORE.drop() }
function examsAuto(){ return EXAM_STORE.auto() }
var EXAMPAGE = EXAMSVIEWX.examsPage({
  exams:function(){ return exams() },
  link:function(){ return EXAM_STORE.link() },
  at:function(){ return EXAM_STORE.at() },
  err:function(){ return EXAM_STORE.err() },
  get defaultUrl(){ return examDefaultUrl() },
  nextExam:function(now){ return EXAMX.xNext(exams(), now) },
  daysTo:function(a,b){ return EXAMX.xDays(a,b) },
  esc:esc,
  longDate:longDate,
  wd:function(k){ return WDS[wIdx(k)] },
  todayKey:todayKey,
  key:key,
  p2:p2,
  agoTxt:function(ms){ return agoTxt(ms) },
  get ui(){ return ui }
});
function examsView(){ return EXAMPAGE.examsView() }
