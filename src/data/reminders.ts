/* Everything the phone should buzz for, built from his data.
   This is the part of the alarm path worth testing without a phone: it is pure given
   the data and the clock. The browser glue that hands the list to the native plugin
   stays in 02-reminders.ts. */
import type { Day, Goals, ReminderItem } from './types';

export interface ReminderDeps {
  key: (d: Date) => string;
  addDays: (k: string, n: number) => string;
  parse: (k: string) => any;
  getDay: (k: string) => Day;
  ptimes: (k: string) => Record<string, number>;
  PR: string[][];
  WRD: string[][];
  glowC: (x: any) => boolean;
  habEnd: (x: any) => string;
  hhmm: (h: number) => string;
  remPad: (t: string) => string;
  remMins: (t: string) => number;
}

const TIME = /^\d{1,2}:\d{2}$/;

/** A time that already went by more than three minutes ago is not worth scheduling. */
function passed(t: string, now: Date, remMins: (t: string) => number): boolean {
  return (now.getHours() * 60 + now.getMinutes()) - remMins(t) > 3;
}

export function buildReminders(days: Record<string, Day>, goals: Goals, now: Date, d: ReminderDeps): ReminderItem[] {
  const out: ReminderItem[] = [];
  const today = d.key(now);

  Object.keys(days).forEach((k) => {
    if (k < today) return;
    (days[k].tasks || []).forEach((t) => {
      if (t.r && !t.d && TIME.test(String(t.r))) out.push({ id: t.id, date: k, time: String(t.r), title: '⏰ ' + t.t, body: 'تذكير مهمة' });
    });
  });

  (goals.g || []).forEach((x: any) => {
    if (x.r && !d.glowC(x) && TIME.test(String(x.r))) out.push({ id: 'g' + x.id, time: x.r, title: '✨ ' + x.t, body: 'هدف Glow up' });
  });

  (goals.habs || []).forEach((x: any) => {
    const e = d.habEnd(x);
    if (x.r && TIME.test(String(x.r)) && !(e && today > e)) out.push({ id: 'h' + x.id, time: x.r, title: (x.q ? '🚫 ' : '🔁 ') + x.t, body: (x.q ? 'تذكير: كمّل امتناعك' : 'تذكير عادة') });
  });

  const c = goals.camp;
  if (c && c.r && c.s && c.d && TIME.test(String(c.r))) {
    for (let i = 0; i < 30; i++) {
      const k2 = d.addDays(today, i);
      const n = Math.round((d.parse(k2) - d.parse(c.s)) / 864e5) + 1;
      if (n < 1 || n > c.d) continue;
      out.push({ id: 'c' + k2, date: k2, time: c.r, title: '🏕️ ' + (c.n || 'المعسكر'), body: 'يوم ' + n + ' من ' + c.d + (c.t ? ' · ' + c.t : '') });
    }
  }

  // prayer reminders: today and the next two days, one per prayer he has not marked done
  for (let pi = 0; pi < 3; pi++) {
    const pk = d.addDays(today, pi);
    const PT = d.ptimes(pk);
    const pd = d.getDay(pk);
    d.PR.forEach((p) => {
      if (pd.pray && pd.pray[p[0]]) return;
      const tm = d.hhmm(PT[p[0]]);
      if (pi === 0 && passed(tm, now, d.remMins)) return;
      out.push({ id: 'p-' + pk + '-' + p[0], date: pk, time: tm, title: '🕌 ' + p[1], body: 'وقت صلاة ' + p[1] + ' · مطاي' });
    });
  }

  // wird / adhkar: one time per item, saved in goals.wr
  const WRt = (goals.wr && typeof goals.wr === 'object') ? goals.wr : {};
  d.WRD.forEach((w) => {
    const raw = WRt[w[0]];
    if (!raw || !TIME.test(raw)) return;
    const tm = d.remPad(raw);
    for (let wi = 0; wi < 3; wi++) {
      const wk = d.addDays(today, wi);
      const wd = d.getDay(wk);
      if (wd.wd && wd.wd[w[0]]) continue;
      if (wi === 0 && passed(tm, now, d.remMins)) continue;
      out.push({ id: 'w-' + w[0] + '-' + wk, date: wk, time: tm, title: '📖 ' + w[1], body: 'تذكير الورد والأذكار' });
    }
  });

  return out;
}
