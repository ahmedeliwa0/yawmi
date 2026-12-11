/* ---------- التنفيذ ---------- */
/* the wording layer now lives in src/bar/when.ts; these wrappers keep the old call
   sites working and hand it today's key */
var cmdDigits = W.cmdDigits, cmdClockTxt = W.cmdClockTxt, cmdDateTxt = W.cmdDateTxt;
function cmdDayWord(k){ return W.cmdDayWord(k, todayKey()) }
var cmdClockWords = W.cmdClockWords, cmdTimeFromR = W.cmdTimeFromR, cmdTimeFromMs = W.cmdTimeFromMs;
function cmdWhenTxt(p){ return W.cmdWhenTxt(p, todayKey()) }

var CMDNAV = {
  tasks: function () { ui.dayKey = todayKey(); setTab('day'); (A_ as any).openpage('tasks') },
  notes: function () { ui.dayKey = todayKey(); setTab('day'); (A_ as any).openpage('notes') },
  spend: function () { (A_ as any).gospend() },
  fun: function () { (A_ as any).gofun() },
  cal: function () { setTab('cal') },
  study: function () { setTab('study') },
  habits: function () { ui.dayKey = todayKey(); setTab('day'); (A_ as any).dsub('habits') },
  pray: function () { ui.dayKey = todayKey(); setTab('day'); (A_ as any).dsub('pray') },
  week: function () { (A_ as any).wgo('week') },
  moments: function () { ui.dayKey = todayKey(); setTab('moments') },
  goals: function () { setTab('goals') }
};
/* the execution path lives in src/bar/exec.ts now. This hands it the page's own
   functions and its mutable state, so the branches keep writing into the same places. */
var EXEC_DEPS:any = {
  editDay:editDay, commit:commit, uid:uid, render:render, evSave:evSave, evDrop:evDrop,
  getDay:getDay, todayKey:todayKey, cmdDayPhrase:cmdDayPhrase, num:num, r2:r2, cmdDigits:cmdDigits,
  cmdClockWords:cmdClockWords, cmdTimeFromMs:cmdTimeFromMs, cmdTimeFromR:cmdTimeFromR, cmdWhenTxt:cmdWhenTxt,
  cmdOpen:cmdOpen, cmdDrawLearn:cmdDrawLearn, cmdDays:cmdDays, cmdDoneWords:cmdDoneWords,
  cmdSharedDay:cmdSharedDay, cmdItemWords:cmdItemWords, cmdDo:function(pl){ return cmdDo(pl) },
  p2:p2, CMD_SECNAME:CMD_SECNAME, CMDNAV:CMDNAV,
  get last(){ return CMDLAST }, set last(v){ CMDLAST = v },
  get batch(){ return CMDBATCH }, set batch(v){ CMDBATCH = v },
  get gear(){ return CMDGEAR }, set gear(v){ CMDGEAR = v },
  get pend(){ return CMDPEND }, set pend(v){ CMDPEND = v }
};
function cmdDoOne(p){ return X.runPlan(p, EXEC_DEPS) }
function cmdDo(p){
  if (p && typeof p.title === 'string' && p.title) {
    var _tt = cmdTitleFix(p.title);
    if (!_tt) return { say: 'اسم إيه بالظبط؟' };
    p.title = _tt;
  }
  if (!p) return { say: 'مش فاهم.' };
  if (p.intent === 'ask') {
    /* السؤال المعلّق بيتسلّح هنا، لأن cmdDo بيرجع قبل cmdDoOne في حالة ask */
    if (p.kind === 'delall' && p.partial) CMDPEND = { kind: 'delall', partial: p.partial, q: p.q };
    if (p.kind === 'batch' && p.partial) CMDPEND = { kind: 'batch', partial: p.partial, q: p.q };
    return { say: p.q };
  }
  if (p.intent !== 'multi') return cmdDoOne(p);
  var says = [], undos = [], closed = false, i;
  for (i = 0; i < p.plans.length; i++) {
    var r = cmdDoOne(p.plans[i]);
    if (r.say) says.push(r.say);
    if (r.undo) undos.push(r.undo);
    if (r.close) closed = true;
  }
  return {
    say: says.join('\n'),
    list: says,
    close: closed,
    undo: undos.length ? function () { for (var j = undos.length - 1; j >= 0; j--) undos[j](); render() } : null
  };
}
