/* The bar's text guards: Arabic digits to Latin, day words resolved against the real calendar,
   a period word that must not be overridden, and yes/no answers. No storage, no rendering. */

const CMDYES = /^(تمام|تم|ايوه|ايوا|ايوة|ماشي|يلا|نفذ|انفذ|اكد|اوك|موافق|الكل|كلهم|الغي الكل|الغيهم|امسحهم|شيلهم|امسح الكل|ok|yes)$/;
const CMDNO = /^(لا|لاء|سيب|سيبها|سيبهم|سيبيه|بلاش|مش|استني|استنى|كنسل|الغيه)$/;

export interface GuardDeps {
  p2: any;
  todayKey(): string;
  addDays(k: string, n: number): string;
  cmdNorm(s: string): string;
}

export function guards(P: GuardDeps) {
function cmdLatin(x){ return String(x || '').replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)) }) }
function cmdDayNorm(x){ return cmdLatin(x).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/(^|\s)لل/g, '$1ال').replace(/(^|\s)لبكر/g, '$1بكر').replace(/(^|\s)لبعد(\s)/g, '$1بعد$2') }
function cmdDayGuard(raw, j){
  if (!j || !(j.actions instanceof Array)) return j;
  var t = ' ' + cmdDayNorm(raw) + ' ', hits = [], today = P.todayKey(), dow = new Date().getDay(), m, i, a;
  if (/(^|\s)بعد\s*بكر[هة](\s|$)/.test(t)) hits.push(2);
  else if (/(^|\s)بكر[هة](\s|$)/.test(t)) hits.push(1);
  if (/(^|\s)(النهارد[هة]?|انهارد[هة]?|الليله)(\s|$)/.test(t)) hits.push(0);
  var names: any[] = [['الاحد', 0], ['الاتنين', 1], ['الاثنين', 1], ['التلات', 2], ['الثلاثاء', 2], ['الاربع', 3], ['الاربعاء', 3], ['الخميس', 4], ['الجمعه', 5], ['السبت', 6]];
  for (i = 0; i < names.length; i++) if (t.indexOf(' ' + names[i][0] + ' ') >= 0) hits.push(((names[i][1] - dow + 7) % 7) || 7);
  if (hits.length !== 1) return j;
  var tk = P.addDays(today, hits[0]);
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
      var dd = a[dk] || a.day || P.todayKey();
      if (dd !== P.todayKey()) continue;
      var mi2 = +mm[2], c1 = (hn % 12) * 60 + mi2, c2 = c1 + 720, pick = c1 > nowM ? c1 : c2 > nowM ? c2 : -1;
      if (pick < 0) { pick = c1; a[dk] = P.addDays(P.todayKey(), 1); if (a.newTime && !a.newDay) a.newDay = a[dk] }
      a[tk] = P.p2(Math.floor(pick / 60)) + ':' + P.p2(pick % 60);
    }
  }
  return j;
}
function cmdYesNo(raw) {
  var s = P.cmdNorm(String(raw || '').replace(/[.!،,؟?]+$/, '')).trim();
  if (!s || s.split(' ').length > 2) return '';
  if (CMDYES.test(s)) return 'yes';
  if (CMDNO.test(s)) return 'no';
  return '';
}
  return { cmdLatin, cmdDayNorm, cmdDayGuard, cmdPeriodGuard, cmdYesNo, CMDYES, CMDNO };
}
