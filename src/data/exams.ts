/* The exam schedule: what one exam record is, how a calendar link turns into a list of them,
   how a refresh merges the source with the ones he typed himself, and the store that keeps
   every exam also as an appointment on its own day. Pure helpers first, then the store. */
import { h32 } from './feeds';

export const EXAM_DUR = 7200000; /* ساعتين لما المصدر ميقولش المدة */

export interface Exam { id: string; n: string; c: string; s: number; e: number; loc: string; uid: string; url: string; at: number }

/* «امتحان الرياضيات (0) - MTH 100» is the source's title: the name is what he calls the
   subject, and the code rides along as a small tag instead of eating the row */
export function xSplit(sum: any): { n: string, c: string } {
  var t = String(sum == null ? '' : sum).replace(/\s+/g, ' ').trim();
  var n = t, c = '';
  var i = t.lastIndexOf(' - ');
  if (i > 0) { n = t.slice(0, i).trim(); c = t.slice(i + 3).trim() }
  n = n.replace(/^امتحان\s+/, '').trim();
  if (!n) n = t;
  return { n: n, c: c };
}

/* one id per exam: the source's own uid when there is one, else its name and start, so a
   refresh finds the same record again instead of adding a copy */
export function xId(uid: any, sum: any, s: any): string {
  var k = String(uid == null ? '' : uid).trim() || (String(sum == null ? '' : sum).trim() + '@' + s);
  return 'x' + h32(k);
}

export function xNorm(list: any): Exam[] {
  var out: Exam[] = [];
  (Array.isArray(list) ? list : []).forEach(function (x: any) {
    if (!x) return;
    var s = +x.s || 0;
    if (!s) return;
    var e = +x.e || 0;
    if (e <= s) e = s + EXAM_DUR;
    var n = String(x.n == null ? '' : x.n).replace(/\s+/g, ' ').trim();
    out.push({
      id: String(x.id || xId(x.uid, n, s)),
      n: n || 'امتحان',
      c: String(x.c == null ? '' : x.c).trim(),
      s: s,
      e: e,
      loc: String(x.loc == null ? '' : x.loc).trim(),
      uid: String(x.uid == null ? '' : x.uid),
      url: String(x.url == null ? '' : x.url),
      at: +x.at || 0,
    });
  });
  return out;
}

export function xSort(list: any): Exam[] {
  return xNorm(list).sort(function (a, b) { return (a.s - b.s) || a.n.localeCompare(b.n) });
}

/* every event of a calendar file becomes one exam; a repeat or a duplicate line collapses
   into the same record because the id is built from the source's uid */
export function xFromIcs(items: any, url: any): Exam[] {
  var out: Exam[] = [], seen: any = {};
  (Array.isArray(items) ? items : []).forEach(function (it: any) {
    if (!it || !it.s) return;
    var sp = xSplit(it.sum);
    var n = sp.n || 'امتحان';
    var id = xId(it.uid, String(it.sum == null ? '' : it.sum), it.s);
    if (seen[id]) return;
    seen[id] = 1;
    var s = +it.s, e = (+it.e > s) ? +it.e : s + EXAM_DUR;
    out.push({
      id: id, n: n, c: sp.c, s: s, e: e,
      loc: String(it.loc == null ? '' : it.loc).trim(),
      uid: String(it.uid == null ? '' : it.uid),
      url: String(url || ''),
      at: Date.now(),
    });
  });
  return out;
}

/* a refresh replaces only what came from the same link; what he typed stays, and anything
   he deleted from the link stays deleted */
export function xMerge(cur: any, fresh: any, url: string, gone: any): Exam[] {
  var g: any = {};
  (Array.isArray(gone) ? gone : []).forEach(function (id: any) { if (id) g[String(id)] = 1 });
  var keep = xNorm(cur).filter(function (x) { return !(url && x.url === url) });
  var add = xNorm(fresh).filter(function (x) { return !g[x.id] });
  return xSort(keep.concat(add));
}

/* the next exam that has not finished yet */
export function xNext(list: any, now: number): Exam | null {
  var up = xSort(list).filter(function (x) { return x.e > now });
  return up.length ? up[0] : null;
}

/* whole days between two day keys, so "بكرة" is a calendar day and not 24 hours */
export function xDays(from: string, to: string): number {
  var a = String(from || '').split('-'), b = String(to || '').split('-');
  if (a.length < 3 || b.length < 3) return 0;
  return Math.round((Date.UTC(+b[0], +b[1] - 1, +b[2]) - Date.UTC(+a[0], +a[1] - 1, +a[2])) / 86400000);
}

export interface ExamStoreDeps {
  days: any;
  goals: any;
  key: any;
  editDay: any;
  commit: any;
  render: any;
  toast: any;
  ui: any;
  icsParse: any;
  feedFetch: any;
  feedErr: any;
  feedHost: any;
  feedDrop: any;
  feeds: any;
}

