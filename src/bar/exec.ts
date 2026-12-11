/* The execution path: what the bar does once it knows what he asked for.
   Every branch writes into the day, says one sentence back, and hands over an undo.
   Moved here from the page with its dependencies passed in, so it can be checked
   without a browser; the golden capture in scripts/golden-bar.py is the gate. */
import type { Plan, PlanResult } from './types';

export interface ExecDeps {
  editDay(k: string): any;
  commit(k: string): void;
  uid(): string;
  render(): void;
  evSave(k: string, rec: any): void;
  evDrop(k: string, id: string): void;
  getDay(k: string): any;
  todayKey(): string;
  cmdDayPhrase(k: string): string;
  num(x: any): string;
  r2(x: number): number;
  cmdDigits(x: any): string;
  cmdClockWords(t: any): string;
  cmdTimeFromMs(ms: number): any;
  cmdTimeFromR(r: string): any;
  cmdWhenTxt(p: any): string;
  cmdOpen(): void;
  cmdDrawLearn(): void;
  cmdDays(): string[];
  cmdDoneWords(p: any): string;
  cmdSharedDay(plans: any[]): string;
  cmdItemWords(kind: string, it: any, k: string): string;
  cmdDo(plans: any[]): PlanResult;
  p2(n: number): string;
  CMD_SECNAME: Record<string, string>;
  CMDNAV: Record<string, () => void>;
  /** state the page owns: the last thing he did, a batch waiting to be undone, the gear panel */
  last: any;
  batch: any;
  gear: any;
  pend: any;
}

