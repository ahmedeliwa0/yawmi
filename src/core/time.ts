/* Reminder times: a fractional prayer hour as HH:MM, padding, minutes, and whether a time
   has already gone by today. Pure. */
import { p2 } from './dates';

export function hhmm(h: number, fxm: (a: number, b: number) => number): string {
  var v = fxm(h + 0.5/60, 24), H = Math.floor(v);
  return p2(H) + ':' + p2(Math.floor((v - H) * 60));
}
export function remPad(t: any): string { var a = String(t).split(':'); return p2(+a[0]) + ':' + p2(+a[1]) }
export function remMins(t: any): number { var a = String(t).split(':'); return (+a[0]) * 60 + (+a[1]) }
export function remPassed(t: any): boolean { var n = new Date(); return (n.getHours() * 60 + n.getMinutes()) - remMins(t) > 3 }
