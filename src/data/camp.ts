/* The camp and the accumulated tasks: how far into a camp he is, how its goals are doing,
   and which tasks from earlier days are still open. */
import type { Day } from './types';

export interface CampDeps {
  todayKey(): string;
  addDays(k: string, n: number): string;
  parse(k: string): any;
  get days(): Record<string, Day>;
  get goals(): any;
  campStats(keys: string[]): any;
  agg(keys: string[]): any;
  avgA(nums: number[]): number;
}

export const EVT: any[][] =[['sleep','نوم'],['wake','صحيت'],['eat','أكل'],['water','مية'],['work','شغل'],['study','مذاكرة'],['gym','رياضة'],['read','قراءة'],['rest','راحة'],['out','خروج']];
export function campEnd(D: CampDeps, c){return D.addDays(c.s,(+c.d||1)-1)}
export function cgIn(D: CampDeps, k){var ci=campInfo(D); return !!(ci&&k>=ci.c.s&&k<=campEnd(D, ci.c))}
export function campGStat(D: CampDeps, c,g){var st=(g.s&&g.s>c.s)?g.s:c.s, en=campEnd(D, c), tk=D.todayKey(), n=0, t=0; if(en>tk) en=tk; for(var k=st;k<=en;k=D.addDays(k,1)){n++; if(D.days[k]&&D.days[k].cg&&D.days[k].cg[g.id]) t++} return {n:n,t:t}}
export function campProg(D: CampDeps, c){var g=(c&&c.gs)||[]; if(g.length){var n=0,t=0; g.forEach(function(x){var q=campGStat(D, c,x); n+=q.n; t+=q.t}); return n?Math.round(t/n*100):0} return Math.max(0,Math.min(100,+(c&&c.p)||0))}
export function campKeysFor(D: CampDeps, s,len){var a=[]; for(var i=0;i<len;i++) a.push(D.addDays(s,i)); return a}
export function campSum(D: CampDeps, c,len){
  var ks=campKeysFor(D, c.s,len), S=D.campStats(ks), A=D.agg(ks), tr=0, best=null, worst=null;
  A.per.forEach(function(p){ if(p.m.tracked){tr++; if(!best||p.m.score>best.sc) best={k:p.k,sc:p.m.score}; if(!worst||p.m.score<worst.sc) worst={k:p.k,sc:p.m.score}} });
  var g=(c.gs||[]).map(function(x){var q=campGStat(D, c,x); return {t:x.t,x:q.t,n:q.n}});
  return {tr:tr,avg:A.avg==null?null:Math.round(A.avg),done:A.done,total:A.total,pray:A.pray,spend:A.spend,bikeKm:A.bikeKm,e:D.avgA(S.e),m:D.avgA(S.m),f:D.avgA(S.f),hp:S.hp,ev:S.ev,gp:campProg(D, c),g:g,best:best&&best.k,worst:worst&&worst.k};
}
export function campSumLine(D: CampDeps, z,len){
  if(!z) return '';
  var a=['مسجّل '+z.tr+' من '+len+' يوم']; if(z.avg!=null) a.push('درجة اليوم '+z.avg+'%'); if(z.g&&z.g.length) a.push('أهداف '+z.gp+'%'); if(z.total) a.push('مهام '+z.done+'/'+z.total); a.push('صلوات '+(z.pray||0)); if(z.e!=null) a.push('طاقة '+z.e); if(z.m!=null) a.push('مزاج '+z.m); if(z.f!=null) a.push('تركيز '+z.f); if(z.hp!=null) a.push('عادات '+z.hp+'%');
  return a.join(' · ');
}
export function campInfo(D: CampDeps){var c=D.goals.camp; if(!c||!c.s||!(+c.d>0)) return null; var n=Math.round((D.parse(D.todayKey())-D.parse(c.s))/864e5)+1; n=Math.max(1,n); return {c:c,n:n,left:Math.max(0,+c.d-n)}}
export function carryList(D: CampDeps){var tk=D.todayKey(),out=[]; Object.keys(D.days).sort().forEach(function(k){ if(k>=tk) return; ((D.days[k]&&D.days[k].tasks)||[]).forEach(function(t){ if(!t.d&&!t.mv) out.push({k:k,t:t}) }) }); return out}
export function evName(D: CampDeps, c){for(var i=0;i<EVT.length;i++) if(EVT[i][0]===c) return EVT[i][1]; return c}
export function hl(D: CampDeps, h){return (h%12||12)+' '+(h>=12?'م':'ص')}

/* ---------- accumulated tasks / where am I ---------- */
