/* ---------- المخ: فهم حر ----------
   المخ بيرجّع قايمة أوامر مرتبة، وهنا بنحوّلها لأوامر يومي المحلية اللي بتتنفذ
   وبتتأكد وبتتراجع زي ما هي. مفيش أمر بيلمس بياناته قبل الفلتر ده. */
/* البحث اللي المخ بيطلبه: عنوان زي «موعد دكتور» أو «الدكتور» لازم يلاقي «دكتور» */
function cmdFindLoose(kind, ti, k) {
  var hit = cmdFind(kind, ti, k), s2, toks, i, out = [];
  if (hit.length) return hit;
  s2 = cmdStripRaw(ti);
  if (s2 && s2 !== ti) { hit = cmdFind(kind, s2, k); if (hit.length) return hit }
  toks = String(s2 || ti || '').split(' ').filter(Boolean);
  for (i = 0; i < toks.length; i++) out = out.concat(cmdFind(kind, toks[i], k));
  return out;
}
function cmdTitleFix(t){
  var s = String(t || '').replace(/\s+/g, ' ').trim(), i;
  if (s.split(' ').length > 8) return '';
  if (s && CMDSENT && cmdNorm(s) === cmdNorm(CMDSENT)) return '';
  for (i = 0; i < 3; i++) s = s.replace(/^(انه|إنه|ان|أن|إن|في|على|علي|بقى|كمان)\s+/, '');
  if (/^(ان|أن|إن|في|ده|دي|هو|هي|حاجه|حاجة|على|علي)$/.test(s)) return '';
  return s;
}
function cmdActPlan(a) {
  if (!a || typeof a !== 'object') return null;
  if (/^(spend|open|settings)$/.test(String(a.op || '')) || String(a.kind || '') === 'expense') return { intent: 'oos' };
  var op = String(a.op || ''), kind = /^(event|task|expense)$/.test(String(a.kind || '')) ? String(a.kind) : '';
  var k = cmdSanDay(a.day), tm = cmdSanTime(a.time), ti = String(a.title || '').trim().slice(0, 80);
  var amt = +a.amount || 0, note = String(a.note || '').trim().slice(0, 60);
  ti = cmdTitleFix(ti);
  var nk = a.newDay ? cmdSanDay(a.newDay) : null, nt = cmdSanTime(a.newTime);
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
  if (op === 'open') return CMD_SECNAME[String(a.sec || '')] ? { intent: 'open', sec: String(a.sec) } : null;
  if (op === 'settings') return { intent: 'gear' };
  if (op === 'list' || op === 'query') return { intent: 'brief', k: k, kind: kind };
  /* الباقي محتاج نلاقي الحاجة في بياناته */
  var scopeDay = String(a.scope || '') === 'day', hit = [];
  if (kind === 'expense') hit = cmdFindLoose('expense', ti || note, k);
  else if (ti) {
    hit = cmdFindLoose(kind || 'event', ti, k);
    /* اليوم اللي قاله المخ مش مضمون — بندوّر في كل الأيام قبل ما نقول مش لاقي */
    if (!hit.length) hit = cmdFindLoose(kind || 'event', ti).concat(cmdFindLoose('task', ti)).concat(cmdFindLoose('event', ti));
  }
  if (!hit.length && tm && kind !== 'expense') {
    hit = cmdHourHit(kind || 'event', tm, k);
    if (!hit.length) hit = cmdHourHit('event', tm, k);
  }
  if (scopeDay && !ti && !tm) {
    var arr = kind === 'task' ? (getDay(k).tasks || []).filter(function (x) { return !x.d })
      : (getDay(k).evs || []).filter(function (x) { return !x.del });
    var nounS = kind === 'task' ? 'مهام' : 'مواعيد';
    if (!arr.length) return { intent: 'ask', q: 'مفيش ' + nounS + ' ' + cmdDayPhrase(k) + ' — مفيش حاجة ألغيها.' };
    return { intent: 'ask', kind: 'delall',
      partial: { intent: 'delall', kind: kind || 'event', k: k, ids: arr.map(function (x) { return x.id }) },
      q: 'عندك ' + cmdDigits(arr.length) + ' ' + nounS + ' ' + cmdDayPhrase(k) + ': ' + arr.slice(0, 8).map(function (x) { return cmdItemWords(kind || 'event', x, k) }).join(' · ') + '. ألغيهم كلهم؟' };
  }
  if (!hit.length) {
    if (op === 'cancel' || op === 'delete') {
      return { intent: 'ask', q: 'مفيش ' + (kind === 'task' ? 'مهمة' : kind === 'expense' ? 'مصروف' : 'موعد') + ' ' + cmdDayPhrase(k) + (ti ? ' اسمه «' + ti + '»' : '') + ' — مفيش حاجة ألغيها.' };
    }
    return { intent: 'ask', q: 'مش لاقي ' + (ti ? '«' + ti + '»' : 'الحاجة دي') + ' ' + cmdDayPhrase(k) + '.' };
  }
  var pick = cmdPick(hit);
  if (op === 'complete') {
    return pick.kind === 'task' ? { intent: 'done', k: pick.k, id: pick.it.id, name: pick.it.t } : { intent: 'ask', q: '«' + (pick.it.t || '') + '» مش مهمة، فمش هعلّمها خلصت.' };
  }
  if (op === 'edit') {
    var mtime = nt || tm;
    if (!mtime && nk) mtime = pick.kind === 'task' ? cmdTimeFromR(pick.it.r) : cmdTimeFromMs(pick.it.s);
    if (!mtime && !(nk && pick.kind === 'task')) return { intent: 'ask', q: 'أحطّه إمتى؟' };
    return { intent: 'move', k: nk || k, id: pick.it.id, name: pick.it.t || '', kindOf: pick.kind, time: mtime };
  }
  return { intent: 'del', kind: pick.kind, k: pick.k, id: pick.it.id, name: pick.it.t || pick.it.n || '', others: hit.length - 1 };
}
var CMD_OOS = 'الشريط للمواعيد والمهام بس، والباقي من زر المشاركة';
function cmdSan(j) {
  if (!j || typeof j !== 'object') return null;
  var acts = j.actions instanceof Array ? j.actions : null, plans = [], i, pl;
  var oos = false;
  if (acts) for (i = 0; i < acts.length && i < 12; i++) { pl = cmdActPlan(acts[i]); if (pl && pl.intent === 'oos') oos = true; else if (pl) plans.push(pl) }
  if (oos) return { answer: CMD_OOS };
  if (plans.length) {
    var ans = '';
    return plans.length === 1 ? { plan: plans[0], answer: ans } : { plan: cmdMultiAsk(plans), answer: ans };
  }
  var it = String(j.intent || '');
  if (it === 'clarify') { var cq = String(j.clarify || '').trim().slice(0, 160); if (cq) return { ask: cq } }
  if (it === 'answer') { var an = String(j.answer || '').trim().slice(0, 400); if (an) return { answer: an } }
  var old = cmdSanOld(j);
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
/* Send a compact index only when the model asks for it. */
function cmdDataCtx(){
  var out = {}, nm = ['النهارده', 'بكره'], i, k, d;
  for (i = 0; i < 2; i++) {
    k = i ? addDays(todayKey(), 1) : todayKey();
    d = getDay(k) || {};
    var evs = (d.evs || []).filter(function (x) { return !x.del }), tasks = d.tasks || [];
    out[nm[i]] = {
      ne: evs.length, nt: tasks.length,
      evs: evs.slice(0, 8).map(function (x) {
        var t = new Date(x.s);
        return { t: String(x.t || '').slice(0, 22), hm: p2(t.getHours()) + ':' + p2(t.getMinutes()) };
      }),
      tasks: tasks.slice(0, 8).map(function (x) { return { t: String(x.t || '').slice(0, 22), d: !!x.d } })
    };
  }
  return out;
}
/* Time period guard: the model may misread «مش الصبح» or guess a bare hour. */
function cmdLatin(x){ return String(x || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d) }) }
/* Day guard: weekday names and بكره/بعد بكره are resolved here from the real calendar. */
function cmdDayNorm(x){ return cmdLatin(x).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/(^|\s)لل/g, '$1ال').replace(/(^|\s)لبكر/g, '$1بكر').replace(/(^|\s)لبعد(\s)/g, '$1بعد$2') }
function cmdDayGuard(raw, j){
  if (!j || !(j.actions instanceof Array)) return j;
  var t = ' ' + cmdDayNorm(raw) + ' ', hits = [], today = todayKey(), dow = new Date().getDay(), m, i, a;
  if (/(^|\s)بعد\s*بكر[هة](\s|$)/.test(t)) hits.push(2);
  else if (/(^|\s)بكر[هة](\s|$)/.test(t)) hits.push(1);
  if (/(^|\s)(النهارد[هة]?|انهارد[هة]?|الليله)(\s|$)/.test(t)) hits.push(0);
  var names = [['الاحد', 0], ['الاتنين', 1], ['الاثنين', 1], ['التلات', 2], ['الثلاثاء', 2], ['الاربع', 3], ['الاربعاء', 3], ['الخميس', 4], ['الجمعه', 5], ['السبت', 6]];
  for (i = 0; i < names.length; i++) if (t.indexOf(' ' + names[i][0] + ' ') >= 0) hits.push(((names[i][1] - dow + 7) % 7) || 7);
  if (hits.length !== 1) return j;
  var tk = addDays(today, hits[0]);
  for (i = 0; i < j.actions.length; i++) {
    a = j.actions[i];
    if (a.op === 'edit') {
      if (!a.newDay && !a.newTime && (a.day || today) !== tk) a.newDay = tk;
      else if (a.newTime && !a.newDay && (a.day || today) !== tk && /(^|\s)(خليه|خليها|حطه|حطها|انقله|انقلها|نقل)/.test(t)) a.newDay = tk;
    } else if (a.op === 'add' || a.op === 'spend' || a.op === 'list' || a.op === 'query') {
      if (!a.day || a.day === today) a.day = tk;
    }
  }
  return j;
}
function cmdPeriodGuard(raw, j){
  if (!j || !(j.actions instanceof Array)) return j;
  var t = cmdLatin(raw), neg = /(^|\s)(مش|مو|مش عايزه?|ماشي)\s*(ب|ال|بال)?(صبح|صباح|ص)(\s|$)/.test(t) ? 'pm' : /(^|\s)(مش|مو|مش عايزه?)\s*(ب|ال|بال)?(ليل|مساء|مسا|عصر|عشا|م)(\s|$)/.test(t) ? 'am' : '';
  var mark = /(صبح|صباح|مساء|مسا|ليل|عصر|ضهر|ظهر|مغرب|عشا|فجر|نهار|(^|\s)[صم](\s|$))/.test(t);
  var dig = /(^|[^\d:])(1[0-2]|[1-9])(?![\d:])/.test(t) && !/(^|[^\d])(1[3-9]|2[0-3]):[0-5]\d/.test(t);
  var noMin = !/(نص|نصف|ربع|تلت|:|دقيق|دقايق)/.test(t) && !/بعد\s*(\d+|ساع|ربع|نص|تلت)/.test(t);
  var hit = false, i, a, f, m;
  for (i = 0; i < j.actions.length; i++) {
    a = j.actions[i];
    for (f = 0; f < 2; f++) {
      var key = f ? 'newTime' : 'time';
      m = /^(\d{1,2}):(\d{2})$/.exec(String(a[key] || ''));
      if (!m) continue;
      hit = true;
      var h = +m[1], mi = +m[2];
      if (neg && h < 24) { h = neg === 'pm' ? (h % 12) + 12 : h % 12; if (noMin) mi = 0 }
      else if (noMin && mi === 30 && /بعد\s*شوي/.test(t)) mi = 0;
      a[key] = (h < 10 ? '0' : '') + h + ':' + (mi < 10 ? '0' : '') + mi;
    }
  }
  if (hit && dig && !neg && !mark) {
    /* a bare hour is never asked about: take its next upcoming occurrence from the clock */
    var hn = +/(^|[^\d:])(1[0-2]|[1-9])(?![\d:])/.exec(t)[2], nw = new Date(), nowM = nw.getHours() * 60 + nw.getMinutes();
    for (i = 0; i < j.actions.length; i++) {
      a = j.actions[i];
      var tk = a.newTime ? 'newTime' : 'time', dk = a.newTime ? 'newDay' : 'day', mm = /^(\d{1,2}):(\d{2})$/.exec(String(a[tk] || ''));
      if (!mm || (+mm[1]) % 12 !== hn % 12) continue;
      var dd = a[dk] || a.day || todayKey();
      if (dd !== todayKey()) continue;
      var mi2 = +mm[2], c1 = (hn % 12) * 60 + mi2, c2 = c1 + 720, pick = c1 > nowM ? c1 : c2 > nowM ? c2 : -1;
      if (pick < 0) { pick = c1; a[dk] = addDays(todayKey(), 1); if (a.newTime && !a.newDay) a.newDay = a[dk] }
      a[tk] = p2(Math.floor(pick / 60)) + ':' + p2(pick % 60);
    }
  }
  return j;
}
function cmdAiAsk(raw, retried, withIndex){
  var url = cmdAiUrl();
  if (!url) return Promise.resolve(null);
  return cmdAiToken().then(function (tk) {
    var hd = { 'Content-Type': 'application/json' };
    if (tk) hd.Authorization = 'Bearer ' + tk;
    var lastA = CMDLAST ? { op: CMDLAST.op || '', kind: CMDLAST.kind || '', name: CMDLAST.name || '', k: CMDLAST.k || '', time: CMDLAST.time || null } : null;
    var dc = null;
    try { if (withIndex) dc = cmdDataCtx() } catch (e) { dc = null }
    return fetch(url, { method: 'POST', headers: hd, body: JSON.stringify({ q: raw, v: 5, ctx: CMDCTX.slice(-4), last: lastA, data: dc, ask: CMDASK || '',
      pend: (CMDPEND && CMDPEND.kind === 'batch') ? { q: String(CMDPEND.q || ''), plans: (CMDPEND.partial && CMDPEND.partial.plans) || [] } : null }) });
  }).then(function (r) { return r.ok ? r.json() : 'down' })
    .then(function (j) { if (j === 'down' || (j && j.err)) return aiRetry(raw, retried, withIndex); if (j && j.intent === 'need_data') return withIndex ? { ask: 'تقصد أنهي حاجة بالظبط؟' } : cmdAiAsk(raw, retried, true); j = cmdPeriodGuard(raw, cmdDayGuard(raw, j)); if (j && j.ask) return j; return cmdSan(j) })
    .catch(function () { return aiRetry(raw, retried, withIndex) });
}
function aiRetry(raw, retried, withIndex) {
  if (retried) return 'down';
  return new Promise(function (res) { setTimeout(res, 400) }).then(function () { return cmdAiAsk(raw, true) });
}
/* المسار السريع: أوامر قصيرة معروفة بالحرف، عشان الدوسة المتكررة تفضل فورية */
/* ---------- الإرسال: مسار واحد للفهم ----------
   كل رسالة بتروح للمخ. مفيش أي رجوع لكلمات مفتاحية تفهم الجملة، ومفيش كتابة
   لو المخ ما فهمش أو وقع. اللي محلي هنا تلات حاجات بس، وكلها تنفيذ مش فهم:
   «تمام»/«سيبها» على خطة اتعرّضت، ودوسة الزرار اللي شايلة خطة جاهزة، والفلتر
   اللي بيرفض عنوان بيقرا كجملة. */
