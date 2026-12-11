/* The contract between the parser and the code that carries a sentence out.
   A plan is what the bar decided he asked for; a result is what he gets back. */
import type { Clock } from './when';

export interface Plan {
  intent: string;
  /** the day key the action lands on */
  k?: string;
  title?: string;
  time?: Clock | null;
  amount?: number;
  cat?: string;
  note?: string;
  dayLabel?: string;
  kind?: string;
  sec?: string;
  id?: string;
  name?: string;
  [k: string]: any;
}

/** What an undo can say, so the toast reads like a sentence rather than "undo". */
export interface Undo { (): void; say?: string }

export interface PlanResult {
  say: string;
  close?: boolean;
  undo?: Undo;
  head?: string;
  list?: string[];
  [k: string]: any;
}
