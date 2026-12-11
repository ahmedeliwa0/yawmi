/* The learned hour: which half of the day he means by a bare hour, remembered per hour, and
   the one-off correction for a single sentence. Kept on the device, not synced. */

var CMDHOUR: Record<string, string> = {};
try { CMDHOUR = JSON.parse(localStorage.getItem('yawmi.hours') || '{}') || {} } catch (e) { CMDHOUR = {} }

export interface HourDeps {
  CMDLOG: any[];
  cmdSaveLog(): void;
  addDays(k: string, n: number): string;
}

export function hours(P: HourDeps) {
function cmdHourSave(){ try { localStorage.setItem('yawmi.hours', JSON.stringify(CMDHOUR)) } catch (e) {} }
function cmdHourList(){
  var o = [], k;
  for (k in CMDHOUR) if (CMDHOUR[k] === 'am' || CMDHOUR[k] === 'pm') o.push({ h: +k, per: CMDHOUR[k] });
  o.sort(function (a, b) { return a.h - b.h });
  return o;
}
function cmdHourDel(h){ delete CMDHOUR[String(h)]; cmdHourSave() }
function cmdHourClear(){ CMDHOUR = {}; cmdHourSave() }
function cmdHourName(h){ var n = Math.abs(+h) % 12; if (n === 0) n = 12; return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d) }) }
function cmdPerWord(per){ return per === 'am' ? 'الصبح' : 'بالليل' }
function cmdHourLearn(h, per){
  if (per !== 'am' && per !== 'pm') return false;
  var hh = Math.abs(+h) % 12; if (hh === 0) hh = 12;
  if (hh === 12) return false;                     /* ١٢ الضهر/بالليل واضحة أصلًا */
  if (CMDHOUR[String(hh)] === per) return false;
  var first = CMDHOUR[String(hh)] === undefined;
  CMDHOUR[String(hh)] = per; cmdHourSave();
  return first ? 'new' : 'changed';
}
function cmdHourFix(tm, k, noRoll){
  if (!tm || !tm.amb) return { tm: tm, k: k };
  var now = Date.now(), hh = tm.h % 12, mi = tm.mi || 0;
  if (hh === 0) hh = 12;
  function at(h, key){ return new Date(key + 'T00:00:00').getTime() + (h * 60 + mi) * 60000 }
  var per = CMDHOUR[String(hh)];
  if (per === 'am' || per === 'pm') {
    var hp = per === 'am' ? (hh === 12 ? 0 : hh) : (hh === 12 ? 12 : hh + 12);
    if (at(hp, k) < now - 60000 && !noRoll) k = P.addDays(k, 1);
    return { tm: { h: hp, mi: mi }, k: k };
  }
  var a = hh === 12 ? 0 : hh, b = hh === 12 ? 12 : hh + 12;
  var keys = noRoll ? [k] : [k, P.addDays(k, 1)], best = null, i, j, hh2, t;
  for (i = 0; i < keys.length; i++) {
    for (j = 0; j < 2; j++) {
      hh2 = j ? b : a; t = at(hh2, keys[i]);
      if (t > now + 60000 && (best === null || t < best.t)) best = { t: t, h: hh2, k: keys[i] };
    }
  }
  if (!best) return { tm: { h: a, mi: mi }, k: k };
  return { tm: { h: best.h, mi: mi }, k: best.k };
}
function cmdNoteOnce(act){
  if (act && act.kind === 'once') {
    var h = String(act.h), i;
    if (act.prev === 'am' || act.prev === 'pm') CMDHOUR[h] = act.prev; else delete CMDHOUR[h];
    cmdHourSave();
    for (i = 0; i < P.CMDLOG.length; i++) { if (P.CMDLOG[i].act && P.CMDLOG[i].act.kind === 'once' && String(P.CMDLOG[i].act.h) === h) P.CMDLOG[i].act = null }
    P.cmdSaveLog();
  }
  return 'تمام، مش هحفظها — الجملة دي بس كانت كده.';
}
  return { cmdHourSave, cmdHourList, cmdHourDel, cmdHourClear, cmdHourName, cmdPerWord, cmdHourLearn, cmdHourFix, cmdNoteOnce };
}