export function examsStore(P: ExamStoreDeps) {
  function list(): Exam[] { if (!Array.isArray(P.goals.exams)) P.goals.exams = []; return P.goals.exams }
  function gone(): string[] { if (!Array.isArray(P.goals.examsGone)) P.goals.examsGone = []; return P.goals.examsGone }
  function link(): string { return String(P.goals.examsUrl || '') }
  function at(): number { return +P.goals.examsAt || 0 }
  function err(): string { return String(P.goals.examsErr || '') }

  /* كل امتحان بيبقى كمان موعد في يومه، فالتقويم وشاشة اليوم بيقروا من نفس المكان اللي بيقرا
     منه أي موعد تاني — ومن غير ما الامتحان يتكرر لما وقته يتغيّر */
  function sync(): number {
    var want: any = {}, touched: any = {};
    list().forEach(function (x) {
      var k = P.key(new Date(+x.s)), id = 'ex-' + x.id;
      want[k + '|' + id] = { k: k, rec: { id: id, t: x.n + (x.c ? ' · ' + x.c : ''), s: +x.s, e: +x.e, loc: x.loc || '', cal: '', w: 'exam', x: 1 } };
    });
    Object.keys(P.days || {}).forEach(function (k) {
      var evs = (P.days[k] && P.days[k].evs) || [], keep: any[] = [], cut = false;
      evs.forEach(function (y: any) { if (y && y.w === 'exam' && !want[k + '|' + y.id]) { cut = true; return } keep.push(y) });
      if (cut) { P.days[k].evs = keep; touched[k] = 1 }
    });
    Object.keys(want).forEach(function (sig) {
      var w = want[sig], d = P.editDay(w.k);
      d.evs = d.evs || [];
      var hit = false;
      d.evs.forEach(function (y: any, i: number) {
        if (!y || y.id !== w.rec.id) return;
        hit = true;
        if (y.t !== w.rec.t || +y.s !== w.rec.s || +y.e !== w.rec.e || (y.loc || '') !== w.rec.loc || y.w !== 'exam' || y.del) {
          d.evs[i] = w.rec;
          touched[w.k] = 1;
        }
      });
      if (!hit) { d.evs.push(w.rec); touched[w.k] = 1 }
    });
    var keys = Object.keys(touched);
    keys.forEach(function (k) { P.commit(k) });
    return keys.length;
  }

  function saveOne(rec: any): Exam | null {
    var r = xNorm([rec])[0];
    if (!r) return null;
    var arr = list().slice(), hit = false;
    arr.forEach(function (x: any, i: number) { if (x.id === r.id) { arr[i] = r; hit = true } });
    if (!hit) arr.push(r);
    P.goals.exams = xSort(arr);
    sync();
    P.commit('goals');
    return r;
  }

  /* deleting one he got from a link has to survive the next refresh, so the id is remembered */
  function del(id: any) {
    var sid = String(id || '');
    var was = list().filter(function (x: any) { return x.id === sid })[0];
    P.goals.exams = list().filter(function (x: any) { return x.id !== sid });
    if (was && was.url) {
      var g = gone();
      if (g.indexOf(sid) < 0) g.push(sid);
      P.goals.examsGone = g;
    }
    sync();
    P.commit('goals');
  }

  function applyText(txt: any, url: string): number {
    var fresh = xFromIcs(P.icsParse(txt), url);
    P.goals.examsAt = Date.now();
    if (!fresh.length) {
      P.goals.examsErr = 'الرابط رجع من غير ولا امتحان';
      P.commit('goals');
      return 0;
    }
    P.goals.exams = xMerge(list(), fresh, url, gone());
    P.goals.examsUrl = url;
    P.goals.examsName = P.feedHost(url);
    P.goals.examsErr = '';
    sync();
    P.commit('goals');
    return fresh.length;
  }

  function pull(url: string, manual: boolean): Promise<number> {
    return P.feedFetch(url).then(function (txt: any) {
      var n = applyText(txt, url);
      if (n) P.toast(n === 1 ? 'امتحان واحد اتستورد' : (n + ' امتحانات اتستوردوا'));
      if (manual || P.ui.tab === 'exams') P.render();
      return n;
    }).catch(function (e: any) {
      P.goals.examsErr = P.feedErr(e);
      P.goals.examsAt = Date.now();
      P.commit('goals');
      if (manual || P.ui.tab === 'exams') { P.render(); P.toast('مقدرتش أجيب الجدول: ' + P.goals.examsErr) }
      return 0;
    });
  }

  function importUrl(u: any): Promise<number> {
    var url = String(u == null ? '' : u).trim();
    if (!/^https?:\/\//i.test(url)) { P.toast('الصق رابط بيبدأ بـ http'); return Promise.resolve(0) }
    /* نفس الرابط ممكن يكون متستورد في التقويم كمان: بنشيل الاستيراد ده عشان المواعيد
       متبقاش مرتين في نفس اليوم */
    var dup = (P.feeds ? P.feeds() : []).filter(function (f: any) { return f && f.url === url })[0];
    if (dup) { P.feedDrop(dup.id); P.toast('شلت استيراد الرابط القديم من التقويم عشان ميبقاش مكرر') }
    return pull(url, true);
  }

  function refresh(manual: boolean): Promise<number> {
    var url = link();
    if (!url) { if (manual) P.toast('مفيش جدول مربوط برابط'); return Promise.resolve(0) }
    if (!manual && Date.now() - at() < 600000) return Promise.resolve(0);
    return pull(url, manual);
  }

  function auto(): void { if (link()) refresh(false) }

  function drop(): void {
    var url = link();
    P.goals.exams = list().filter(function (x: any) { return !(url && x.url === url) });
    P.goals.examsUrl = '';
    P.goals.examsAt = 0;
    P.goals.examsErr = '';
    P.goals.examsGone = [];
    sync();
    P.commit('goals');
  }

  return { list, gone, link, at, err, sync, saveOne, del, importUrl, refresh, auto, drop };
}
