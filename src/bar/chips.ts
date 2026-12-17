/* Buttons inside an assistant reply, based on the pending question. */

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

/** One chip button. A chip that carries a plan remembers it under a hit id, so tapping
    it later runs that plan instead of re-reading the words. */
export function cmdChipBtn(c: any, esc: (s: any) => string, addHit: (p: any) => string): string {
  const label = (c && typeof c === 'object') ? String(c.t || '') : String(c == null ? '' : c);
  const arg = (c && typeof c === 'object' && c.p) ? addHit({ p: c.p, label }) : label;
  return '<button class="chip" data-act="cmdchip" data-arg="' + esc(arg) + '">' + esc(label) + '</button>';
}
