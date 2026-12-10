/* ---------- التنفيذ ---------- */
function cmdClockTxt(t){ return t ? ((t.h % 12 || 12) + ':' + p2(t.mi) + ' ' + (t.h >= 12 ? 'م' : 'ص')) : '' }
var CMD_MONTH = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function cmdDigits(x){ return String(x).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d) }) }
function cmdDateTxt(k){
  var d = new Date(k + 'T00:00:00');
  return cmdDigits(d.getDate()) + ' ' + CMD_MONTH[d.getMonth()];
}
function cmdDayWord(k){
  var t = todayKey();
  if (k === t) return 'النهارده';
  if (k === addDays(t, 1)) return 'بكره';
  if (k === addDays(t, 2)) return 'بعد بكره';
  var d = new Date(k + 'T00:00:00');
  var diff = Math.round((d.getTime() - new Date(t + 'T00:00:00').getTime()) / 86400000);
  if (diff > 2 && diff < 7) return 'يوم ' + ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'][d.getDay()];
  return '';
}
/* الساعة بالكلام: ٨ بالليل / ٥ الصبح / ١٢ الضهر / نص الليل */
function cmdClockWords(t){
  if (!t) return '';
  var h = +t.h, mi = +t.mi || 0;
  if (h === 0) return 'الساعة نص الليل';
  if (h === 12) return 'الساعة ١٢ الضهر';
  var per = h >= 12 ? 'بالليل' : 'الصبح', hh = h % 12;
  return 'الساعة ' + cmdDigits(hh) + (mi ? ':' + cmdDigits(mi < 10 ? '0' + mi : mi) : '') + ' ' + per;
}
function cmdTimeFromR(r){ if (!r) return null; var q = String(r).split(':'); return { h: +q[0], mi: +q[1] } }
function cmdTimeFromMs(ms){ var d = new Date(ms); return { h: d.getHours(), mi: d.getMinutes() } }
function cmdWhenTxt(p){
  var dw = cmdDayWord(p.k);
  var out = (dw ? dw + ' ' : '') + cmdDateTxt(p.k);
  if (p.time) out += ' ' + cmdClockWords(p.time);
  return out;
}
var CMDNAV = {
  tasks: function () { ui.dayKey = todayKey(); setTab('day'); A_.openpage('tasks') },
  notes: function () { ui.dayKey = todayKey(); setTab('day'); A_.openpage('notes') },
  spend: function () { A_.gospend() },
  fun: function () { A_.gofun() },
  cal: function () { setTab('cal') },
  study: function () { setTab('study') },
  habits: function () { ui.dayKey = todayKey(); setTab('day'); A_.dsub('habits') },
  pray: function () { ui.dayKey = todayKey(); setTab('day'); A_.dsub('pray') },
  week: function () { A_.wgo('week') },
  moments: function () { ui.dayKey = todayKey(); setTab('moments') },
  goals: function () { setTab('goals') }
};
function cmdDoOne(p){
  if (p.intent === 'ask') {
    if (p.kind === 'delall' && p.partial) CMDPEND = { kind: 'delall', partial: p.partial, q: p.q };
    if (p.kind === 'batch' && p.partial) CMDPEND = { kind: 'batch', partial: p.partial, q: p.q };
    return { say: p.q };
  }
  if (p.intent === 'batch') {
    var bplans = (p.plans || []).slice(), bres = cmdDo({ intent: 'multi', plans: bplans });
    var outl = [], bi, bw;
    for (bi = 0; bi < bplans.length; bi++) {
      bw = cmdDoneWords(bplans[bi]);
      if (bw) outl.push(cmdDigits(outl.length + 1) + ') ' + bw);
    }
    var bhead = 'نفذت ' + cmdDigits(outl.length) + ' حاجة' + cmdSharedDay(bplans) + ':';
    return {
      say: bhead + '\n' + outl.join('\n'),
      head: bhead, list: outl,
      undo: bres.undo
    };
  }
  if (p.intent === 'open') {
    var go = CMDNAV[p.sec];
    if (!go) return { say: 'القسم ده مش موجود.' };
    go();
    return { say: 'فتحت ' + (CMD_SECNAME[p.sec] || 'القسم'), close: true };
  }
  if (p.intent === 'task') {
    var d = editDay(p.k), rec = { id: uid(), t: p.title, k: 'other', d: false, c: Date.now(), r: p.time ? p2(p.time.h) + ':' + p2(p.time.mi) : null };
    d.tasks.push(rec); commit(p.k);
    CMDLAST = { op: 'add', kind: 'task', k: p.k, id: rec.id, name: rec.t, time: p.time || null };
    var whenT = cmdWhenTxt(p);
    var un1:any = function () { var dd = editDay(p.k); dd.tasks = dd.tasks.filter(function (x) { return x.id !== rec.id }); commit(p.k); render() };
    un1.say = 'شلت مهمة «' + p.title + '» من ' + whenT + '.';
    return {
      say: 'ضفت مهمة «' + p.title + '» ' + whenT + (p.time ? '، وهنبهك في ميعادها.' : '.'),
      undo: un1
    };
  }
  if (p.intent === 'event') {
    var ms = new Date(p.k + 'T00:00:00').getTime() + (p.time.h * 60 + p.time.mi) * 60000;
    var id = uid();
    evSave(p.k, { id: id, t: p.title, s: ms, e: ms + 30 * 60000, cal: '', pid: '', loc: '', w: 'app' });
    CMDLAST = { op: 'add', kind: 'event', k: p.k, id: id, name: p.title, time: p.time || null };
    var whenE = cmdWhenTxt(p);
    var un2 = function () { evDrop(p.k, id); render() };
    un2.say = 'شلت موعد «' + p.title + '» من ' + whenE + '.';
    return {
      say: 'حجزتلك موعد «' + p.title + '» ' + whenE + '، وهينبهك في ميعاده.',
      undo: un2
    };
  }
  if (p.intent === 'brief') {
    var kb = p.k || todayKey(), rows2 = [], i5;
    var evsB = (getDay(kb).evs || []).filter(function (x) { return !x.del }).sort(function (a, b) { return (a.s || 0) - (b.s || 0) });
    var tksB = (getDay(kb).tasks || []).filter(function (x) { return !x.d });
    if (p.kind === 'expense') {
      var exB = getDay(kb).expenses || [], totalB = exB.reduce(function (sum, x) { return sum + (+x.a || 0) }, 0);
      return { say: exB.length ? 'مصاريفك ' + cmdDayPhrase(kb) + ': ' + num(r2(totalB)) + ' جنيه (' + cmdDigits(exB.length) + ').' : 'مفيش مصاريف ' + cmdDayPhrase(kb) + '.' };
    }
    if (p.kind === 'task') evsB = [];
    if (p.kind === 'event') tksB = [];
    for (i5 = 0; i5 < evsB.length; i5++) rows2.push('موعد ' + cmdClockWords(cmdTimeFromMs(evsB[i5].s)) + ' «' + (evsB[i5].t || '') + '»');
    for (i5 = 0; i5 < tksB.length; i5++) rows2.push('مهمة «' + (tksB[i5].t || '') + '»' + (tksB[i5].r ? ' الساعة ' + cmdClockWords(cmdTimeFromR(tksB[i5].r)) : ''));
    if (!rows2.length) return { say: 'مفيش حاجة ' + cmdDayPhrase(kb) + ' — يومك فاضي.' };
    return { say: cmdDayPhrase(kb) + ' عندك ' + cmdDigits(rows2.length) + ': ' + rows2.join(' · ') + '.' };
  }
  if (p.intent === 'gear') {
    CMDGEAR = true;
    try { cmdOpen(); cmdDrawLearn() } catch (e) {}
    return { say: 'فتحتلك الترس — فيه الساعات المحفوظة والجمل اللي اتعلمتها.', close: false };
  }
  if (p.intent === 'spend') {
    var dd2 = editDay(p.k), n = new Date();
    if (!dd2.expenses) dd2.expenses = [];
    var er = { id: uid(), c: p.cat, a: r2(p.amount), n: p.cat === 'other' ? (p.note || '') : '', at: p2(n.getHours()) + ':' + p2(n.getMinutes()) };
    dd2.expenses.push(er); commit(p.k);
    CMDLAST = { op: 'add', kind: 'expense', k: p.k, id: er.id, name: p.note || String(p.amount), time: null };
    return {
      say: 'سجلت ' + num(p.amount) + ' جنيه' + (p.note ? ' على «' + p.note + '»' : '') + ' ' + (p.dayLabel || 'النهارده') + '.',
      undo: function () { var d3 = editDay(p.k); d3.expenses = d3.expenses.filter(function (x) { return x.id !== er.id }); commit(p.k); render() }
    };
  }
  if (p.intent === 'del') {
    var kd = p.k, id2 = p.id, kindD = p.kind, nm = p.name, oldRec = null;
    if (kindD === 'task') {
      var dl = editDay(kd); oldRec = (dl.tasks || []).filter(function (x) { return x.id === id2 })[0];
      dl.tasks = (dl.tasks || []).filter(function (x) { return x.id !== id2 }); commit(kd);
    } else if (kindD === 'event') {
      oldRec = (getDay(kd).evs || []).filter(function (x) { return x.id === id2 })[0];
      evDrop(kd, id2);
    } else {
      var de = editDay(kd); oldRec = (de.expenses || []).filter(function (x) { return x.id === id2 })[0];
      de.expenses = (de.expenses || []).filter(function (x) { return x.id !== id2 }); commit(kd);
    }
    CMDLAST = null;
    var what = kindD === 'task' ? 'مهمة' : kindD === 'event' ? 'موعد' : 'مصروف';
    var whenD = kindD === 'event' && oldRec && oldRec.s ? cmdWhenTxt({ k: kd, time: cmdTimeFromMs(oldRec.s) })
      : kindD === 'task' && oldRec && oldRec.r ? cmdWhenTxt({ k: kd, time: cmdTimeFromR(oldRec.r) })
      : cmdDayPhrase(kd);
    var un6 = function () {
        if (!oldRec) return;
        if (kindD === 'task') { editDay(kd).tasks.push(oldRec); commit(kd) }
        else if (kindD === 'event') { evSave(kd, oldRec) }
        else { var dx = editDay(kd); if (!dx.expenses) dx.expenses = []; dx.expenses.push(oldRec); commit(kd) }
        render();
    };
    un6.say = 'رجعت ' + what + ' «' + nm + '» ' + whenD + '.';
    return {
      say: (kindD === 'event' ? 'لغيت موعد' : 'مسحت ' + what) + ' «' + nm + '» ' + whenD + (p.others ? ' (فيه ' + p.others + ' تانين بالاسم ده لسه موجودين)' : '') + '.',
      undo: un6
    };
  }
  if (p.intent === 'delall') {
    var ka = p.k, idsA = p.ids || [], kdA = p.kind || 'event', gone = [], namesA = [], i4;
    var arrA = kdA === 'event' ? (getDay(ka).evs || []).slice() : kdA === 'task' ? (getDay(ka).tasks || []).slice() : (getDay(ka).expenses || []).slice();
    for (i4 = 0; i4 < idsA.length; i4++) {
      var itA = arrA.filter(function (x) { return x.id === idsA[i4] })[0];
      if (!itA) continue;
      gone.push(itA);
      namesA.push(cmdItemWords(kdA, itA, ka));
      if (kdA === 'event') evDrop(ka, itA.id);
      else if (kdA === 'task') { var dA = editDay(ka); dA.tasks = (dA.tasks || []).filter(function (x) { return x.id !== itA.id }); commit(ka) }
      else { var dE = editDay(ka); dE.expenses = (dE.expenses || []).filter(function (x) { return x.id !== itA.id }); commit(ka) }
    }
    CMDLAST = null;
    if (!gone.length) {
      if (CMDBATCH && CMDBATCH.k === ka && CMDBATCH.undo) return { say: 'الحاجات دي كانت اتلغت خلاص — مفيش حاجة لسه موجودة. لو غلط، زرار التراجع اللي فوق بيرجّعهم.', undo: CMDBATCH.undo };
      return { say: 'مفيش حاجة ألغيها — يمكن اتلغت خلاص.' };
    }
    var nounA = kdA === 'event' ? 'مواعيد' : kdA === 'task' ? 'مهام' : 'مصاريف';
    var unA = function () {
      for (var z = 0; z < gone.length; z++) {
        var g = gone[z];
        if (kdA === 'event') evSave(ka, g);
        else if (kdA === 'task') { var dz = editDay(ka); dz.tasks = dz.tasks || []; dz.tasks.push(g); commit(ka) }
        else { var de2 = editDay(ka); de2.expenses = de2.expenses || []; de2.expenses.push(g); commit(ka) }
      }
      render();
    };
    unA.say = 'رجعت ' + cmdDigits(gone.length) + ' ' + nounA + ' ' + cmdDayPhrase(ka) + '.';
    CMDBATCH = { k: ka, undo: unA };
    return {
      say: 'لغيت ' + cmdDigits(gone.length) + ' ' + nounA + ' ' + cmdDayPhrase(ka) + ': ' + namesA.join(' · ') + '.',
      undo: unA
    };
  }
  if (p.intent === 'done') {
    var kk = p.k, idk = p.id, task = null;
    var dt = editDay(kk);
    (dt.tasks || []).forEach(function (x) { if (x.id === idk) { task = x; x.d = true } });
    commit(kk);
    if (!task) return { say: 'مش لاقي المهمة دي.' };
    var un7 = function () { var dx2 = editDay(kk); (dx2.tasks || []).forEach(function (x) { if (x.id === idk) x.d = false }); commit(kk); render() };
    un7.say = 'رجعت «' + task.t + '» مش خلصانة.';
    return {
      say: 'علّمت «' + task.t + '» خلصت ✓' + (p.others ? ' (فيه ' + p.others + ' بنفس الاسم)' : ''),
      undo: un7
    };
  }
  if (p.intent === 'move') {
    var km = p.k, idm = p.id;
    if (CMDLAST && CMDLAST.id === idm) { CMDLAST.op = 'edit'; CMDLAST.k = km; CMDLAST.time = p.time || CMDLAST.time; }
    if (p.kindOf === 'task') {
      var found = null, srcK = null, k2;
      var ks = cmdDays();
      for (k2 = 0; k2 < ks.length && !found; k2++) {
        (getDay(ks[k2]).tasks || []).forEach(function (x) { if (x.id === idm) { found = x; srcK = ks[k2] } });
      }
      if (!found) return { say: 'مش لاقي المهمة دي.' };
      var oldK = srcK, oldR = found.r, oldT = found.t;
      var dsrc = editDay(oldK); dsrc.tasks = dsrc.tasks.filter(function (x) { return x.id !== idm }); commit(oldK);
      found.r = p.time ? p2(p.time.h) + ':' + p2(p.time.mi) : null;
      var ddst = editDay(km); ddst.tasks.push(found); commit(km);
      var un3 = function () { var a = editDay(km); a.tasks = a.tasks.filter(function (x) { return x.id !== idm }); commit(km); found.r = oldR; editDay(oldK).tasks.push(found); commit(oldK); render() };
      un3.say = 'رجعت مهمة «' + oldT + '» لـ' + cmdWhenTxt({ k: oldK, time: cmdTimeFromR(oldR) }) + '.';
      return {
        say: 'غيّرت مهمة «' + oldT + '» لـ' + cmdWhenTxt(p) + '.',
        undo: un3
      };
    }
    var targetK = km, srcK2 = km;
    var ev = (getDay(targetK).evs || []).filter(function (x) { return x.id === idm })[0];
    if (!ev) {
      var ks2 = cmdDays(), hitK = null;
      for (k2 = 0; k2 < ks2.length && !hitK; k2++) {
        (getDay(ks2[k2]).evs || []).forEach(function (x) { if (x.id === idm) hitK = ks2[k2] });
      }
      if (!hitK) return { say: 'مش لاقي الموعد ده.' };
      srcK2 = hitK; ev = (getDay(srcK2).evs || []).filter(function (x) { return x.id === idm })[0];
    }
    if (!ev) return { say: 'مش لاقي الموعد ده.' };
    var oldS = ev.s, oldE = ev.e, dur2 = Math.max(600000, (ev.e || 0) - (ev.s || 0));
    var ns = new Date(targetK + 'T00:00:00').getTime() + (p.time.h * 60 + p.time.mi) * 60000;
    if (srcK2 !== targetK) evDrop(srcK2, idm);
    ev.s = ns; ev.e = ns + dur2; evSave(targetK, ev);
    var un4 = function () {
      var cur = (getDay(targetK).evs || []).filter(function (x) { return x.id === idm })[0];
      if (!cur) return;
      if (srcK2 !== targetK) evDrop(targetK, idm);
      cur.s = oldS; cur.e = oldE; evSave(srcK2, cur); render();
    };
    un4.say = 'رجعت ميعاد «' + ev.t + '» لـ' + cmdWhenTxt({ k: srcK2, time: cmdTimeFromMs(oldS) }) + '.';
    return {
      say: 'غيّرت ميعاد «' + ev.t + '» لـ' + cmdWhenTxt(p) + '.',
      undo: un4
    };
  }
  if (p.intent === 'extend' || p.intent === 'shift') {
    var ke = p.k, ide = p.id, ev3 = (getDay(ke).evs || []).filter(function (x) { return x.id === ide })[0];
    if (!ev3) {
      var ks3 = cmdDays(), hk = null, k3;
      for (k3 = 0; k3 < ks3.length && !hk; k3++) (getDay(ks3[k3]).evs || []).forEach(function (x) { if (x.id === ide) hk = ks3[k3] });
      if (!hk) return { say: 'مش لاقي الموعد ده.' };
      ke = hk; ev3 = (getDay(ke).evs || []).filter(function (x) { return x.id === ide })[0];
    }
    if (!ev3) return { say: 'مش لاقي الموعد ده.' };
    var os = ev3.s, oe = ev3.e, nm2 = ev3.t;
    if (p.intent === 'extend') ev3.e = (ev3.e || ev3.s) + p.ms;
    else { ev3.s = (ev3.s || 0) + p.ms; ev3.e = (ev3.e || 0) + p.ms }
    evSave(ke, ev3);
    var un5 = function () { var e3 = (getDay(ke).evs || []).filter(function (x) { return x.id === ide })[0]; if (e3) { e3.s = os; e3.e = oe; evSave(ke, e3) } render() };
    un5.say = 'رجعت «' + nm2 + '» لميعاده: ' + cmdWhenTxt({ k: ke, time: cmdTimeFromMs(os) }) + '.';
    return {
      say: (p.intent === 'extend' ? 'مدّيت «' + nm2 + '» ' + p.txt + '.' : (p.sign < 0 ? 'قدّمت «' : 'أجّلت «') + nm2 + '» ' + p.txt + '.') + ' بقى ' + cmdClockWords(cmdTimeFromMs(ev3.s)) + '.',
      undo: un5
    };
  }
  return { say: 'مش عارف أنفذ الأمر ده.' };
}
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
