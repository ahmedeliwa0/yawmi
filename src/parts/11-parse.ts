/* the word tables and the pure matchers now live in src/bar/parse.ts; the build puts
   their names in this scope before the parser below runs */
var CMD_NUMW = P.CMD_NUMW, CMD_SECS = P.CMD_SECS, CMD_SECNAME = P.CMD_SECNAME, CMD_WDS = P.CMD_WDS;
var cmdNumConvert = P.cmdNumConvert, cmdLoose = P.cmdLoose, cmdRe = P.cmdRe, cmdCat = P.cmdCat, cmdStripRaw = P.cmdStripRaw;

/* ---------- الأرقام بالكلام: خمسين، خمسة وعشرين، مية، ألف، تلاتة آلاف ---------- */
/* ---------- الأقسام ---------- */
/* ---------- الأيام ---------- */
/* ---------- المدة: بعد ساعة، بعد نص ساعة، بعد ٣ أيام، بعد أسبوع ---------- */
/* ---------- الوقت ---------- */
/* ---------- الساعة من غير صباح/مساء ----------
   مش بنسأل «الصبح ولا بالليل» كل مرة: بنشوف تفضيله المحفوظ للساعة،
   وإلا ناخد أقرب وقت جاي. التفضيل بيتعلم من كلامه الصريح ومن أي جواب. */
/* the learned hour lives in src/bar/hours.ts */
/* CMDLOG and cmdSaveLog belong to the bar, which is not in the test bundle: reach them only
   when they are there, so the parser can be tested on its own. */
var HOURS = HOURX.hours({ get CMDLOG(){ return (typeof CMDLOG !== 'undefined') ? CMDLOG : [] }, cmdSaveLog:function(){ if(typeof cmdSaveLog === 'function') cmdSaveLog() }, addDays:addDays });
function cmdHourSave(...a){ return HOURS.cmdHourSave(...a) }
function cmdHourList(...a){ return HOURS.cmdHourList(...a) }
function cmdHourDel(...a){ return HOURS.cmdHourDel(...a) }
function cmdHourClear(...a){ return HOURS.cmdHourClear(...a) }
function cmdHourName(...a){ return HOURS.cmdHourName(...a) }
function cmdPerWord(...a){ return HOURS.cmdPerWord(...a) }
function cmdHourLearn(...a){ return HOURS.cmdHourLearn(...a) }
function cmdHourFix(...a){ return HOURS.cmdHourFix(...a) }
function cmdNoteOnce(...a){ return HOURS.cmdNoteOnce(...a) }
/* «مرة واحدة بس»: يرجّع الساعة زي ما كانت، والجملة اللي فاتت تفضل زي ما هي */
/* بيتعلم من كلامه: «بكرة ٨ بالليل» معناها إن ٨ عنده بالليل. بيرجّع true أول مرة بس */
/* يحوّل ساعة ناقصة لساعة كاملة. بيرجّع {tm, k} وممكن k يتغيّر لبكره لو الساعة عدّت */
/* ---------- اللي بيتشال من العنوان ---------- */
/* ---------- البحث عن حاجة موجودة (للمسح والتعديل) ---------- */
function cmdDays(){
  var out = [], t = todayKey(), i, k;
  if (typeof days === 'undefined' || !days) return [t];
  for (i = -1; i <= 62; i++) { k = addDays(t, i); if (days[k]) out.push(k) }
  if (!out.length) out.push(t);
  return out;
}
function cmdFind(kind, q, dayHint){
  var out = [], toks = String(q || '').split(' ').filter(Boolean), ks = dayHint ? [dayHint] : cmdDays(), i, j;
  for (i = 0; i < ks.length; i++) {
    var d = getDay(ks[i]) || {};
    var arr = kind === 'task' ? (d.tasks || []) : kind === 'event' ? (d.evs || []) : (d.expenses || []);
    for (j = 0; j < arr.length; j++) {
      var it = arr[j];
      if (!it || !it.id) continue;
      if (kind === 'event' && it.del) continue;
      var txt = cmdNorm(kind === 'expense' ? ((it.n || '') + ' ' + (it.c || '')) : (it.t || ''));
      var hit = true, x, y;
      for (x = 0; x < toks.length && hit; x++) {
        var vars = [toks[x], toks[x].replace(/^ال/, ''), toks[x].replace(/^[لبك]/, '')], found = false;
        for (y = 0; y < vars.length; y++) if (vars[y] && txt.indexOf(vars[y]) >= 0) { found = true; break }
        if (!found) hit = false;
      }
      if (!hit && kind === 'expense' && toks.length === 1 && /^\d+$/.test(toks[0])) hit = (+it.a === +toks[0]);
      if (hit) out.push({ k: ks[i], it: it, kind: kind });
    }
  }
  return out;
}
function cmdPick(list){
  if (!list.length) return null;
  var t = todayKey(), best = list[0], bi = 1e9, i;
  for (i = 0; i < list.length; i++) {
    var diff = Math.abs(new Date(list[i].k + 'T00:00:00').getTime() - new Date(t + 'T00:00:00').getTime());
    if (diff < bi) { bi = diff; best = list[i] }
  }
  return best;
}

