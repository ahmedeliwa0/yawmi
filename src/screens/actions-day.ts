/* The day toggles: ticking a habit, a habit level, a camp goal, the review score.
   Each edits the open day and commits it. */
import type { Day } from '../data/types';

export interface ToggleDeps {
  editDay(k: string): Day;
  commit(k: string): void;
  todayKey(): string;
  get ui(): any;
}

export function actionsFor(D: ToggleDeps): Record<string, (a?: any) => void> {
  return {
    togglehab: function (a) { var d = D.editDay(D.ui.dayKey); if (!d.hb) d.hb = {}; d.hb[a] = d.hb[a] ? false : 1; D.commit(D.ui.dayKey) },
    hlevel: function (a) { var q = a.split(':'), d = D.editDay(D.ui.dayKey); if (!d.hb) d.hb = {}; var l = +q[1]; d.hb[q[0]] = (d.hb[q[0]] === l) ? false : l; D.commit(D.ui.dayKey) },
    rvset: function (a) { var p = a.split(':'), d = D.editDay(D.ui.dayKey); if (!d.rv) d.rv = {}; if (d.rv[p[0]] === +p[1]) delete d.rv[p[0]]; else d.rv[p[0]] = +p[1]; D.commit(D.ui.dayKey) },
    campgt: function (a) { var d = D.editDay(D.todayKey()); if (!d.cg) d.cg = {}; d.cg[a] = !d.cg[a]; D.commit(D.todayKey()) },
    cgt: function (a) { var d = D.editDay(D.ui.dayKey); if (!d.cg) d.cg = {}; d.cg[a] = !d.cg[a]; D.commit(D.ui.dayKey) },
  };
}
