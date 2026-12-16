/* The end-of-day sleep marker: when he went to sleep, how long it has been, and the sleep totals
   for a period. */

export interface SleepDeps {
  addDays(k: string, n: number): string;
  clock(ms: number): string;
  days: any;
  dur(ms: number): string;
  todayKey(): string;
}

export function sleep(P: SleepDeps) {
function openSleep(){
  var tk=P.todayKey(), last=null;
  [P.addDays(tk,-2),P.addDays(tk,-1),tk].forEach(function(k){var d=P.days[k]; if(!d) return; (d.ev||[]).forEach(function(e){if((e.k==='sleep'||e.k==='wake')&&(!last||e.at>last.at)) last=e})});
  return (last&&last.k==='sleep')?{e:last}:null;
}
function slTxt(o){var st=o.e.at+36e5, n=Date.now(); return n<st?'الحساب يبدأ بعد '+P.dur(st-n):P.dur(n-st)}
function sleepBox(){
  var o=openSleep();
  if(o) return '<div class="card slp"><div class="slr"><div><b>نهاية اليوم</b><small class="num">نايم · ضغطت '+P.clock(o.e.at)+' · الحساب من '+P.clock(o.e.at+36e5)+'</small></div><span class="num" id="slT">'+slTxt(o)+'</span></div><button class="btn sm primary" data-act="wakeup">صحيت</button></div>';
  return '<div class="card slp"><div class="slr"><div><b>نهاية اليوم</b></div></div><button class="btn sm primary" data-act="sleepgo">هنام</button></div>';
}
function sleepTot(keys): any {var tk=P.todayKey(), t=0, n=0; keys.forEach(function(k){if(k>tk) return; var d=P.days[k]; if(!d) return; (d.ev||[]).forEach(function(e){if(e.k==='wake'&&e.dur>0){t+=e.dur; n++}})}); return {t:t,n:n}}
function sleepReview(keys,pkeys,mode){
  var S=sleepTot(keys), P=sleepTot(pkeys);
  if(!S.n) return '<div class="card"><div class="yc-hd"><b>النوم</b><span>مفيش نوم متسجل في الفترة دي</span></div></div>';
  var av=S.t/S.n, d='';
  if(P.n&&mode!=='day'){var df=av-P.t/P.n; if(Math.abs(df)>=6e4) d=' · <span class="delta '+(df>0?'up':'down')+'">'+(df>0?'+':'−')+P.dur(Math.abs(df))+'</span>'}
  return '<div class="card"><div class="yc-hd"><b>النوم</b><span class="num">'+S.n+' ليلة</span></div>'+
    '<div class="yc-ln num">إجمالي <b>'+P.dur(S.t)+'</b>'+(mode==='day'?'':' · متوسط الليلة <b>'+P.dur(av)+'</b>'+d)+'</div></div>';
}
  return { openSleep, slTxt, sleepBox, sleepTot, sleepReview };
}
