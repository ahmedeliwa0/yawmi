/* The chips under the bar: the quick replies he can tap, and the options the bar offers
   when it needs an answer (الصبح ولا بالليل، المبلغ، الوقت). Pure: they take the log and
   the pending question and return what to draw. */

/** What to offer when the bar is waiting on him, or null when it is not. */
export function cmdOptsFor(pend: any): any {
  const p = pend;
  if (!p || !p.kind) return null;
  if (p.kind === 'period') return ['الصبح', 'بالليل'];
  if (p.kind === 'amount') return ['٢٥', '٥٠', '١٠٠', '٢٠٠'];
  if (p.kind === 'time') return ['٦ الصبح', '١٢ الضهر', '٥ العصر', '٨ بالليل'];
  if (p.kind === 'delall') return [{ t: 'الغي الكل', p: p.partial, label: 'الغي الكل' }, { t: 'سيبهم', p: { intent: 'ask', q: 'تمام، سِبتهم زي ما هم.' }, label: 'سيبهم' }];
  if (p.kind === 'batch') return [{ t: 'أنفذ الكل', p: p.partial, label: 'أنفذ الكل' }, { t: 'سيبها', p: { intent: 'ask', q: 'تمام، مبعتش حاجة.' }, label: 'سيبها' }];
  if (p.kind === 'amb') return ['الصبح', 'بالليل'];
  if (p.kind === 'guess' && p.opts) return p.opts;
  return null;
}

/** The chips to show: his options if the bar is waiting, else what he said recently
    plus the sentences the bar learned from his corrections. */
export function cmdChips(log: any[], learned: any[]): any[] {
  const last = log.length ? log[log.length - 1] : null;
  const out: any[] = [], seen: Record<string, number> = {};
  if (last && last.w === 'a' && last.opts && last.opts.length) return last.opts.slice();
  if (!log.length) return ['افتح المهمات', 'بكره ٥ العصر دكتور', 'صرفت خمسين جنيه أكل', 'فكرني أذاكر بعد ساعتين'];
  for (let i = log.length - 1; i >= 0 && out.length < 3; i--) {
    const m = log[i];
    if (m.w !== 'u' || !m.t || seen[m.t]) continue;
    seen[m.t] = 1; out.push(m.t);
  }
  for (let i = 0; i < learned.length && out.length < 5; i++) {
    if (!seen[learned[i].raw]) { seen[learned[i].raw] = 1; out.push(learned[i].raw) }
  }
  return out;
}

/** One chip button. A chip that carries a plan remembers it under a hit id, so tapping
    it later runs that plan instead of re-reading the words. */
export function cmdChipBtn(c: any, esc: (s: any) => string, addHit: (p: any) => string): string {
  const label = (c && typeof c === 'object') ? String(c.t || '') : String(c == null ? '' : c);
  const arg = (c && typeof c === 'object' && c.p) ? addHit({ p: c.p, label }) : label;
  return '<button class="chip" data-act="cmdchip" data-arg="' + esc(arg) + '">' + esc(label) + '</button>';
}
