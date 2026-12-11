/* The words the command bar understands: the Arabic number words, the section names,
   the weekdays, and the small matchers built on them. Pure tables and functions, moved
   out of the page so they can be tested without a browser. The stateful half of the
   parser (his learned hours, finding an existing item) stays in 11-parse.ts for now. */

/** Numbers as he says them. */
export const CMD_NUMW: Record<string, number> = {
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

export function cmdNumConvert(s: any): string {
  const t = String(s || '').split(' ');
  const out: string[] = [];
  let acc: number | null = null, last = 0;
  const flush = () => { if (acc !== null) { out.push(String(acc)); acc = null; last = 0; } };
  for (let i = 0; i < t.length; i++) {
    const w = t[i], ww = w.replace(/^و/, ''), v = CMD_NUMW[ww];
    if (v == null) { flush(); out.push(w); continue; }
    if (acc === null) { acc = v; last = v; continue; }
    if (v >= 100 && last > 0 && last < 10) { acc = acc - last + last * v; last = last * v; }
    else { acc += v; last = v; }
  }
  flush();
  return out.join(' ');
}

/** The tabs the bar can be asked about. */
export const CMD_SECS: string[][] = [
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

export const CMD_SECNAME: Record<string, string> = {
  tasks: 'المهمات', notes: 'الملاحظات', spend: 'المصاريف', fun: 'الرحلات', cal: 'التقويم',
  study: 'الدراسة', habits: 'العادات', pray: 'الصلاة', week: 'مراجعة الأسبوع', moments: 'اللحظات', goals: 'الأهداف'
};

/** Weekday names as he writes them, with the day number the app uses (week starts Saturday). */
export const CMD_WDS: any[][] = [['السبت', 6], ['الاحد', 0], ['الاتنين', 1], ['الاثنين', 1], ['التلاته', 2], ['التلات', 2], ['الثلاثاء', 2], ['الاربعاء', 3], ['الاربع', 3], ['الخميس', 4], ['الجمعه', 5]];

/** Spelling-tolerant pattern for one word: alef, ه/ة, ي/ى and و/ؤ all count as the same. */
export function cmdLoose(w: string): string {
  return w.replace(/ا/g, '[اأإآ]').replace(/ه/g, '[هة]').replace(/ي/g, '[يى]').replace(/و/g, '[وؤ]');
}

/** One regex that matches any of these words, with the optional ال/ل/ب/ك prefix. */
export function cmdRe(words: string): RegExp {
  return new RegExp('(^|\\s)(?:ال)?[لبك]?(?:' + words.split('|').map(cmdLoose).join('|') + ')(?=\\s|$)', 'g');
}

/** The category an expense falls into, from its own name. */
export function cmdCat(n: any): string {
  n = String(n || '');
  if (/مواصلات|تاكسي|مشوار|اتوبيس|ميكروباص|بنزين|اوبر|كريم/.test(n)) return 'transport';
  if (/شاي|قهوه|نسكافيه|كوفي/.test(n)) return 'tea';
  if (/لبان|سجاير|اندومي/.test(n)) return 'gum';
  if (/مناديل|كلينكس/.test(n)) return 'tissue';
  if (/مياه|ميه|عصير|بيبسي|كولا/.test(n)) return 'water';
  return 'other';
}

/** What gets thrown away from a title: the command verbs, the nouns, the weekday, the numbers. */
export const CMD_NOUNS = 'مهمه|تاسك|موعد|ميعاد|اجتماع|محاضره|امتحان|كويز|مقابله|مصروف|مصاريف|فلوس';
export const CMD_STOP = 'ضيف|ضيفلي|اضف|اضيف|زود|زودلي|حط|حطلي|سجل|سجللي|اعمل|خلي|عايز|عاوز|فكرني|ذكرني|نبهني|افتكرني|انه|إنه|ان|أن|إن|افتح|افتحلي|وديني|وريني|روح|خش|ادخل|اذهب|خدني|صرفت|دفعت|اشتريت|صرف|دفع|امسح|امسحي|شيل|احذف|الغي|كنسل|خلصت|خلص|خلصتها|علم|عملتها|تم|غير|عدل|اجل|مد|قدم|علي|على|في|الساعه|ساعه|ساعات|ساعتين|دقيقه|دقايق|جنيه|ج\\.م|ج|ريال|دولار|بعد|بكره|غدا|النهارده|اليوم|امبارح|الضهر|الظهر|العصر|المغرب|الصبح|صباحا|بالليل|الليل|مساء|بالعشا|العشا|الفجر|نص|وربع|ربع|الا|ونص|كمان|بس|دلوقتي|اخر|اول|اللي|ضفت|حاجه|ده|دي|الجاي|الجيه|الاسبوع|اسبوع|اسبوعين|الشهر|شهر|شهرين|يوم|يومين|ايام|سنه|السنه';

const CMD_STOP_RE = cmdRe(CMD_STOP);
const CMD_NOUN_RE = cmdRe(CMD_NOUNS);
const CMD_WD_RE = cmdRe(CMD_WDS.map((x) => x[0]).join('|'));
const CMD_NUM_RE = cmdRe(Object.keys(CMD_NUMW).join('|'));

/** The bare title left after the command words, the day, and the numbers are removed. */
export function cmdStripRaw(raw: any, keepNouns?: boolean): string {
  let out = ' ' + String(raw == null ? '' : raw).replace(/[،,؛;!؟?"«»]/g, ' ') + ' ';
  if (!keepNouns) out = out.replace(CMD_NOUN_RE, ' ');
  out = out.replace(CMD_STOP_RE, ' ').replace(CMD_WD_RE, ' ').replace(CMD_NUM_RE, ' ');
  out = out.replace(/(^|\s)[\d٠-٩۰-۹]{1,6}(?::[\d٠-٩۰-۹]{1,2})?(?=\s|$)/g, ' ');
  return out.replace(/\s+/g, ' ').trim();
}