export function runPlan(p: Plan, D: ExecDeps): PlanResult {
  if (p.intent === 'ask') {
    if (p.kind === 'delall' && p.partial) D.pend = { kind: 'delall', partial: p.partial, q: p.q };
    if (p.kind === 'batch' && p.partial) D.pend = { kind: 'batch', partial: p.partial, q: p.q };
    return { say: p.q };
  }
  if (p.intent === 'batch') {
    var bplans = (p.plans || []).slice(), bres = D.cmdDo({ intent: 'multi', plans: bplans } as any);
    var outl = [], bi, bw;
    for (bi = 0; bi < bplans.length; bi++) {
      bw = D.cmdDoneWords(bplans[bi]);
      if (bw) outl.push(D.cmdDigits(outl.length + 1) + ') ' + bw);
    }
    var bhead = 'نفذت ' + D.cmdDigits(outl.length) + ' حاجة' + D.cmdSharedDay(bplans) + ':';
    return {
      say: bhead + '\n' + outl.join('\n'),
      head: bhead, list: outl,
      undo: bres.undo
    };
  }
  if (p.intent === 'open') {
    var go = D.CMDNAV[p.sec];
    if (!go) return { say: 'القسم ده مش موجود.' };
    go();
    return { say: 'فتحت ' + (D.CMD_SECNAME[p.sec] || 'القسم'), close: true };
  }
  if (p.intent === 'task') {
    var d = D.editDay(p.k), rec = { id: D.uid(), t: p.title, k: 'other', d: false, c: Date.now(), r: p.time ? D.p2(p.time.h) + ':' + D.p2(p.time.mi) : null };
    d.tasks.push(rec); D.commit(p.k);
    D.last = { op: 'add', kind: 'task', k: p.k, id: rec.id, name: rec.t, time: p.time || null };
    var whenT = D.cmdWhenTxt(p);
    var un1:any = function () { var dd = D.editDay(p.k); dd.tasks = dd.tasks.filter(function (x) { return x.id !== rec.id }); D.commit(p.k); D.render() };
    un1.say = 'شلت مهمة «' + p.title + '» من ' + whenT + '.';
    return {
      say: 'ضفت مهمة «' + p.title + '» ' + whenT + (p.time ? '، وهنبهك في ميعادها.' : '.'),
      undo: un1
    };
  }
  if (p.intent === 'event') {
    var ms = new Date(p.k + 'T00:00:00').getTime() + (p.time.h * 60 + p.time.mi) * 60000;
    var id = D.uid();
    D.evSave(p.k, { id: id, t: p.title, s: ms, e: ms + 30 * 60000, cal: '', pid: '', loc: '', w: 'app' });
    D.last = { op: 'add', kind: 'event', k: p.k, id: id, name: p.title, time: p.time || null };
    var whenE = D.cmdWhenTxt(p);
    var un2: any = function () { D.evDrop(p.k, id); D.render() };
    un2.say = 'شلت موعد «' + p.title + '» من ' + whenE + '.';
    return {
      say: 'حجزتلك موعد «' + p.title + '» ' + whenE + '، وهينبهك في ميعاده.',
      undo: un2
    };
  }
  if (p.intent === 'brief') {
    var kb = p.k || D.todayKey(), rows2 = [], i5;
    var evsB = (D.getDay(kb).evs || []).filter(function (x) { return !x.del }).sort(function (a, b) { return (a.s || 0) - (b.s || 0) });
    var tksB = (D.getDay(kb).tasks || []).filter(function (x) { return !x.d });
    if (p.kind === 'expense') {
      var exB = D.getDay(kb).expenses || [], totalB = exB.reduce(function (sum, x) { return sum + (+x.a || 0) }, 0);
      return { say: exB.length ? 'مصاريفك ' + D.cmdDayPhrase(kb) + ': ' + D.num(D.r2(totalB)) + ' جنيه (' + D.cmdDigits(exB.length) + ').' : 'مفيش مصاريف ' + D.cmdDayPhrase(kb) + '.' };
    }
    if (p.kind === 'task') evsB = [];
    if (p.kind === 'event') tksB = [];
    for (i5 = 0; i5 < evsB.length; i5++) rows2.push('موعد ' + D.cmdClockWords(D.cmdTimeFromMs(evsB[i5].s)) + ' «' + (evsB[i5].t || '') + '»');
    for (i5 = 0; i5 < tksB.length; i5++) rows2.push('مهمة «' + (tksB[i5].t || '') + '»' + (tksB[i5].r ? ' الساعة ' + D.cmdClockWords(D.cmdTimeFromR(tksB[i5].r)) : ''));
    if (!rows2.length) return { say: 'مفيش حاجة ' + D.cmdDayPhrase(kb) + ' — يومك فاضي.' };
    return { say: D.cmdDayPhrase(kb) + ' عندك ' + D.cmdDigits(rows2.length) + ': ' + rows2.join(' · ') + '.' };
  }
  if (p.intent === 'gear') {
    D.gear = true;
    try { D.cmdOpen(); D.cmdDrawLearn() } catch (e) {}
    return { say: 'فتحتلك الترس — فيه الساعات المحفوظة والجمل اللي اتعلمتها.', close: false };
  }
  if (p.intent === 'spend') {
    var dd2 = D.editDay(p.k), n = new Date();
    if (!dd2.expenses) dd2.expenses = [];
    var er = { id: D.uid(), c: p.cat, a: D.r2(p.amount), n: p.cat === 'other' ? (p.note || '') : '', at: D.p2(n.getHours()) + ':' + D.p2(n.getMinutes()) };
    dd2.expenses.push(er); D.commit(p.k);
    D.last = { op: 'add', kind: 'expense', k: p.k, id: er.id, name: p.note || String(p.amount), time: null };
    return {
      say: 'سجلت ' + D.num(p.amount) + ' جنيه' + (p.note ? ' على «' + p.note + '»' : '') + ' ' + (p.dayLabel || 'النهارده') + '.',
      undo: function () { var d3 = D.editDay(p.k); d3.expenses = d3.expenses.filter(function (x) { return x.id !== er.id }); D.commit(p.k); D.render() }
    };
  }
  if (p.intent === 'del') {
    var kd = p.k, id2 = p.id, kindD = p.kind, nm = p.name, oldRec = null;
    if (kindD === 'task') {
      var dl = D.editDay(kd); oldRec = (dl.tasks || []).filter(function (x) { return x.id === id2 })[0];
      dl.tasks = (dl.tasks || []).filter(function (x) { return x.id !== id2 }); D.commit(kd);
    } else if (kindD === 'event') {
      oldRec = (D.getDay(kd).evs || []).filter(function (x) { return x.id === id2 })[0];
      D.evDrop(kd, id2);
    } else {
      var de = D.editDay(kd); oldRec = (de.expenses || []).filter(function (x) { return x.id === id2 })[0];
      de.expenses = (de.expenses || []).filter(function (x) { return x.id !== id2 }); D.commit(kd);
    }
    D.last = null;
    var what = kindD === 'task' ? 'مهمة' : kindD === 'event' ? 'موعد' : 'مصروف';
    var whenD = kindD === 'event' && oldRec && oldRec.s ? D.cmdWhenTxt({ k: kd, time: D.cmdTimeFromMs(oldRec.s) })
      : kindD === 'task' && oldRec && oldRec.r ? D.cmdWhenTxt({ k: kd, time: D.cmdTimeFromR(oldRec.r) })
      : D.cmdDayPhrase(kd);
    var un6: any = function () {
        if (!oldRec) return;
        if (kindD === 'task') { D.editDay(kd).tasks.push(oldRec); D.commit(kd) }
        else if (kindD === 'event') { D.evSave(kd, oldRec) }
        else { var dx = D.editDay(kd); if (!dx.expenses) dx.expenses = []; dx.expenses.push(oldRec); D.commit(kd) }
        D.render();
    };
    un6.say = 'رجعت ' + what + ' «' + nm + '» ' + whenD + '.';
    return {
      say: (kindD === 'event' ? 'لغيت موعد' : 'مسحت ' + what) + ' «' + nm + '» ' + whenD + (p.others ? ' (فيه ' + p.others + ' تانين بالاسم ده لسه موجودين)' : '') + '.',
      undo: un6
    };
  }
  if (p.intent === 'delall') {
    var ka = p.k, idsA = p.ids || [], kdA = p.kind || 'event', gone = [], namesA = [], i4;
    var arrA = kdA === 'event' ? (D.getDay(ka).evs || []).slice() : kdA === 'task' ? (D.getDay(ka).tasks || []).slice() : (D.getDay(ka).expenses || []).slice();
    for (i4 = 0; i4 < idsA.length; i4++) {
      var itA = arrA.filter(function (x) { return x.id === idsA[i4] })[0];
      if (!itA) continue;
      gone.push(itA);
      namesA.push(D.cmdItemWords(kdA, itA, ka));
      if (kdA === 'event') D.evDrop(ka, itA.id);
      else if (kdA === 'task') { var dA = D.editDay(ka); dA.tasks = (dA.tasks || []).filter(function (x) { return x.id !== itA.id }); D.commit(ka) }
      else { var dE = D.editDay(ka); dE.expenses = (dE.expenses || []).filter(function (x) { return x.id !== itA.id }); D.commit(ka) }
    }
    D.last = null;
    if (!gone.length) {
      if (D.batch && D.batch.k === ka && D.batch.undo) return { say: 'الحاجات دي كانت اتلغت خلاص — مفيش حاجة لسه موجودة. لو غلط، زرار التراجع اللي فوق بيرجّعهم.', undo: D.batch.undo };
      return { say: 'مفيش حاجة ألغيها — يمكن اتلغت خلاص.' };
    }
    var nounA = kdA === 'event' ? 'مواعيد' : kdA === 'task' ? 'مهام' : 'مصاريف';
    var unA: any = function () {
      for (var z = 0; z < gone.length; z++) {
        var g = gone[z];
        if (kdA === 'event') D.evSave(ka, g);
        else if (kdA === 'task') { var dz = D.editDay(ka); dz.tasks = dz.tasks || []; dz.tasks.push(g); D.commit(ka) }
        else { var de2 = D.editDay(ka); de2.expenses = de2.expenses || []; de2.expenses.push(g); D.commit(ka) }
      }
      D.render();
    };
    unA.say = 'رجعت ' + D.cmdDigits(gone.length) + ' ' + nounA + ' ' + D.cmdDayPhrase(ka) + '.';
    D.batch = { k: ka, undo: unA };
    return {
      say: 'لغيت ' + D.cmdDigits(gone.length) + ' ' + nounA + ' ' + D.cmdDayPhrase(ka) + ': ' + namesA.join(' · ') + '.',
      undo: unA
    };
  }
  if (p.intent === 'done') {
    var kk = p.k, idk = p.id, task = null;
    var dt = D.editDay(kk);
    (dt.tasks || []).forEach(function (x) { if (x.id === idk) { task = x; x.d = true } });
    D.commit(kk);
    if (!task) return { say: 'مش لاقي المهمة دي.' };
    var un7: any = function () { var dx2 = D.editDay(kk); (dx2.tasks || []).forEach(function (x) { if (x.id === idk) x.d = false }); D.commit(kk); D.render() };
    un7.say = 'رجعت «' + task.t + '» مش خلصانة.';
    return {
      say: 'علّمت «' + task.t + '» خلصت ✓' + (p.others ? ' (فيه ' + p.others + ' بنفس الاسم)' : ''),
      undo: un7
    };
  }
  if (p.intent === 'move') {
    var km = p.k, idm = p.id;
    if (D.last && D.last.id === idm) { D.last.op = 'edit'; D.last.k = km; D.last.time = p.time || D.last.time; }
    if (p.kindOf === 'task') {
      var found = null, srcK = null, k2;
      var ks = D.cmdDays();
      for (k2 = 0; k2 < ks.length && !found; k2++) {
        (D.getDay(ks[k2]).tasks || []).forEach(function (x) { if (x.id === idm) { found = x; srcK = ks[k2] } });
      }
      if (!found) return { say: 'مش لاقي المهمة دي.' };
      var oldK = srcK, oldR = found.r, oldT = found.t;
      var dsrc = D.editDay(oldK); dsrc.tasks = dsrc.tasks.filter(function (x) { return x.id !== idm }); D.commit(oldK);
      found.r = p.time ? D.p2(p.time.h) + ':' + D.p2(p.time.mi) : null;
      var ddst = D.editDay(km); ddst.tasks.push(found); D.commit(km);
      var un3: any = function () { var a = D.editDay(km); a.tasks = a.tasks.filter(function (x) { return x.id !== idm }); D.commit(km); found.r = oldR; D.editDay(oldK).tasks.push(found); D.commit(oldK); D.render() };
      un3.say = 'رجعت مهمة «' + oldT + '» لـ' + D.cmdWhenTxt({ k: oldK, time: D.cmdTimeFromR(oldR) }) + '.';
      return {
        say: 'غيّرت مهمة «' + oldT + '» لـ' + D.cmdWhenTxt(p) + '.',
        undo: un3
      };
    }
    var targetK = km, srcK2 = km;
    var ev = (D.getDay(targetK).evs || []).filter(function (x) { return x.id === idm })[0];
    if (!ev) {
      var ks2 = D.cmdDays(), hitK = null;
      for (k2 = 0; k2 < ks2.length && !hitK; k2++) {
        (D.getDay(ks2[k2]).evs || []).forEach(function (x) { if (x.id === idm) hitK = ks2[k2] });
      }
      if (!hitK) return { say: 'مش لاقي الموعد ده.' };
      srcK2 = hitK; ev = (D.getDay(srcK2).evs || []).filter(function (x) { return x.id === idm })[0];
    }
    if (!ev) return { say: 'مش لاقي الموعد ده.' };
    var oldS = ev.s, oldE = ev.e, dur2 = Math.max(600000, (ev.e || 0) - (ev.s || 0));
    var ns = new Date(targetK + 'T00:00:00').getTime() + (p.time.h * 60 + p.time.mi) * 60000;
    if (srcK2 !== targetK) D.evDrop(srcK2, idm);
    ev.s = ns; ev.e = ns + dur2; D.evSave(targetK, ev);
    var un4: any = function () {
      var cur = (D.getDay(targetK).evs || []).filter(function (x) { return x.id === idm })[0];
      if (!cur) return;
      if (srcK2 !== targetK) D.evDrop(targetK, idm);
      cur.s = oldS; cur.e = oldE; D.evSave(srcK2, cur); D.render();
    };
    un4.say = 'رجعت ميعاد «' + ev.t + '» لـ' + D.cmdWhenTxt({ k: srcK2, time: D.cmdTimeFromMs(oldS) }) + '.';
    return {
      say: 'غيّرت ميعاد «' + ev.t + '» لـ' + D.cmdWhenTxt(p) + '.',
      undo: un4
    };
  }
  if (p.intent === 'extend' || p.intent === 'shift') {
    var ke = p.k, ide = p.id, ev3 = (D.getDay(ke).evs || []).filter(function (x) { return x.id === ide })[0];
    if (!ev3) {
      var ks3 = D.cmdDays(), hk = null, k3;
      for (k3 = 0; k3 < ks3.length && !hk; k3++) (D.getDay(ks3[k3]).evs || []).forEach(function (x) { if (x.id === ide) hk = ks3[k3] });
      if (!hk) return { say: 'مش لاقي الموعد ده.' };
      ke = hk; ev3 = (D.getDay(ke).evs || []).filter(function (x) { return x.id === ide })[0];
    }
    if (!ev3) return { say: 'مش لاقي الموعد ده.' };
    var os = ev3.s, oe = ev3.e, nm2 = ev3.t;
    if (p.intent === 'extend') ev3.e = (ev3.e || ev3.s) + p.ms;
    else { ev3.s = (ev3.s || 0) + p.ms; ev3.e = (ev3.e || 0) + p.ms }
    D.evSave(ke, ev3);
    var un5: any = function () { var e3 = (D.getDay(ke).evs || []).filter(function (x) { return x.id === ide })[0]; if (e3) { e3.s = os; e3.e = oe; D.evSave(ke, e3) } D.render() };
    un5.say = 'رجعت «' + nm2 + '» لميعاده: ' + D.cmdWhenTxt({ k: ke, time: D.cmdTimeFromMs(os) }) + '.';
    return {
      say: (p.intent === 'extend' ? 'مدّيت «' + nm2 + '» ' + p.txt + '.' : (p.sign < 0 ? 'قدّمت «' : 'أجّلت «') + nm2 + '» ' + p.txt + '.') + ' بقى ' + D.cmdClockWords(D.cmdTimeFromMs(ev3.s)) + '.',
      undo: un5
    };
  }
  return { say: 'مش عارف أنفذ الأمر ده.' };
}
