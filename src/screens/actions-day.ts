/* The day toggles: ticking a habit, a habit level, a camp goal, the review score.
   Each edits the open day and commits it. */
import type { Day } from '../data/types';

export interface ToggleDeps {
  editDay(k: string): Day;
  commit(k: string): void;
  todayKey(): string;
  get ui(): any;
}

export function actionsFor(D: ToggleDeps): Record<string, (a?: any, button?: HTMLElement) => void> {
  var lastHabitTap: {k: string; id: string; at: number} | null = null;
  return {
    togglehab: function (a, button) {
      var k = D.ui.dayKey, now = Date.now();
      // A render replaces the button, so keep the tap guard outside the DOM.
      if (lastHabitTap && lastHabitTap.k === k && lastHabitTap.id === a && now - lastHabitTap.at < 400) return;
      lastHabitTap = { k: k, id: a, at: now };
      var d = D.editDay(k), shown = button && button.getAttribute('aria-checked');
      if (!d.hb) d.hb = {};
      var checked = shown === 'true' || shown === 'false' ? shown === 'true' : !!d.hb[a];
      d.hb[a] = checked ? false : 1;
      D.commit(k);
    },
    hlevel: function (a) { var q = a.split(':'), d = D.editDay(D.ui.dayKey); if (!d.hb) d.hb = {}; var l = +q[1]; d.hb[q[0]] = (d.hb[q[0]] === l) ? false : l; D.commit(D.ui.dayKey) },
    rvset: function (a) { var p = a.split(':'), d = D.editDay(D.ui.dayKey); if (!d.rv) d.rv = {}; if (d.rv[p[0]] === +p[1]) delete d.rv[p[0]]; else d.rv[p[0]] = +p[1]; D.commit(D.ui.dayKey) },
    campgt: function (a) { var d = D.editDay(D.todayKey()); if (!d.cg) d.cg = {}; d.cg[a] = !d.cg[a]; D.commit(D.todayKey()) },
    cgt: function (a) { var d = D.editDay(D.ui.dayKey); if (!d.cg) d.cg = {}; d.cg[a] = !d.cg[a]; D.commit(D.ui.dayKey) },
  };
}