var CMDYES = /^(تمام|تم|ايوه|ايوا|ايوة|ماشي|يلا|نفذ|انفذ|اكد|اوك|موافق|الكل|كلهم|الغي الكل|الغيهم|امسحهم|شيلهم|امسح الكل|ok|yes)$/;
var CMDNO = /^(لا|لاء|سيب|سيبها|سيبهم|سيبيه|بلاش|مش|استني|استنى|كنسل|الغيه)$/;
function cmdYesNo(raw) {
  var s = cmdNorm(String(raw || '').replace(/[.!،,؟?]+$/, '')).trim();
  if (!s || s.split(' ').length > 2) return '';
  if (CMDYES.test(s)) return 'yes';
  if (CMDNO.test(s)) return 'no';
  return '';
}
/* العنوان لازم يبقى اسم قصير، مش جملة: لو بياخد كلامه كله أو فيه فعل أمر، مرفوض */
var CMD_VERB_SET = {};
(function () {
  var w = 'ضيف اضف اضيف زود حط حطلي سجل سجللي اعمل خلي فكرني ذكرني نبهني امسح امسحي شيل شيلها احذف الغي الغى الغيه كنسل خلصت خلص علم غير عدل اجل مد قدم افتح افتحلي وريني وديني خدني صرفت دفعت اشتريت روح خش'.split(' ');
  for (var i = 0; i < w.length; i++) CMD_VERB_SET[w[i]] = 1;
})();
function cmdTitleOk(t, sent) {
  var tt = cmdNorm(String(t || '')).split(' ').filter(Boolean);
  var ss = cmdNorm(String(sent || '')).split(' ').filter(Boolean), i, w, tstr;
  if (!tt.length || tt.length > 4) return false;
  for (i = 0; i < tt.length; i++) {
    w = tt[i].replace(/^و/, '').replace(/^ال/, '');
    if (CMD_VERB_SET[w]) return false;
  }
  if (!ss.length) return true;
  tstr = tt.join(' ');
  if (tstr === ss.join(' ')) return false;
  /* العنوان لو هو قطعة من كلامه وبيغطي معظمه، يبقى ده كلامه مش عنوان */
  if (ss.join(' ').indexOf(tstr) >= 0 && tt.length >= Math.ceil(ss.length * 0.7)) return false;
  return true;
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
  if (p.intent === 'task' || p.intent === 'event') return cmdTitleOk(p.title, sent);
  if (p.intent === 'spend') return !p.note || cmdTitleOk(p.note, sent) || cmdTitleOk(p.title, sent);
  return true;
}
/* الكتابة الواحدة الواضحة بتتنفذ على طول ومعاها زرار تراجع. أي تعديل أو إلغاء
   لبيانات موجودة، وأي خطة متعددة، بتتعرض الأول قبل ما تتكتب. */
