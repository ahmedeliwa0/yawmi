/* Two small html builders the day screen uses: a labelled meter, and the two meters at
   the top of a day (tasks and prayer). */

export interface BitDeps {
  /** his goal for prayers in a day */
  gw(k: string): any;
  prayN(d: any): number;
  dayKey(): string;
}

export function meter(label: string, color: string, valueTxt: any, pct: number): string {
  const w = Math.max(0, Math.min(100, pct || 0));
  return '<div><div class="meter-h"><span><i class="dot" style="background:var(' + color + ')"></i>' + label + '</span><b class="num">' + valueTxt + '</b></div>' +
    '<div class="track"><span style="width:' + w + '%;background:var(' + color + ')"></span></div></div>';
}

export function dayMeters(D: BitDeps, m: any, d: any, k?: string): string {
  k = k || D.dayKey();
  const g = D.gw(k);
  const done = d.tasks.filter((t: any) => t.d).length;
  const tTxt = d.tasks.length ? (done + ' من ' + d.tasks.length) : 'مفيش مهام';
  const tPct = d.tasks.length ? done / d.tasks.length * 100 : 0;
  return '<div class="meters">' +
    meter('المهام', '--task', tTxt, tPct) +
    meter('الصلاة', '--pc-pray', D.prayN(d) + ' من ' + g.pray, Math.min(100, D.prayN(d) / g.pray * 100)) + '</div>';
}
