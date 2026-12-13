/* Finding the item the user means: by name across the days, and picking one when several match. */

export interface FindDeps {
  getDay(k: string): any;
  cmdNorm(s: any): string;
  cmdDays(): string[];
  days: any;
  addDays(k: string, n: number): string;
  todayKey(): string;
  cmdDayWord(k: string): string;
  cmdDateTxt(k: string): string;
}

export function find(P: FindDeps) {
function cmdFind(kind, q, dayHint){
  var out = [], toks = String(q || '').split(' ').filter(Boolean), ks = dayHint ? [dayHint] : P.cmdDays(), i, j;
  for (i = 0; i < ks.length; i++) {
    var d = P.getDay(ks[i]) || {};
    var arr = kind === 'task' ? (d.tasks || []) : kind === 'event' ? (d.evs || []) : (d.expenses || []);
    for (j = 0; j < arr.length; j++) {
      var it = arr[j];
      if (!it || !it.id) continue;
      if (kind === 'event' && it.del) continue;
      var txt = P.cmdNorm(kind === 'expense' ? ((it.n || '') + ' ' + (it.c || '')) : (it.t || ''));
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
  var t = P.todayKey(), best = list[0], bi = 1e9, i;
  for (i = 0; i < list.length; i++) {
    var diff = Math.abs(new Date(list[i].k + 'T00:00:00').getTime() - new Date(t + 'T00:00:00').getTime());
    if (diff < bi) { bi = diff; best = list[i] }
  }
  return best;
}
function cmdDays(){
  var out = [], t = P.todayKey(), i, k;
  if (typeof P.days === 'undefined' || !P.days) return [t];
  for (i = -1; i <= 62; i++) { k = P.addDays(t, i); if (P.days[k]) out.push(k) }
  if (!out.length) out.push(t);
  return out;
}
function cmdDayPhrase(k) { var w = P.cmdDayWord(k); return (w ? w + ' ' : '') + P.cmdDateTxt(k) }
function cmdNoun(kind){ return kind === 'task' ? 'مهام' : kind === 'expense' ? 'مصاريف' : 'مواعيد' }
  return { cmdFind, cmdPick, cmdDays, cmdDayPhrase, cmdNoun };
}