function cmdStraight(p) {
  return !!(p && (p.intent === 'task' || p.intent === 'event' || p.intent === 'spend' || p.intent === 'open' || p.intent === 'gear'));
}
function cmdPreview(p) {
  var w;
  if (!p) return null;
  if (p.kind === 'batch' && p.partial) p = p.partial;
  if (p.intent === 'batch') return cmdMultiAsk(p.plans);
  w = cmdPlanWords(p);
  if (!w) return null;
  var h1 = 'هعمل حاجة واحدة' + cmdSharedDay([p]) + ':';
  return { intent: 'ask', kind: 'batch', partial: { intent: 'batch', plans: [p] }, head: h1, lines: ['١) ' + w], q: h1 + '\n١) ' + w + '\nأنفذ؟' };
}
function cmdSend(txt) {
  var raw = String(txt == null ? (val('cmdIn') || '') : txt).trim();
  if (!raw) { var i0 = gid('cmdIn'); if (i0) i0.focus(); return }
  var inp = gid('cmdIn'); if (inp) inp.value = '';
  cmdLogAdd({ w: 'u', t: raw });
  CMDSENT = raw;
  var pend0 = CMDPEND, pendAsk = !!(pend0 && (pend0.kind === 'batch' || pend0.kind === 'delall')), yn = pendAsk ? cmdYesNo(raw) : '';
  /* خطة معروضة + «تمام»/«سيبها»: تنفيذ محلي بحت، من غير نداء للمخ */
  if (yn) {
    CMDPEND = null; CMDASK = null; cmdWaitClear();
    if (yn === 'no') { cmdDone(raw, { say: 'تمام، مفيش حاجة اتكتبت.' }); return }
    var r0;
    try { r0 = cmdDo(pend0.partial) } catch (e) { r0 = { say: 'مقدرتش أنفذ: ' + ((e && e.message) || e) } }
    cmdDone(raw, r0); return;
  }
  if (pendAsk && pend0.q) CMDASK = pend0.q;
  CMDLOG.push({ w: 'a', t: 'بفكر…', sys: 1, wait: 1 });
  cmdDrawLog();
  cmdAiAsk(raw).then(function (out) {
    CMDPEND = null;
    if (out === 'down') { cmdDone(raw, { say: 'مش قادر أفهم دلوقتي — مفيش حاجة اتكتبت. جرّب تاني بعد لحظة.' }); return }
    if (!out) { CMDASK = null; cmdDone(raw, { say: 'مش فاهم الجملة دي — مفيش حاجة اتكتبت. قولها بصيغة تانية.' }); return }
    if (out.ask) { CMDASK = out.ask; cmdDone(raw, { say: out.ask }); return }
    if (!out.plan) { CMDASK = null; cmdDone(raw, { say: out.answer || 'مش فاهم الجملة دي — مفيش حاجة اتكتبت.' }); return }
    CMDASK = null;
    var p = out.plan;
    if (!cmdPlanOk(p, raw)) { cmdDone(raw, { say: 'مش فاهم الحاجة دي اسمها إيه بالظبط — مفيش حاجة اتكتبت. قولها كلمة أو اتنين.' }); return }
    /* «ألغيهم كلهم؟» = معاينة بزرارين، والخطة بتتسلّح هنا */
    if (p.intent === 'ask' && p.kind === 'delall' && p.partial) {
      CMDPEND = { kind: 'delall', partial: p.partial, q: p.q };
      cmdDone(raw, { say: p.q }); return;
    }
    if (p.intent === 'brief') { cmdDone(raw, cmdDo(p)); return; }
    if (cmdStraight(p)) {
      var r1;
      try { r1 = cmdDo(p) } catch (e) { r1 = { say: 'مقدرتش أنفذ: ' + ((e && e.message) || e) } }
      if (out.answer) r1.say = String(r1.say || '') + '\n' + out.answer;
      cmdDone(raw, r1); return;
    }
    var prev = cmdPreview(p);
    if (!prev) {
      if (p.q) { CMDASK = p.q; cmdDone(raw, { say: p.q }); return }
      cmdDone(raw, { say: 'مش فاهم الجملة دي — مفيش حاجة اتكتبت.' }); return
    }
    CMDPEND = { kind: 'batch', partial: prev.partial, q: prev.q };
    var res = { say: prev.q, head: prev.head, list: prev.lines };
    if (out.answer) res.say = String(res.say || '') + '\n' + out.answer;
    cmdDone(raw, res);
  });
}