/* ---------- تصحيح الكلمة المكتوبة غلط ----------
   «الغلي» معناها «الغي»، و«النهاردم» معناها «النهارده». بنصلّح بس لما الكلمة قريبة
   جدًا من كلمة أمر معروفة، وفعل قريب بنصلّحه بس لو في أول الجملة أو بعد رابط،
   عشان مانلمسش اسم زي «شاي غلي». */
var CMD_VLEX = ['الغي', 'الغى', 'الغاء', 'الغيه', 'كنسل', 'كانسل', 'امسح', 'امسحي', 'احذف', 'شيل', 'شيلها',
  'ضيف', 'ضيفلي', 'اضف', 'اضيف', 'زود', 'زودلي', 'حط', 'حطلي', 'سجل', 'سجللي', 'اعمل', 'خلي', 'عايز', 'عاوز',
  'فكرني', 'ذكرني', 'نبهني', 'افتكرني', 'خلصت', 'خلص', 'علم', 'عملتها', 'تم', 'غير', 'عدل', 'اجل', 'مد', 'قدم',
  'افتح', 'افتحلي', 'وريني', 'وديني', 'خدني', 'روح', 'خش', 'ادخل', 'اذهب', 'صرفت', 'دفعت', 'اشتريت', 'صرف', 'دفع', 'عرض'];
var CMD_WLEX = ['النهارده', 'بكره', 'امبارح', 'غدا'];
/* عنوان مهمة/موعد مينفعش يكون كلمة أمر أو قريبة منها: «ضيف الغلي» مش مهمة اسمها الغلي */
function cmdDayPhrase(k) { var w = cmdDayWord(k); return (w ? w + ' ' : '') + cmdDateTxt(k) }
function cmdItemWords(kind, x, k) {
  var t = '';
  if (kind === 'event' && x.s) t = cmdClockWords(cmdTimeFromMs(x.s));
  else if (kind === 'task' && x.r) t = cmdClockWords(cmdTimeFromR(x.r));
  else if (kind === 'expense') t = cmdDigits(x.a) + ' جنيه';
  var nm = x.t || x.n || '';
  return t ? t + ' «' + nm + '»' : '«' + nm + '»';
}
/* مواعيد الساعة كذا في يوم معيّن (بنجرّب الصبح والليل لو الساعة مش محدّدة) */
function cmdHourHit(kind, tm, k) {
  var out = [], hs = tm.amb ? [tm.h, (tm.h + 12) % 24] : [tm.h], mi = tm.mi || 0, i, arr;
  if (kind === 'event') {
    arr = (getDay(k).evs || []).filter(function (x) { return !x.del });
    for (i = 0; i < arr.length; i++) { var d = new Date(arr[i].s); if (hs.indexOf(d.getHours()) >= 0 && d.getMinutes() === mi) out.push({ k: k, it: arr[i], kind: 'event' }) }
  } else if (kind === 'task') {
    arr = getDay(k).tasks || [];
    for (i = 0; i < arr.length; i++) { var r = cmdTimeFromR(arr[i].r); if (r && hs.indexOf(r.h) >= 0 && (r.mi || 0) === mi) out.push({ k: k, it: arr[i], kind: 'task' }) }
  }
  return out;
}
/* لما الكلام يبان إلغاء بس مش مفهوم: نقول له إحنا فاهمين إيه ونقترحه كزرار */
/* ---------- جملة واحدة → خطة ---------- */
/* ---------- تقسيم الجملة المركبة ---------- */
/* ---------- الرد على السؤال المعلّق ---------- */
/* ---------- كلامه عن الشريط نفسه، مش أمر ----------
   «انت ما تحفظش النص بتاع الجمله انت افهم المراد» مش أمر بيتنفذ في بياناته،
   ده تصحيح لطريقة شغلي. لازم يتفهم هنا محليًا حتى لو النت قطع، ويتنفذ فعلًا:
   وقف حفظ الجمل وامسح اللي اتحفظ. */
