/* Share: pick the sections, get a text file and a json file covering everything up to
   today, then hand them to the phone's share sheet. */
import type { Day } from '../data/types';

export interface ShareDeps {
  p2(n: number): string;
  todayKey(): string;
  cmdDigits(x: any): string;
  gid(id: string): any;
  toast(msg: string): void;
  MONTHS: string[];
  PR: string[][];
  WRD: string[][];
  get days(): Record<string, Day>;
  get goals(): any;
  get moms(): any;
  /** which sections he ticked; the page owns this */
  get on(): Record<string, boolean>;
  set on(v: Record<string, boolean>);
  doc(): Document;
  nav(): any;
}

export const SHARE_SEC: any[][] = [
  ['cal', 'التقويم والمهام', ['evs', 'tasks']],
  ['spend', 'المصاريف', ['expenses', 'cash']],
  ['trips', 'الرحلات', ['bike']],
  ['pray', 'الصلاة والأذكار', ['pray', 'wd']],
  ['habits', 'العادات والأهداف', ['hb', 'glow', 'cg']],
  ['study', 'الدراسة', ['study']],
  ['notes', 'الملاحظات واللحظات', ['notes']],
  ['perf', 'الأداء والمراجعة', ['rv']],
  ['events', 'الأحداث (نوم وأكل وغيره)', ['ev']]
];
export const SHARE_ON: any = {};
export function shareEmpty(v) { return v == null || v === '' || (v instanceof Array && !v.length) || (typeof v === 'object' && !(v instanceof Array) && !Object.keys(v).length) }
export function shareClock(D: ShareDeps, ms) { var d = new Date(ms); return D.p2(d.getHours()) + ':' + D.p2(d.getMinutes()) }
export function shareLine(D: ShareDeps, f, it) {
  if (f === 'evs') return it.del ? '' : 'موعد ' + shareClock(D, it.s) + ' ' + (it.t || '');
  if (f === 'tasks') return 'مهمة ' + (it.d ? '[تمت] ' : '') + (it.t || '') + (it.r ? ' ' + it.r : '');
  if (f === 'expenses') return 'مصروف ' + (it.a || 0) + ' جنيه ' + (it.n || it.c || '') + (it.at ? ' ' + it.at : '');
  if (f === 'bike') return 'رحلة ' + (it.km || 0) + ' كم في ' + (it.m || 0) + ' دقيقة' + (it.s ? ' من ' + it.s + ' لـ ' + (it.e || '') : '');
  if (f === 'notes') return 'ملاحظة ' + (it.at ? it.at + ' ' : '') + (it.t || '');
  if (f === 'study') return 'دراسة ' + Object.keys(it || {}).filter(function (x) { return x !== 'id' && it[x] !== '' && it[x] != null }).map(function (x) { return x + ': ' + it[x] }).join('، ');
  if (f === 'ev') return 'حدث ' + (it.k || '') + (it.at ? ' ' + shareClock(D, it.at) : '');
  return JSON.stringify(it);
}
export function shareBuild(D: ShareDeps) {
  var chosen = SHARE_SEC.filter(function (x) { return D.on[x[0]] }), tk = D.todayKey(), out: any = { app: 'يومي', exportedAt: new Date().toISOString(), upTo: tk, sections: chosen.map(function (x) { return x[0] }), days: {} };
  var fields = {}, lines = [], keys = Object.keys(D.days).filter(function (k) { return k <= tk }).sort(), i, j, c;
  chosen.forEach(function (x) { x[2].forEach(function (f) { fields[f] = x[0] }) });
  lines.push('بيانات يومي لحد ' + tk, 'اتصدّرت: ' + new Date().toLocaleString('ar-EG'), 'الأقسام: ' + chosen.map(function (x) { return x[1] }).join('، '), '');
  keys.forEach(function (k) {
    var d = D.days[k] || {}, rec = {}, ls = [];
    Object.keys(fields).forEach(function (f) {
      var v = d[f]; if (shareEmpty(v)) return;
      if (f === 'bike') v = v.map(function (b) { var o = {}; Object.keys(b).forEach(function (q) { if (q !== 'p') o[q] = b[q] }); return o });
      rec[f] = v;
      if (v instanceof Array) v.forEach(function (it) { var l = shareLine(D, f, it); if (l) ls.push(l) });
      else if (f === 'cash') ls.push('الكاش ' + v);
      else if (f === 'pray') ls.push('الصلاة: ' + D.PR.filter(function (x) { return v[x[0]] }).map(function (x) { return x[1] }).join('، '));
      else if (f === 'wd') ls.push('الأذكار والورد: ' + D.WRD.filter(function (x) { return v[x[0]] }).map(function (x) { return x[1] }).join('، '));
      else if (f === 'rv') ls.push('المراجعة: الطاقة ' + (v.e || '-') + '/5، المزاج ' + (v.m || '-') + '/5، التركيز ' + (v.f || '-') + '/5' + (v.l ? ' · ' + v.l : ''));
      else ls.push(f + ': ' + Object.keys(v).map(function (q) { return q + '=' + (typeof v[q] === 'object' ? JSON.stringify(v[q]) : v[q]) }).join('، '));
    });
    if (Object.keys(rec).length) { out.days[k] = rec; lines.push('== ' + k + ' ==', ls.join('\n'), '') }
  });
  if (D.on.habits) out.goals = D.goals;
  if (D.on.notes) { out.moments = Object.keys(D.moms).map(function (i2) { var m = D.moms[i2]; return { k: m.k, at: m.at, t: m.t } }).filter(function (m) { return m.k <= tk }); out.moments.forEach(function (m) { lines.push('لحظة ' + m.k + ' ' + (m.at || '') + ': ' + (m.t || '')) }) }
  var n = Object.keys(out.days).length;
  lines.splice(3, 0, 'عدد الأيام: ' + n);
  return { json: JSON.stringify(out, null, 1), text: lines.join('\n'), days: n };
}
export function shareClose(D: ShareDeps) { var e = D.gid('shareSheet'); if (e) e.remove() }
export function shareDraw(D: ShareDeps) {
  var e = D.gid('shareSheet'); if (!e) return;
  var all = SHARE_SEC.every(function (x) { return D.on[x[0]] });
  var h = '<div class="shp" role="dialog" aria-label="مشاركة البيانات"><div class="shh"><b>مشاركة البيانات</b><button type="button" data-act="shareclose" aria-label="إغلاق">✕</button></div>' +
    '<div class="shd">كل اللي اتسجل لحد النهارده ' + D.cmdDigits(new Date().getDate()) + ' ' + D.MONTHS[new Date().getMonth()] + '. بتختار تبعته فين بنفسك.</div>' +
    '<button type="button" class="shi" data-act="shareall" aria-pressed="' + all + '"><span class="shk">' + (all ? '✓' : '') + '</span>كل البيانات</button><div class="shs">';
  SHARE_SEC.forEach(function (x) { h += '<button type="button" class="shi" data-act="sharetog" data-arg="' + x[0] + '" aria-pressed="' + !!D.on[x[0]] + '"><span class="shk">' + (D.on[x[0]] ? '✓' : '') + '</span>' + x[1] + '</button>' });
  h += '</div><button type="button" class="shg" data-act="sharego"' + (SHARE_SEC.some(function (x) { return D.on[x[0]] }) ? '' : ' disabled') + '>مشاركة</button></div>';
  e.innerHTML = h;
}
export function shareOpen(D: ShareDeps) {
  shareClose(D); SHARE_SEC.forEach(function (x) { D.on[x[0]] = true });
  var e = document.createElement('div'); e.id = 'shareSheet'; document.body.appendChild(e); shareDraw(D);
}
export function shareGo(D: ShareDeps) {
  var b = shareBuild(D), tk = D.todayKey(), nm = 'yawmi-' + tk;
  var files = [new File([b.text], nm + '.txt', { type: 'text/plain' }), new File([b.json], nm + '.json', { type: 'application/json' })];
  var done = function () { D.toast('تمت المشاركة'); shareClose(D) };
  var dl = function () {
    files.forEach(function (f, i) { setTimeout(function () { var u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u) }, 4000) }, i * 400) });
    D.toast('نزّلت الملفين'); shareClose(D);
  };
  try {
    if (navigator.canShare && navigator.canShare({ files: files })) { navigator.share({ files: files, title: 'بيانات يومي لحد ' + tk }).then(done).catch(function (er) { if (er && er.name === 'AbortError') return; dl() }); return }
  } catch (er) {}
  dl();
}
