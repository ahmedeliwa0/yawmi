/* ---------- الأرقام بالكلام: خمسين، خمسة وعشرين، مية، ألف، تلاتة آلاف ---------- */
var CMD_NUMW = {
  'واحد': 1, 'واحده': 1, 'اتنين': 2, 'اثنين': 2, 'تلاته': 3, 'ثلاثه': 3, 'اربع': 4, 'اربعه': 4,
  'خمسه': 5, 'سته': 6, 'سبعه': 7, 'تمانيه': 8, 'ثمانيه': 8, 'تسعه': 9, 'عشره': 10,
  'حداشر': 11, 'احدعشر': 11, 'اتناشر': 12, 'اثناعشر': 12, 'تلاتاشر': 13, 'اربعطاشر': 14,
  'خمستاشر': 15, 'ستاشر': 16, 'سبعتاشر': 17, 'تمنتاشر': 18, 'تسعتاشر': 19,
  'عشرين': 20, 'تلاتين': 30, 'ثلاثين': 30, 'اربعين': 40, 'خمسين': 50, 'ستين': 60,
  'سبعين': 70, 'تمانين': 80, 'ثمانين': 80, 'تسعين': 90,
  'ميه': 100, 'مايه': 100, 'مئه': 100, 'ميتين': 200, 'تلتميه': 300, 'ربعميه': 250,
  'خمسميه': 500, 'ستميه': 600, 'سبعميه': 700, 'تمنميه': 800, 'تسعميه': 900,
  'الف': 1000, 'فين': 2000, 'الفين': 2000, 'تلاتاف': 3000, 'تلاتهالاف': 3000, 'الاف': 1000
};
function cmdNumConvert(s){
  var t = String(s || '').split(' '), out = [], acc = null, last = 0, i;
  function flush(){ if (acc !== null) { out.push(String(acc)); acc = null; last = 0 } }
  for (i = 0; i < t.length; i++) {
    var w = t[i], ww = w.replace(/^و/, ''), v = CMD_NUMW[ww];
    if (v == null || v === undefined) { flush(); out.push(w); continue }
    if (acc === null) { acc = v; last = v; continue }
    if (v >= 100 && last > 0 && last < 10) { acc = acc - last + last * v; last = last * v }
    else { acc += v; last = v }
  }
  flush();
  return out.join(' ');
}

/* ---------- الأقسام ---------- */
var CMD_SECS = [
  ['tasks', 'المهمات|مهام|المهام|مهامي|مهمات|تاسك|التاسكات|تاسكات|الشغل'],
  ['notes', 'الملاحظات|ملاحظات|ملاحظه|نوتس|النوتس'],
  ['spend', 'المصاريف|مصاريف|المصروف|مصروفي|الفلوس|الميزانيه|الميزانية|الخزنه|الحساب'],
  ['fun', 'الرحلات|رحلات|الرحله|الركوب|العجله|الدراجه|التراك'],
  ['cal', 'التقويم|المواعيد|مواعيدي|الكالندر|الكاليندر|الاجنده|الاجندة'],
  ['study', 'الدراسه|المذاكره|المواد|الامتحانات|الكورسات'],
  ['habits', 'العادات|عاداتي|العاده'],
  ['pray', 'الصلاه|الصلوات|صلاتي'],
  ['week', 'الاسبوع|مراجعه الاسبوع'],
  ['moments', 'اللحظات|الممنتس|لحظات'],
  ['goals', 'الاهداف|اهدافي|الجولز|الهدف']
];
var CMD_SECNAME = { tasks: 'المهمات', notes: 'الملاحظات', spend: 'المصاريف', fun: 'الرحلات', cal: 'التقويم', study: 'الدراسة', habits: 'العادات', pray: 'الصلاة', week: 'مراجعة الأسبوع', moments: 'اللحظات', goals: 'الأهداف' };

