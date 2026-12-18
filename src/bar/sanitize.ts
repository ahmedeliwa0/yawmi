/* The gate a model answer has to pass before it touches his data.
   Anything the bar does not recognise, or that is out of bounds (a day a year away, an
   amount of zero, an appointment with no time), is dropped here rather than written. */
import type { Plan } from './types';

export interface SanDeps {
  CMD_SECNAME: Record<string, string>;
  cmdCat(n: any): string;
  cmdDayPhrase(k: string): string;
  cmdDigits(x: any): string;
  cmdFind(kind: string, q: string, k: string): any[];
  cmdHourHit(kind: string, tm: any, k: string): any[];
  cmdItemWords(kind: string, it: any, k: string): string;
  cmdPick(list: any[]): any;
  getDay(k: string): any;
  todayKey(): string;
}

export function cmdSanDay(d: any, today: string): string {
  const t = today;
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
    var diff = (new Date(d + 'T00:00:00').getTime() - new Date(t + 'T00:00:00').getTime()) / 86400000;
    if (diff >= -1 && diff <= 120) return d;
  }
  return t;
}
export function cmdSanTime(x: any): { h: number; mi: number } | null {
  if (typeof x !== 'string' || !/^\d{1,2}:\d{2}$/.test(x)) return null;
  var p = x.split(':'), h = +p[0], mi = +p[1];
  if (h > 23 || mi > 59) return null;
  return { h: h, mi: mi };
}
/* أي أمر راجع من برّه بيتفلتر هنا قبل ما يلمس بيانات الإدارة */
export function cmdSanOld(j: any, D: SanDeps): any {
  if (!j || typeof j !== 'object') return null;
  var it = String(j.intent || '');
  if (it === 'open' || it === 'spend' || it === 'gear') return null;
  if (it === 'open') { var sec = String(j.sec || ''); return D.CMD_SECNAME[sec] ? { intent: 'open', sec: sec } : null }
  if (it === 'spend') {
    var a = +j.amount;
    if (!(a > 0 && a < 1000000)) return null;
    var note = String(j.note || '').slice(0, 80);
    return { intent: 'spend', k: cmdSanDay(j.day, D.todayKey()), dayLabel: null, amount: a, note: note, cat: D.cmdCat(note) };
  }
  if (it === 'task' || it === 'event') {
    var t = String(j.title || '').trim().slice(0, 80);
    if (!t) return null;
    var k = cmdSanDay(j.day, D.todayKey()), tm = cmdSanTime(j.time);
    if (it === 'event') { if (!tm) return null; return { intent: 'event', k: k, dayLabel: null, title: t, time: tm } }
    return { intent: 'task', k: k, dayLabel: null, title: t, time: tm, remind: !!tm };
  }
  /* الإلغاء راجع من المخ: بنحلّه بنفس محرّك القواعد عشان التأكيد والتراجع يبقوا زي بعض */
  if (it === 'cancel' || it === 'del') {
    var ckind = /^(event|task|expense)$/.test(String(j.kind || '')) ? String(j.kind) : 'event';
    var ck = cmdSanDay(j.day, D.todayKey()), ct = cmdSanTime(j.time), cti = String(j.title || '').trim().slice(0, 80);
    var ch = cti ? D.cmdFind(ckind, cti, ck) : [];
    if (!ch.length && ct) ch = D.cmdHourHit(ckind, ct, ck);
    if (!ch.length) {
      var dayArr = ckind === 'event' ? (D.getDay(ck).evs || []).filter(function (x) { return !x.del })
        : ckind === 'task' ? (D.getDay(ck).tasks || []).filter(function (x) { return !x.d })
        : (D.getDay(ck).expenses || []);
      var nounC = ckind === 'event' ? 'مواعيد' : ckind === 'task' ? 'مهام' : 'مصاريف';
      if (!dayArr.length) return { intent: 'ask', q: 'مفيش ' + nounC + ' ' + D.cmdDayPhrase(ck) + ' — مفيش حاجة ألغيها.' };
      if (dayArr.length === 1) return { intent: 'del', kind: ckind, k: ck, id: dayArr[0].id, name: dayArr[0].t || dayArr[0].n || '', others: 0 };
      return {
        intent: 'ask', kind: 'delall',
        partial: { intent: 'delall', kind: ckind, k: ck, ids: dayArr.map(function (x) { return x.id }) },
        q: 'عندك ' + D.cmdDigits(dayArr.length) + ' ' + nounC + ' ' + D.cmdDayPhrase(ck) + ': ' + dayArr.slice(0, 8).map(function (x) { return D.cmdItemWords(ckind, x, ck) }).join(' · ') + '. ألغيهم كلهم؟'
      };
    }
    var cp = D.cmdPick(ch);
    return { intent: 'del', kind: cp.kind, k: cp.k, id: cp.it.id, name: cp.it.t || cp.it.n || '', others: ch.length - 1 };
  }
  return null;
}
