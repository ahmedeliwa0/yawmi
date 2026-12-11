/* How the bar says a date and a time back to him, in his words: «بكره ١٠ ديسمبر الساعة ٥
   بالليل». Pure functions: give them the day key and today's key and they answer. */

const MONTH = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const WDAY = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];

export interface Clock { h: number; mi: number }

/** Digits the way he reads them. */
export function cmdDigits(x: any): string {
  return String(x).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.charAt(+d));
}

export function cmdClockTxt(t: Clock | null): string {
  return t ? ((t.h % 12 || 12) + ':' + (t.mi < 10 ? '0' + t.mi : t.mi) + ' ' + (t.h >= 12 ? 'م' : 'ص')) : '';
}

export function cmdDateTxt(k: string): string {
  const d = new Date(k + 'T00:00:00');
  return cmdDigits(d.getDate()) + ' ' + MONTH[d.getMonth()];
}

/** «النهارده»، «بكره»، «بعد بكره»، then the weekday name for the rest of the week. */
export function cmdDayWord(k: string, today: string): string {
  if (k === today) return 'النهارده';
  const diff = Math.round((new Date(k + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) / 86400000);
  if (diff === 1) return 'بكره';
  if (diff === 2) return 'بعد بكره';
  const d = new Date(k + 'T00:00:00');
  if (diff > 2 && diff < 7) return 'يوم ' + WDAY[d.getDay()];
  return '';
}

/** «الساعة ٥ بالليل»، «١٢ الضهر»، «نص الليل». */
export function cmdClockWords(t: Clock | null): string {
  if (!t) return '';
  const h = +t.h, mi = +t.mi || 0;
  if (h === 0) return 'الساعة نص الليل';
  if (h === 12) return 'الساعة ١٢ الضهر';
  const per = h >= 12 ? 'بالليل' : 'الصبح', hh = h % 12;
  return 'الساعة ' + cmdDigits(hh) + (mi ? ':' + cmdDigits(mi < 10 ? '0' + mi : mi) : '') + ' ' + per;
}

export function cmdTimeFromR(r: string | null): Clock | null {
  if (!r) return null;
  const q = String(r).split(':');
  return { h: +q[0], mi: +q[1] };
}

export function cmdTimeFromMs(ms: number): Clock {
  const d = new Date(ms);
  return { h: d.getHours(), mi: d.getMinutes() };
}

/** The whole when: the day word, the date, and the clock if there is one. */
export function cmdWhenTxt(p: { k: string; time?: Clock | null }, today: string): string {
  const dw = cmdDayWord(p.k, today);
  let out = (dw ? dw + ' ' : '') + cmdDateTxt(p.k);
  if (p.time) out += ' ' + cmdClockWords(p.time);
  return out;
}
