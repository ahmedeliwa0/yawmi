/* The plan path: turning what he typed into a plan, sanitizing it, the model call and its one
   retry, the preview, and sending. Reads and writes the bar's own state through the deps. */

const CMD_OOS = 'الشريط للمواعيد والمهام بس، والباقي من زر المشاركة';

export interface PlanDeps {
  getDay: any;
  cmdFindLoose: any;
  cmdAiUrl: any;
  cmdDayGuard: any;
  cmdDayPhrase: any;
  cmdDigits: any;
  cmdDo: any;
  cmdDone: any;
  cmdDrawLog: any;
  cmdFind: any;
  cmdHourHit: any;
  cmdItemWords: any;
  cmdLogAdd: any;
  cmdMultiAsk: any;
  cmdNorm: any;
  cmdPeriodGuard: any;
  cmdPick: any;
  cmdPlanWords: any;
  cmdSanDay: any;
  cmdSanOld: any;
  cmdSanTime: any;
  cmdSharedDay: any;
  cmdStripRaw: any;
  cmdTimeFromMs: any;
  cmdTimeFromR: any;
  cmdTitleFix: any;
  cmdTitleOk: any;
  cmdWaitClear: any;
  cmdYesNo: any;
  gid: any;
  p2: any;
  todayKey: any;
  val: any;
  addDays: any;
  CMDPEND: any;
  CMDLAST: any;
  CMDCTX: any;
  readonly CMDGEN: number;
  CMDLOG: any;
  CMDSENT: any;
  CMDASK: any;
  CMD_SECNAME: any;
}

