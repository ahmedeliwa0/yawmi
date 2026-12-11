/* Habits: their levels, the stage a habit has reached, the streak, whether a habit is active on
   a day, and the counts over a window. */

export interface HabitDeps {
  goals: any;
  days: any;
  addDays(k: string, n: number): string;
  todayKey(): string;
}

export function habits(P: HabitDeps) {
function habLv(x){return (x.lv||[]).map(function(l){return (typeof l==='string')?{n:l,d:14}:{n:l.n,d:Math.max(1,+l.d||14)}})}
function habStage(x){
  var L=habLv(x); if(!L.length) return null;
  var T=habStreak(x.id), cum=0, i;
  for(i=0;i<L.length;i++){ if(T<cum+L[i].d) return {i:i,L:L,T:T,in:T-cum,left:cum+L[i].d-T,done:false,total:L.reduce(function(a,b){return a+b.d},0)}; cum+=L[i].d }
  return {i:L.length-1,L:L,T:T,in:L[L.length-1].d,left:0,done:true,total:cum};
}
function habStreak(id){var x=(P.goals.habs||[]).filter(function(h){return h.id===id})[0]; if(!x) return 0; var n=0; Object.keys(P.days).forEach(function(k){if(habDone(x,k)) n++}); return n}
function habEnd(x){return (!x.perm&&x.s&&x.n)?P.addDays(x.s,x.n-1):null}
function habActive(x,k){if(x.s&&k<x.s) return false; var e=habEnd(x); return !(e&&k>e)}
function habDone(x,k){var d=P.days[k]; return !!(d&&d.hb&&d.hb[x.id])&&habActive(x,k)}
function habBest(x){var ks=Object.keys(P.days).filter(function(k){return habDone(x,k)}).sort(), b=0, c=0, prev=null; ks.forEach(function(k){c=(prev&&P.addDays(prev,1)===k)?c+1:1; if(c>b) b=c; prev=k}); return b}
function hab30(x){var n=0, tk=P.todayKey(); for(var i=0;i<30;i++) if(habDone(x,P.addDays(tk,-i))) n++; return n}
function habCur(x){var tk=P.todayKey(), k=tk, n=0; if(!habDone(x,k)) k=P.addDays(k,-1); while(habDone(x,k)&&n<4000){n++; k=P.addDays(k,-1)} return n}
  return { habLv, habStage, habStreak, habEnd, habActive, habDone, habBest, hab30, habCur };
}
