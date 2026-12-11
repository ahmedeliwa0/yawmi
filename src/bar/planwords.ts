/* How a plan and its parts are worded: one line per item, the day written once above them, and
   the question asked when one message carries several plans. */

export interface PlanWordsDeps {
  CMD_SECNAME: any;
  cmdClockTxt: any;
  cmdClockWords: any;
  cmdDayPhrase: any;
  cmdDigits: any;
  cmdNoun: any;
  cmdTimeFromMs: any;
  cmdTimeFromR: any;
  getDay: any;
}

export function planWords(P: PlanWordsDeps) {
function cmdItemWords(kind, x, k) {
  var t = '';
  if (kind === 'event' && x.s) t = P.cmdClockWords(P.cmdTimeFromMs(x.s));
  else if (kind === 'task' && x.r) t = P.cmdClockWords(P.cmdTimeFromR(x.r));
  else if (kind === 'expense') t = P.cmdDigits(x.a) + ' جنيه';
  var nm = x.t || x.n || '';
  return t ? t + ' «' + nm + '»' : '«' + nm + '»';
}
function cmdHourHit(kind, tm, k) {
  var out = [], hs = tm.amb ? [tm.h, (tm.h + 12) % 24] : [tm.h], mi = tm.mi || 0, i, arr;
  if (kind === 'event') {
    arr = (P.getDay(k).evs || []).filter(function (x) { return !x.del });
    for (i = 0; i < arr.length; i++) { var d = new Date(arr[i].s); if (hs.indexOf(d.getHours()) >= 0 && d.getMinutes() === mi) out.push({ k: k, it: arr[i], kind: 'event' }) }
  } else if (kind === 'task') {
    arr = P.getDay(k).tasks || [];
    for (i = 0; i < arr.length; i++) { var r = P.cmdTimeFromR(arr[i].r); if (r && hs.indexOf(r.h) >= 0 && (r.mi || 0) === mi) out.push({ k: k, it: arr[i], kind: 'task' }) }
  }
  return out;
}
function cmdPlanWords(p){
  if (!p || typeof p !== 'object') return '';
  if (p.intent === 'task') return '«' + (p.title || '') + '»' + (p.time ? ' · ' + P.cmdClockTxt(p.time) : '');
  if (p.intent === 'event') return 'موعد «' + (p.title || '') + '»' + (p.time ? ' · ' + P.cmdClockTxt(p.time) : '');
  if (p.intent === 'spend') return 'مصروف ' + P.cmdDigits(p.amount) + ' جنيه' + (p.note ? ' · ' + p.note : '');
  if (p.intent === 'del') return 'إلغاء «' + (p.name || '') + '»';
  if (p.intent === 'delall') return 'إلغاء ' + P.cmdDigits((p.ids || []).length) + ' ' + P.cmdNoun(p.kind);
  if (p.intent === 'move') return 'تغيير «' + (p.name || '') + '»' + (p.time ? ' لـ ' + P.cmdClockTxt(p.time) : '');
  if (p.intent === 'done') return 'تعليم «' + (p.name || '') + '» خلصت';
  if (p.intent === 'open') return 'فتح ' + (P.CMD_SECNAME[p.sec] || 'قسم');
  if (p.intent === 'batch') return P.cmdDigits((p.plans || []).length) + ' خطوات';
  return '';
}
function cmdDoneWords(p){
  if (!p || typeof p !== 'object') return '';
  if (p.intent === 'task') return 'ضفت «' + (p.title || '') + '»' + (p.time ? ' · ' + P.cmdClockTxt(p.time) : '');
  if (p.intent === 'event') return 'حجزت «' + (p.title || '') + '»' + (p.time ? ' · ' + P.cmdClockTxt(p.time) : '');
  if (p.intent === 'spend') return 'سجلت مصروف ' + P.cmdDigits(p.amount) + ' جنيه' + (p.note ? ' · ' + p.note : '');
  if (p.intent === 'del') return 'لغيت «' + (p.name || '') + '»';
  if (p.intent === 'delall') return 'لغيت ' + P.cmdDigits((p.ids || []).length) + ' ' + P.cmdNoun(p.kind);
  if (p.intent === 'move') return 'غيّرت «' + (p.name || '') + '»' + (p.time ? ' لـ ' + P.cmdClockTxt(p.time) : '');
  if (p.intent === 'done') return 'علّمت «' + (p.name || '') + '» خلصت';
  if (p.intent === 'open') return 'فتحت ' + (P.CMD_SECNAME[p.sec] || 'قسم');
  if (p.intent === 'gear') return 'فتحت الإعدادات';
  return '';
}
function cmdSharedDay(plans){
  var seen = {}, list = [], i, k;
  for (i = 0; i < plans.length; i++) {
    k = plans[i] && plans[i].k;
    if (k && !seen[k]) { seen[k] = 1; list.push(k) }
  }
  return list.length === 1 ? (' — ' + P.cmdDayPhrase(list[0])) : '';
}
function cmdMultiAsk(plans){
  var lines = [], clean = [], i, w;
  /* الإلغاء الجماعي جوّه خطة بيتحوّل لتنفيذه على طول، مش لسؤال جوه سؤال */
  for (i = 0; i < plans.length; i++) {
    var pl0 = plans[i];
    if (pl0 && pl0.intent === 'ask' && pl0.kind === 'delall' && pl0.partial) pl0 = pl0.partial;
    if (pl0 && pl0.intent !== 'ask') clean.push(pl0);
  }
  plans = clean;
  for (i = 0; i < plans.length; i++) {
    w = cmdPlanWords(plans[i]);
    if (w) lines.push(P.cmdDigits(i + 1) + ') ' + w);
  }
  var head = (plans.length === 1 ? 'هعمل حاجة واحدة' : ('هعمل ' + P.cmdDigits(plans.length) + ' حاجة')) + cmdSharedDay(plans) + ':';
  return {
    intent: 'ask', kind: 'batch',
    partial: { intent: 'batch', plans: plans },
    head: head, lines: lines,
    q: head + '\n' + lines.join('\n') + '\nأنفذ؟'
  };
}
  return { cmdItemWords, cmdHourHit, cmdPlanWords, cmdDoneWords, cmdSharedDay, cmdMultiAsk };
}