export function plans(P: PlanDeps) {
function cmdActPlan(a) {
  if (!a || typeof a !== 'object') return null;
  if (/^(spend|open|settings)$/.test(String(a.op || '')) || String(a.kind || '') === 'expense') return { intent: 'oos' };
  var op = String(a.op || ''), kind = /^(event|task|expense)$/.test(String(a.kind || '')) ? String(a.kind) : '';
  var k = P.cmdSanDay(a.day), tm = P.cmdSanTime(a.time), ti = String(a.title || '').trim().slice(0, 80);
  var amt = +a.amount || 0, note = String(a.note || '').trim().slice(0, 60);
  ti = P.cmdTitleFix(ti);
  var nk = a.newDay ? P.cmdSanDay(a.newDay) : null, nt = P.cmdSanTime(a.newTime);
  if (op === 'add') {
    if (!ti && amt > 0) op = 'spend';
    else {
      if (!ti) return { intent: 'ask', q: 'الحاجة دي اسمها إيه باختصار؟' };
      if (kind === 'expense') return { intent: 'spend', k: k, amount: amt > 0 ? amt : 0, note: ti };
      if (kind === 'event') { if (!tm) return { intent: 'ask', q: 'الساعة كام في «' + ti + '»؟' }; return { intent: 'event', k: k, title: ti, time: tm, remind: true } }
      return { intent: 'task', k: k, title: ti, time: tm, remind: !!tm };
    }
  }
  if (op === 'spend') {
    if (!(amt > 0 && amt < 1000000)) return null;
    return { intent: 'spend', k: k, amount: amt, note: note || ti };
  }
  if (op === 'open') return P.CMD_SECNAME[String(a.sec || '')] ? { intent: 'open', sec: String(a.sec) } : null;
  if (op === 'list' || op === 'query') return { intent: 'brief', k: k, kind: kind };
  /* الباقي محتاج نلاقي الحاجة في بياناته */
  var scopeDay = String(a.scope || '') === 'day', hit = [];
  if (kind === 'expense') hit = P.cmdFindLoose('expense', ti || note, k);
  else if (ti) {
    hit = P.cmdFindLoose(kind || 'event', ti, k);
    /* اليوم اللي قاله المخ مش مضمون — بندوّر في كل الأيام قبل ما نقول مش لاقي */
    if (!hit.length) hit = P.cmdFindLoose(kind || 'event', ti).concat(P.cmdFindLoose('task', ti)).concat(P.cmdFindLoose('event', ti));
  }
  if (!hit.length && tm && kind !== 'expense') {
    hit = P.cmdHourHit(kind || 'event', tm, k);
    if (!hit.length) hit = P.cmdHourHit('event', tm, k);
  }
  if (scopeDay && !ti && !tm) {
    var arr = kind === 'task' ? (P.getDay(k).tasks || []).filter(function (x) { return !x.d })
      : (P.getDay(k).evs || []).filter(function (x) { return !x.del });
    var nounS = kind === 'task' ? 'مهام' : 'مواعيد';
    if (!arr.length) return { intent: 'ask', q: 'مفيش ' + nounS + ' ' + P.cmdDayPhrase(k) + ' — مفيش حاجة ألغيها.' };
    return { intent: 'ask', kind: 'delall',
      partial: { intent: 'delall', kind: kind || 'event', k: k, ids: arr.map(function (x) { return x.id }) },
      q: 'عندك ' + P.cmdDigits(arr.length) + ' ' + nounS + ' ' + P.cmdDayPhrase(k) + ': ' + arr.slice(0, 8).map(function (x) { return P.cmdItemWords(kind || 'event', x, k) }).join(' · ') + '. ألغيهم كلهم؟' };
  }
  if (!hit.length) {
    if (op === 'cancel' || op === 'delete') {
      return { intent: 'ask', q: 'مفيش ' + (kind === 'task' ? 'مهمة' : kind === 'expense' ? 'مصروف' : 'موعد') + ' ' + P.cmdDayPhrase(k) + (ti ? ' اسمه «' + ti + '»' : '') + ' — مفيش حاجة ألغيها.' };
    }
    return { intent: 'ask', q: 'مش لاقي ' + (ti ? '«' + ti + '»' : 'الحاجة دي') + ' ' + P.cmdDayPhrase(k) + '.' };
  }
  var pick = P.cmdPick(hit);
  if (op === 'complete') {
    return pick.kind === 'task' ? { intent: 'done', k: pick.k, id: pick.it.id, name: pick.it.t } : { intent: 'ask', q: '«' + (pick.it.t || '') + '» مش مهمة، فمش هعلّمها خلصت.' };
  }
  if (op === 'edit') {
    var mtime = nt || tm;
    if (!mtime && nk) mtime = pick.kind === 'task' ? P.cmdTimeFromR(pick.it.r) : P.cmdTimeFromMs(pick.it.s);
    if (!mtime && !(nk && pick.kind === 'task')) return { intent: 'ask', q: 'أحطّه إمتى؟' };
    return { intent: 'move', k: nk || k, id: pick.it.id, name: pick.it.t || '', kindOf: pick.kind, time: mtime };
  }
  return { intent: 'del', kind: pick.kind, k: pick.k, id: pick.it.id, name: pick.it.t || pick.it.n || '', others: hit.length - 1 };
}
function cmdSan(j) {
  if (!j || typeof j !== 'object') return null;
  var acts = j.actions instanceof Array ? j.actions : null, plans = [], i, pl;
  var oos = false;
  if (acts) for (i = 0; i < acts.length && i < 12; i++) { pl = cmdActPlan(acts[i]); if (pl && pl.intent === 'oos') oos = true; else if (pl) plans.push(pl) }
  if (oos) return { answer: (P as any).CMD_OOS };
  if (plans.length) {
    var ans = '';
    return plans.length === 1 ? { plan: plans[0], answer: ans } : { plan: P.cmdMultiAsk(plans), answer: ans };
  }
  var it = String(j.intent || '');
  if (it === 'clarify') { var cq = String(j.clarify || '').trim().slice(0, 160); if (cq) return { ask: cq } }
  if (it === 'answer') { var an = String(j.answer || '').trim().slice(0, 400); if (an) return { answer: an } }
  var old = P.cmdSanOld(j);
  return old ? { plan: old, answer: '' } : null;
}
function cmdAiToken(){
  return new Promise(function (res) {
    try {
      var f = window.firebase;
      if (!f || !f.auth) return res('');
      var cu = f.auth().currentUser;
      if (!cu) return res('');
      cu.getIdToken().then(function (t) { res(t || '') }).catch(function () { res('') });
    } catch (e) { res('') }
  });
}
function cmdDataCtx(){
  var out = {}, nm = ['النهارده', 'بكره'], i, k, d;
  for (i = 0; i < 2; i++) {
    k = i ? P.addDays(P.todayKey(), 1) : P.todayKey();
    d = P.getDay(k) || {};
    var evs = (d.evs || []).filter(function (x) { return !x.del }), tasks = d.tasks || [];
    out[nm[i]] = {
      ne: evs.length, nt: tasks.length,
      evs: evs.slice(0, 8).map(function (x) {
        var t = new Date(x.s);
        return { t: String(x.t || '').slice(0, 22), hm: P.p2(t.getHours()) + ':' + P.p2(t.getMinutes()) };
      }),
      tasks: tasks.slice(0, 8).map(function (x) { return { t: String(x.t || '').slice(0, 22), d: !!x.d } })
    };
  }
  return out;
}
function cmdAiAsk(raw, retried?, withIndex?){
  var url = P.cmdAiUrl();
  if (!url) return Promise.resolve(null);
  return cmdAiToken().then(function (tk) {
    var hd = { 'Content-Type': 'application/json' };
    if (tk) (hd as any).Authorization = 'Bearer ' + tk;
    var lastA = P.CMDLAST ? { op: P.CMDLAST.op || '', kind: P.CMDLAST.kind || '', name: P.CMDLAST.name || '', k: P.CMDLAST.k || '', time: P.CMDLAST.time || null } : null;
    var dc = null;
    try { if (withIndex) dc = cmdDataCtx() } catch (e) { dc = null }
    return fetch(url, { method: 'POST', headers: hd, body: JSON.stringify({ q: raw, v: 5, ctx: P.CMDCTX.slice(-4), last: lastA, data: dc, ask: P.CMDASK || '',
      pend: (P.CMDPEND && P.CMDPEND.kind === 'batch') ? { q: String(P.CMDPEND.q || ''), plans: (P.CMDPEND.partial && P.CMDPEND.partial.plans) || [] } : null }) });
  }).then(function (r) { return r.ok ? r.json() : 'down' })
    .then(function (j) { if (j === 'down' || (j && j.err)) return aiRetry(raw, retried, withIndex); if (j && j.intent === 'need_data') return withIndex ? { ask: 'تقصد أنهي حاجة بالظبط؟' } : cmdAiAsk(raw, retried, true); j = P.cmdPeriodGuard(raw, P.cmdDayGuard(raw, j)); if (j && j.ask) return j; return cmdSan(j) })
    .catch(function () { return aiRetry(raw, retried, withIndex) });
}
function aiRetry(raw, retried, withIndex) {
  if (retried) return 'down';
  return new Promise(function (res) { setTimeout(res, 400) }).then(function () { return cmdAiAsk(raw, true) });
}
function cmdPlanOk(p, sent) {
  var a, i;
  if (!p || typeof p !== 'object') return false;
  if (p.kind === 'batch' && p.partial) p = p.partial;
  if (p.intent === 'batch') {
    a = p.plans || [];
    if (!a.length) return false;
    for (i = 0; i < a.length; i++) if (!cmdPlanOk(a[i], sent)) return false;
    return true;
  }
  if (p.intent === 'task' || p.intent === 'event') return P.cmdTitleOk(p.title, sent);
  if (p.intent === 'spend') return !p.note || P.cmdTitleOk(p.note, sent) || P.cmdTitleOk(p.title, sent);
  return true;
}
function cmdStraight(p) {
  return !!(p && (p.intent === 'task' || p.intent === 'event' || p.intent === 'spend' || p.intent === 'open' || p.intent === 'gear'));
}
function cmdPreview(p) {
  var w;
  if (!p) return null;
  if (p.kind === 'batch' && p.partial) p = p.partial;
  if (p.intent === 'batch') return P.cmdMultiAsk(p.plans);
  w = P.cmdPlanWords(p);
  if (!w) return null;
  var h1 = 'هعمل حاجة واحدة' + P.cmdSharedDay([p]) + ':';
  return { intent: 'ask', kind: 'batch', partial: { intent: 'batch', plans: [p] }, head: h1, lines: ['١) ' + w], q: h1 + '\n١) ' + w + '\nأنفذ؟' };
}
function cmdSend(txt) {
  var raw = String(txt == null ? (P.val('cmdIn') || '') : txt).trim();
  if (!raw) { var i0 = P.gid('cmdIn'); if (i0) i0.focus(); return }
  var inp = P.gid('cmdIn');
  if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input')); }
  P.cmdLogAdd({ w: 'u', t: raw });
  P.CMDSENT = raw;
  var pend0 = P.CMDPEND, pendAsk = !!(pend0 && (pend0.kind === 'batch' || pend0.kind === 'delall')), yn = pendAsk ? P.cmdYesNo(raw) : '';
  /* خطة معروضة + «تمام»/«سيبها»: تنفيذ محلي بحت، من غير نداء للمخ */
  if (yn) {
    P.CMDPEND = null; P.CMDASK = null; P.cmdWaitClear();
    if (yn === 'no') { P.cmdDone(raw, { say: 'تمام، مفيش حاجة اتكتبت.' }); return }
    var r0;
    try { r0 = P.cmdDo(pend0.partial) } catch (e) { r0 = { say: 'مقدرتش أنفذ: ' + ((e && e.message) || e) } }
    P.cmdDone(raw, r0); return;
  }
  if (pendAsk && pend0.q) P.CMDASK = pend0.q;
  P.CMDLOG.push({ w: 'a', t: 'بفكر…', sys: 1, wait: 1 });
  P.cmdDrawLog();
  const generation = P.CMDGEN;
  cmdAiAsk(raw).then(function (out) {
    if (generation !== P.CMDGEN) return; // Clear was tapped while this reply was in flight.
    P.CMDPEND = null;
    if (out === 'down') { P.cmdDone(raw, { say: 'مش قادر أفهم دلوقتي — مفيش حاجة اتكتبت. جرّب تاني بعد لحظة.' }); return }
    if (!out) { P.CMDASK = null; P.cmdDone(raw, { say: 'مش فاهم الجملة دي — مفيش حاجة اتكتبت. قولها بصيغة تانية.' }); return }
    if (out.ask) { P.CMDASK = out.ask; P.cmdDone(raw, { say: out.ask }); return }
    if (!out.plan) { P.CMDASK = null; P.cmdDone(raw, { say: out.answer || 'مش فاهم الجملة دي — مفيش حاجة اتكتبت.' }); return }
    P.CMDASK = null;
    var p = out.plan;
    if (!cmdPlanOk(p, raw)) { P.cmdDone(raw, { say: 'مش فاهم الحاجة دي اسمها إيه بالظبط — مفيش حاجة اتكتبت. قولها كلمة أو اتنين.' }); return }
    /* «ألغيهم كلهم؟» = معاينة بزرارين، والخطة بتتسلّح هنا */
    if (p.intent === 'ask' && p.kind === 'delall' && p.partial) {
      P.CMDPEND = { kind: 'delall', partial: p.partial, q: p.q };
      P.cmdDone(raw, { say: p.q }); return;
    }
    if (p.intent === 'brief') { P.cmdDone(raw, P.cmdDo(p)); return; }
    if (cmdStraight(p)) {
      var r1;
      try { r1 = P.cmdDo(p) } catch (e) { r1 = { say: 'مقدرتش أنفذ: ' + ((e && e.message) || e) } }
      if (out.answer) r1.say = String(r1.say || '') + '\n' + out.answer;
      P.cmdDone(raw, r1); return;
    }
    var prev = cmdPreview(p);
    if (!prev) {
      if (p.q) { P.CMDASK = p.q; P.cmdDone(raw, { say: p.q }); return }
      P.cmdDone(raw, { say: 'مش فاهم الجملة دي — مفيش حاجة اتكتبت.' }); return
    }
    P.CMDPEND = { kind: 'batch', partial: prev.partial, q: prev.q };
    var res = { say: prev.q, head: prev.head, list: prev.lines };
    if (out.answer) res.say = String(res.say || '') + '\n' + out.answer;
    P.cmdDone(raw, res);
  });
}
  return { cmdActPlan, cmdSan, cmdAiToken, cmdDataCtx, cmdAiAsk, aiRetry, cmdPlanOk, cmdStraight, cmdPreview, cmdSend, CMD_OOS };
}