/* ---------- الأيام ---------- */
var CMD_WDS = [['السبت', 6], ['الاحد', 0], ['الاتنين', 1], ['الاثنين', 1], ['التلاته', 2], ['التلات', 2], ['الثلاثاء', 2], ['الاربعاء', 3], ['الاربع', 3], ['الخميس', 4], ['الجمعه', 5]];
/* ---------- المدة: بعد ساعة، بعد نص ساعة، بعد ٣ أيام، بعد أسبوع ---------- */
/* ---------- الوقت ---------- */
/* ---------- الساعة من غير صباح/مساء ----------
   مش بنسأل «الصبح ولا بالليل» كل مرة: بنشوف تفضيله المحفوظ للساعة،
   وإلا ناخد أقرب وقت جاي. التفضيل بيتعلم من كلامه الصريح ومن أي جواب. */
var CMDHOUR = {};
try { CMDHOUR = JSON.parse(localStorage.getItem('yawmi.hours') || '{}') || {} } catch (e) { CMDHOUR = {} }
function cmdHourSave(){ try { localStorage.setItem('yawmi.hours', JSON.stringify(CMDHOUR)) } catch (e) {} }
function cmdHourList(){
  var o = [], k;
  for (k in CMDHOUR) if (CMDHOUR[k] === 'am' || CMDHOUR[k] === 'pm') o.push({ h: +k, per: CMDHOUR[k] });
  o.sort(function (a, b) { return a.h - b.h });
  return o;
}
function cmdHourDel(h){ delete CMDHOUR[String(h)]; cmdHourSave() }
/* «مرة واحدة بس»: يرجّع الساعة زي ما كانت، والجملة اللي فاتت تفضل زي ما هي */
function cmdNoteOnce(act){
  if (act && act.kind === 'once') {
    var h = String(act.h), i;
    if (act.prev === 'am' || act.prev === 'pm') CMDHOUR[h] = act.prev; else delete CMDHOUR[h];
    cmdHourSave();
    for (i = 0; i < CMDLOG.length; i++) { if (CMDLOG[i].act && CMDLOG[i].act.kind === 'once' && String(CMDLOG[i].act.h) === h) CMDLOG[i].act = null }
    cmdSaveLog();
  }
  return 'تمام، مش هحفظها — الجملة دي بس كانت كده.';
}
function cmdHourClear(){ CMDHOUR = {}; cmdHourSave() }
function cmdHourName(h){ var n = Math.abs(+h) % 12; if (n === 0) n = 12; return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d) }) }
function cmdPerWord(per){ return per === 'am' ? 'الصبح' : 'بالليل' }
/* بيتعلم من كلامه: «بكرة ٨ بالليل» معناها إن ٨ عنده بالليل. بيرجّع true أول مرة بس */
function cmdHourLearn(h, per){
  if (per !== 'am' && per !== 'pm') return false;
  var hh = Math.abs(+h) % 12; if (hh === 0) hh = 12;
  if (hh === 12) return false;                     /* ١٢ الضهر/بالليل واضحة أصلًا */
  if (CMDHOUR[String(hh)] === per) return false;
  var first = CMDHOUR[String(hh)] === undefined;
  CMDHOUR[String(hh)] = per; cmdHourSave();
  return first ? 'new' : 'changed';
}
/* يحوّل ساعة ناقصة لساعة كاملة. بيرجّع {tm, k} وممكن k يتغيّر لبكره لو الساعة عدّت */
function cmdHourFix(tm, k, noRoll){
  if (!tm || !tm.amb) return { tm: tm, k: k };
  var now = Date.now(), hh = tm.h % 12, mi = tm.mi || 0;
  if (hh === 0) hh = 12;
  function at(h, key){ return new Date(key + 'T00:00:00').getTime() + (h * 60 + mi) * 60000 }
  var per = CMDHOUR[String(hh)];
  if (per === 'am' || per === 'pm') {
    var hp = per === 'am' ? (hh === 12 ? 0 : hh) : (hh === 12 ? 12 : hh + 12);
    if (at(hp, k) < now - 60000 && !noRoll) k = addDays(k, 1);
    return { tm: { h: hp, mi: mi }, k: k };
  }
  var a = hh === 12 ? 0 : hh, b = hh === 12 ? 12 : hh + 12;
  var keys = noRoll ? [k] : [k, addDays(k, 1)], best = null, i, j, hh2, t;
  for (i = 0; i < keys.length; i++) {
    for (j = 0; j < 2; j++) {
      hh2 = j ? b : a; t = at(hh2, keys[i]);
      if (t > now + 60000 && (best === null || t < best.t)) best = { t: t, h: hh2, k: keys[i] };
    }
  }
  if (!best) return { tm: { h: a, mi: mi }, k: k };
  return { tm: { h: best.h, mi: mi }, k: best.k };
}
/* ---------- اللي بيتشال من العنوان ---------- */
var CMD_NOUNS = 'مهمه|تاسك|موعد|ميعاد|اجتماع|محاضره|امتحان|كويز|مقابله|مصروف|مصاريف|فلوس';
var CMD_STOP = 'ضيف|ضيفلي|اضف|اضيف|زود|زودلي|حط|حطلي|سجل|سجللي|اعمل|خلي|عايز|عاوز|فكرني|ذكرني|نبهني|افتكرني|انه|إنه|ان|أن|إن|افتح|افتحلي|وديني|وريني|روح|خش|ادخل|اذهب|خدني|صرفت|دفعت|اشتريت|صرف|دفع|امسح|امسحي|شيل|احذف|الغي|كنسل|خلصت|خلص|خلصتها|علم|عملتها|تم|غير|عدل|اجل|مد|قدم|علي|على|في|الساعه|ساعه|ساعات|ساعتين|دقيقه|دقايق|جنيه|ج\\.م|ج|ريال|دولار|بعد|بكره|غدا|النهارده|اليوم|امبارح|الضهر|الظهر|العصر|المغرب|الصبح|صباحا|بالليل|الليل|مساء|بالعشا|العشا|الفجر|نص|وربع|ربع|الا|ونص|كمان|بس|دلوقتي|اخر|اول|اللي|ضفت|حاجه|ده|دي|الجاي|الجيه|الاسبوع|اسبوع|اسبوعين|الشهر|شهر|شهرين|يوم|يومين|ايام|سنه|السنه';
var CMD_NUMKEYS = Object.keys(CMD_NUMW).join('|');
function cmdLoose(w){ return w.replace(/ا/g, '[اأإآ]').replace(/ه/g, '[هة]').replace(/ي/g, '[يى]').replace(/و/g, '[وؤ]') }
function cmdRe(words){ return new RegExp('(^|\\s)(?:ال)?[لبك]?(?:' + words.split('|').map(cmdLoose).join('|') + ')(?=\\s|$)', 'g') }
var CMD_STOP_RE = cmdRe(CMD_STOP);
var CMD_NOUN_RE = cmdRe(CMD_NOUNS);
var CMD_WD_RE = cmdRe(CMD_WDS.map(function (x) { return x[0] }).join('|'));
var CMD_NUM_RE = cmdRe(CMD_NUMKEYS);
function cmdStripRaw(raw, keepNouns){
  var out = ' ' + String(raw == null ? '' : raw).replace(/[،,؛;!؟?"«»]/g, ' ') + ' ';
  if (!keepNouns) out = out.replace(CMD_NOUN_RE, ' ');
  out = out.replace(CMD_STOP_RE, ' ').replace(CMD_WD_RE, ' ').replace(CMD_NUM_RE, ' ');
  out = out.replace(/(^|\s)[\d٠-٩۰-۹]{1,6}(?::[\d٠-٩۰-۹]{1,2})?(?=\s|$)/g, ' ');
  return out.replace(/\s+/g, ' ').trim();
}
function cmdCat(n){
  n = String(n || '');
  if (/مواصلات|تاكسي|مشوار|اتوبيس|ميكروباص|بنزين|اوبر|كريم/.test(n)) return 'transport';
  if (/شاي|قهوه|نسكافيه|كوفي/.test(n)) return 'tea';
  if (/لبان|سجاير|اندومي/.test(n)) return 'gum';
  if (/مناديل|كلينكس/.test(n)) return 'tissue';
  if (/مياه|ميه|عصير|بيبسي|كولا/.test(n)) return 'water';
  return 'other';
}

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