/* ---------- خطة من أكتر من خطوة ----------
   لو الجملة فيها كذا حاجة («ضيف ٦ مهام والغي المهام الحالية») بنعرض الخطة كلها
   الأول من غير ما نلمس بياناته، وبعد التأكيد بتنفذ مرة واحدة بتراجع واحد. */
function cmdNoun(kind){ return kind === 'task' ? 'مهام' : kind === 'expense' ? 'مصاريف' : 'مواعيد' }
/* السطر بيقول الحاجة بس — اليوم بيتكتب مرة واحدة فوق */
function cmdPlanWords(p){
  if (!p || typeof p !== 'object') return '';
  if (p.intent === 'task') return '«' + (p.title || '') + '»' + (p.time ? ' · ' + cmdClockTxt(p.time) : '');
  if (p.intent === 'event') return 'موعد «' + (p.title || '') + '»' + (p.time ? ' · ' + cmdClockTxt(p.time) : '');
  if (p.intent === 'spend') return 'مصروف ' + cmdDigits(p.amount) + ' جنيه' + (p.note ? ' · ' + p.note : '');
  if (p.intent === 'del') return 'إلغاء «' + (p.name || '') + '»';
  if (p.intent === 'delall') return 'إلغاء ' + cmdDigits((p.ids || []).length) + ' ' + cmdNoun(p.kind);
  if (p.intent === 'move') return 'تغيير «' + (p.name || '') + '»' + (p.time ? ' لـ ' + cmdClockTxt(p.time) : '');
  if (p.intent === 'done') return 'تعليم «' + (p.name || '') + '» خلصت';
  if (p.intent === 'open') return 'فتح ' + (CMD_SECNAME[p.sec] || 'قسم');
  if (p.intent === 'batch') return cmdDigits((p.plans || []).length) + ' خطوات';
  return '';
}
/* سطر الملخص بعد التنفيذ: اللي اتعمل، برضه من غير تاريخ */
function cmdDoneWords(p){
  if (!p || typeof p !== 'object') return '';
  if (p.intent === 'task') return 'ضفت «' + (p.title || '') + '»' + (p.time ? ' · ' + cmdClockTxt(p.time) : '');
  if (p.intent === 'event') return 'حجزت «' + (p.title || '') + '»' + (p.time ? ' · ' + cmdClockTxt(p.time) : '');
  if (p.intent === 'spend') return 'سجلت مصروف ' + cmdDigits(p.amount) + ' جنيه' + (p.note ? ' · ' + p.note : '');
  if (p.intent === 'del') return 'لغيت «' + (p.name || '') + '»';
  if (p.intent === 'delall') return 'لغيت ' + cmdDigits((p.ids || []).length) + ' ' + cmdNoun(p.kind);
  if (p.intent === 'move') return 'غيّرت «' + (p.name || '') + '»' + (p.time ? ' لـ ' + cmdClockTxt(p.time) : '');
  if (p.intent === 'done') return 'علّمت «' + (p.name || '') + '» خلصت';
  if (p.intent === 'open') return 'فتحت ' + (CMD_SECNAME[p.sec] || 'قسم');
  if (p.intent === 'gear') return 'فتحت الإعدادات';
  return '';
}
/* اليوم المشترك: لو كل الخطوات في نفس اليوم بيتكتب مرة واحدة في العنوان */
function cmdSharedDay(plans){
  var seen = {}, list = [], i, k;
  for (i = 0; i < plans.length; i++) {
    k = plans[i] && plans[i].k;
    if (k && !seen[k]) { seen[k] = 1; list.push(k) }
  }
  return list.length === 1 ? (' — ' + cmdDayPhrase(list[0])) : '';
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
    if (w) lines.push(cmdDigits(i + 1) + ') ' + w);
  }
  var head = (plans.length === 1 ? 'هعمل حاجة واحدة' : ('هعمل ' + cmdDigits(plans.length) + ' حاجة')) + cmdSharedDay(plans) + ':';
  return {
    intent: 'ask', kind: 'batch',
    partial: { intent: 'batch', plans: plans },
    head: head, lines: lines,
    q: head + '\n' + lines.join('\n') + '\nأنفذ؟'
  };
}
/* <<< cmd-core */
