/* The numbers behind the stats screens: his goals for a period, the period keys, the
   day's figures, glow-up progress, ride stats and the small formatters. */
import type { Day } from './types';

export interface MetricsDeps {
  todayKey(): string;
  weekStart(k: string): string;
  addDays(k: string, n: number): string;
  parse(k: string): any;
  MONTHS: string[];
  p2(n: number): string;
  r2(x: number): number;
  rideW(n: number): string;
  prayN(d: any): number;
  wdN(d: any): number;
  habsActive(k: string): any[];
  dsc(k: string): number;
  daysIn(y: number, m: number): number;
  elapsedN(d: any): any;
  get goals(): any;
  get days(): Record<string, Day>;
}

export const M_DEF: any ={pray:5,taskRate:80};
export function mGBase(D: MetricsDeps) {return {pray:Math.min(5,D.goals.pray||M_DEF.pray),taskRate:Math.min(100,D.goals.taskRate||M_DEF.taskRate)}}
export function mPick(D: MetricsDeps, map,k) {var b=null; Object.keys(map||{}).forEach(function(x){if(x<=k&&(b===null||x>b)) b=x}); return b}
export function mGw(D: MetricsDeps, k) {var b=mPick(D, D.goals.w,D.weekStart(k||D.todayKey())); var o=Object.assign(mGBase(D),b?D.goals.w[b]:{}); o.taskRate=Math.min(100,o.taskRate); o.pray=Math.min(5,o.pray); return o}
export function mPKey(D: MetricsDeps, mode,a) {return mode==='week'?D.weekStart(a):mode==='month'?a.slice(0,7):a.slice(0,4)}
export function mNextKey(D: MetricsDeps, mode,pk) {if(mode==='week') return D.addDays(pk,7); if(mode==='month'){var y=+pk.slice(0,4),m=+pk.slice(5,7); return m===12?(y+1)+'-01':y+'-'+D.p2(m+1)} return String(+pk+1)}
export function mPeriodKeys(D: MetricsDeps, mode,a) {
  var o=[],y=+a.slice(0,4);
  if(mode==='week'){var st=D.weekStart(a); for(var i=0;i<7;i++) o.push(D.addDays(st,i)); return o}
  if(mode==='month'){var m=+a.slice(5,7)-1; for(var j=1;j<=D.daysIn(y,m);j++) o.push(y+'-'+D.p2(m+1)+'-'+D.p2(j)); return o}
  for(var mm=0;mm<12;mm++) for(var dd=1;dd<=D.daysIn(y,mm);dd++) o.push(y+'-'+D.p2(mm+1)+'-'+D.p2(dd));
  return o;
}
export function mGRes(D: MetricsDeps, mode,pk) {
  var bag=mode==='week'?D.goals.w:mode==='month'?D.goals.m:D.goals.y, b=mPick(D, bag,pk);
  if(mode==='week') return {v:Object.assign(mGBase(D),b?bag[b]:{}),explicit:!!b,own:b===pk,from:b};
  var g=mGw(D, mode==='month'?pk+'-15':pk+'-07-01'), n=mode==='month'?D.daysIn(+pk.slice(0,4),+pk.slice(5,7)-1):365;
  var d={pray:g.pray,taskRate:g.taskRate};
  return {v:Object.assign(d,b?bag[b]:{}),explicit:!!b,own:b===pk,from:b};
}
export function mHrs(D: MetricsDeps, min) {
  if(!min) return '0 س';
  if(min<60) return Math.round(min)+' د';
  var h=Math.round(min/6)/10;
  return String(h).replace(/\.0$/,'')+' س';
}
export function mNum(D: MetricsDeps, n) {return String(Math.round(n*10)/10).replace(/\.0$/,'')}
export function mDayM(D: MetricsDeps, k) {
  var d=D.days[k]; if(!d) return {tracked:false};
  var pn=D.prayN(d), hasTasks=d.tasks.length>0;
  if(!hasTasks&&!pn) return {tracked:false};
  var g=mGw(D, k), done=d.tasks.filter(function(t){return t.d}).length;
  var tasks=hasTasks?Math.min(1,(done/d.tasks.length)/(g.taskRate/100)):null;
  var pray=Math.min(1,pn/g.pray);
  var parts=[pray]; if(tasks!=null) parts.push(tasks);
  var score=parts.reduce(function(a,b){return a+b},0)/parts.length*100;
  return {tracked:true,score:score,pray:pray,tasks:tasks,done:done,total:d.tasks.length,prayN:pn};
}
export function mPrayProg(D: MetricsDeps, A,keys,g) {
  var el=D.elapsedN(keys), want=g*el;
  return {txt:A.pray+' صلاة (هدفك '+mNum(D, g)+' في اليوم)', pct:want?Math.min(100,A.pray/want*100):0};
}
export function mGlowC(D: MetricsDeps, x) {if(x.c!==undefined) return x.c; var b=null; Object.keys(D.days).forEach(function(k){var d=D.days[k]; if(d&&d.glow&&d.glow[x.id]&&(b===null||k>b)) b=k}); return b}
export function mGlowIn(D: MetricsDeps, keys) {var set={}; keys.forEach(function(k){set[k]=1}); return (D.goals.g||[]).filter(function(x){var c=mGlowC(D, x); return c&&set[c]}).sort(function(a,b){return mGlowC(D, a)<mGlowC(D, b)?-1:1})}
export function mShortD(D: MetricsDeps, k) {var d=D.parse(k); return d.getDate()+' '+D.MONTHS[d.getMonth()]}
export function mLvl(D: MetricsDeps, s) {return s>=90?'ممتاز':s>=70?'كويس':s>=50?'مقبول':'محتاج شغل'}
export function mBikeStats(D: MetricsDeps, d) {var a=(d&&d.bike)||[],km=0,mn=0,kt=0; a.forEach(function(b){km+=+b.km||0; mn+=+b.m||0; if(+b.m>0) kt+=+b.km||0}); return {km:D.r2(km),m:mn,n:a.length,kt:D.r2(kt)}}
export function mHm(D: MetricsDeps, t) {var a=String(t).split(':'),h=+a[0]; return (h%12||12)+':'+a[1]+' '+(h>=12?'م':'ص')}
export function mSpeed(D: MetricsDeps, km,mn) {return mn>0?mNum(D, km/(mn/60)):'—'}
