/* The shapes the app stores. They are written as they appear in localStorage, so a
   field that the old code invented on the fly is optional here until it is always set. */

export interface Task { id: string; t: string; d?: boolean; r?: number | string; [k: string]: any }
export interface Appt { id: string; t: string; s?: string; e?: string; del?: boolean; w?: string; pid?: string; [k: string]: any }
export interface Expense { id: string; t: string; a: number; [k: string]: any }
export interface Ride { id: string; d?: number; m?: number; [k: string]: any }
export interface Study { id: string; t: string; m?: number; [k: string]: any }
export interface Note { id: string; t: string; [k: string]: any }

/** One day of his data, keyed by "YYYY-MM-DD" in `days`. */
export interface Day {
  u: number;
  study: Study[];
  tasks: Task[];
  notes: Note[];
  bike: Ride[];
  expenses: Expense[];
  cash: number | null;
  pray: Record<string, boolean>;
  glow: Record<string, any>;
  ev: any[];
  evs: Appt[];
  hb: Record<string, any>;
  cg: Record<string, any>;
  wd: Record<string, any>;
  rv: Record<string, any>;
  [k: string]: any;
}

export interface Goals { pray: number; taskRate: number; g?: any[]; habs?: any[]; camp?: any; wr?: Record<string, string>; [k: string]: any }
export interface AppState { u: number; [k: string]: any }

export interface Store {
  days: Record<string, Day>;
  goals: Goals;
  st: AppState;
  moms: Record<string, any>;
}

/** One thing the phone should buzz for, as the reminder builder hands it over. */
export interface ReminderItem { id: string; date?: string; time: string; title: string; body: string }
