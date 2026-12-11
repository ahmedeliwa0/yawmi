/* The store: everything يومي keeps, and the two places it comes from (this device's
   localStorage, and the cloud through sync). Behaviour is unchanged from the inline
   version; what is new is that the shape is written down and the functions are typed. */
import type { Day, Goals, AppState, Store } from './types';

export const LS = 'yawmi.v1';

export const store: Store = {
  days: {},
  goals: { pray: 5, taskRate: 80 } as Goals,
  st: { u: 0 },
  moms: {},
};

/** Fills in every field a day should have. Anything the caller made up is dropped. */
export function norm(d?: any): Day {
  try { d = JSON.parse(JSON.stringify(d || {})); } catch (e) { d = {}; }
  return {
    u: (typeof d.u === 'number') ? d.u : 0,
    study: Array.isArray(d.study) ? d.study : [],
    tasks: Array.isArray(d.tasks) ? d.tasks : [],
    notes: Array.isArray(d.notes) ? d.notes : [],
    bike: Array.isArray(d.bike) ? d.bike : [],
    expenses: Array.isArray(d.expenses) ? d.expenses : [],
    cash: (typeof d.cash === 'number' && isFinite(d.cash) && d.cash >= 0) ? d.cash : null,
    pray: (d.pray && typeof d.pray === 'object' && !Array.isArray(d.pray)) ? d.pray : {},
    glow: (d.glow && typeof d.glow === 'object' && !Array.isArray(d.glow)) ? d.glow : {},
    ev: Array.isArray(d.ev) ? d.ev : [],
    evs: Array.isArray(d.evs) ? d.evs : [],
    hb: (d.hb && typeof d.hb === 'object' && !Array.isArray(d.hb)) ? d.hb : {},
    cg: (d.cg && typeof d.cg === 'object' && !Array.isArray(d.cg)) ? d.cg : {},
    wd: (d.wd && typeof d.wd === 'object' && !Array.isArray(d.wd)) ? d.wd : {},
    rv: (d.rv && typeof d.rv === 'object' && !Array.isArray(d.rv)) ? d.rv : {},
  };
}

export function getDay(k: string): Day { return store.days[k] || norm(); }

export function editDay(k: string): Day { if (!store.days[k]) store.days[k] = norm(); return store.days[k]; }

/** Writes the store back to this device. `onFull` is the "storage is full" warning. */
export function saveLocal(onFull: () => void): void {
  try { localStorage.setItem(LS, JSON.stringify({ days: store.days, goals: store.goals, state: store.st })); } catch (e) { onFull(); }
  try { localStorage.setItem(LS + '.m', JSON.stringify(store.moms)); } catch (e) { onFull(); }
}

/** Reads this device's copy. `normMom` is the moment normaliser, which lives with the
    moments code; everything else about a day goes through norm(). */
export function loadLocal(normMom: (v: any, i: string) => any): void {
  try {
    const mm = JSON.parse(localStorage.getItem(LS + '.m') || '{}');
    Object.keys(mm).forEach((i) => { store.moms[i] = normMom(mm[i], i); });
  } catch (e) {}
  try {
    const raw = localStorage.getItem(LS);
    if (!raw) return;
    const o = JSON.parse(raw);
    if (o.days) Object.keys(o.days).forEach((k) => { store.days[k] = norm(o.days[k]); });
    // goals and st are merged into the objects that already exist: other code holds
    // references to them, so replacing the object would silently split the state.
    if (o.goals) Object.assign(store.goals, o.goals);
    if (o.state) Object.assign(store.st, o.state);
  } catch (e) {}
}
