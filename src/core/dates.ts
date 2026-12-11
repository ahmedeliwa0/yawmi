/* The date core: local-time day keys and the month grid. Pure, no state, no DOM. */

export const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
export const WD = ['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];       // week starts Saturday
export const WDS = ['سبت','أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة'];

export function p2(n){return n<10?'0'+n:''+n}
export function key(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
export function parse(k: string): Date {var a=k.split('-');return new Date(+a[0],+a[1]-1,+a[2],12)}
export function addDays(k,n){var d=parse(k);d.setDate(d.getDate()+n);return key(d)}
export function wIdx(k){return (parse(k).getDay()+1)%7}
export function weekStart(k){return addDays(k,-wIdx(k))}
export function daysIn(y,m){return new Date(y,m+1,0).getDate()}
export function dayNum(k){return +k.slice(8)}
export function monthOf(k){return +k.slice(5,7)-1}
export function todayKey(){return key(new Date())}
export function longDate(k){var d=parse(k);return WD[wIdx(k)]+' '+d.getDate()+' '+MONTHS[d.getMonth()]}
export function rangeLabel(a,b){
  var da=parse(a), db=parse(b);
  if(da.getMonth()===db.getMonth()) return da.getDate()+' – '+db.getDate()+' '+MONTHS[db.getMonth()];
  return da.getDate()+' '+MONTHS[da.getMonth()]+' – '+db.getDate()+' '+MONTHS[db.getMonth()];
}
export function monthWeeks(y,m){
  var first=y+'-'+p2(m+1)+'-01', last=y+'-'+p2(m+1)+'-'+p2(daysIn(y,m));
  var s=weekStart(first), out=[];
  while(s<=last){out.push(s); s=addDays(s,7)}
  return out;
}
