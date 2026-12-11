/* The numbers behind the screens: what he spent, what he prayed, the prayer times for a
   day, and the day's score. Pure calculations, moved out so they can be tested. */
import type { Day } from './types';

export interface CalcDeps {
  esc(s: any): string;
  num(x: any): string;
  r2(x: number): number;
  habsActive(k: string): any[];
  todayKey(): string;
  addDays(k: string, n: number): string;
  get days(): Record<string, Day>;
  get goals(): any;
}

export const SPC: any[][] =[['transport','مواصلات'],['tea','شاي'],['gum','لبان'],['tissue','مناديل'],['water','مياه'],['other','أخرى']];
export function calcSpName(D: CalcDeps, c){var n='أخرى'; SPC.forEach(function(x){if(x[0]===c) n=x[1]}); return n}
export function calcSpTotal(D: CalcDeps, d){var t=0; ((d&&d.expenses)||[]).forEach(function(x){t+=+x.a||0}); return D.r2(t)}
export function calcSpGroups(D: CalcDeps, ex){
  var g=[], idx={};
  ex.forEach(function(x){
    var n=(x.c==='other')?String(x.n||'').trim():'', key=x.c+'|'+n;
    if(idx[key]===undefined){idx[key]=g.length; g.push({c:x.c,n:n,items:[],t:0})}
    var o=g[idx[key]]; o.items.push(x); o.t=D.r2(o.t+(+x.a||0));
  });
  return g.map(function(o){
    var one=o.items.length===1, x0=o.items[0];
    var E='تعديل';
    function acts(x){return '<span class="mact"><button class="x" data-act="edit" data-arg="spend:'+D.esc(x.id)+'" aria-label="'+E+'">✎</button><button class="x" data-act="delspend" data-arg="'+D.esc(x.id)+'" aria-label="احذف">×</button></span>'}
    var head='<li><span class="tx">'+calcSpName(D, o.c)+(o.n?'<small>'+D.esc(o.n)+'</small>':'')+'</span><span class="meta num" style="font-size:15px;font-weight:500;color:var(--ink)">'+D.num(o.t)+' جنيه</span><span class="notetime num">'+(one?D.esc(x0.at||''):'×'+o.items.length)+'</span>'+(one?acts(x0):'')+'</li>';
    var subs=one?'':o.items.map(function(x){return '<li style="min-height:40px;padding-block:6px"><span class="tx"></span><span class="meta num" style="font-size:14px">'+D.num(+x.a||0)+' جنيه</span><span class="notetime num">'+D.esc(x.at||'')+'</span>'+acts(x)+'</li>'}).join('');
    return '<div class="card ic"><ul class="list nt sl">'+head+subs+'</ul></div>';
  }).join('');
}
export const WRD: any[][] =[['quran','ورد القرآن'],['am','أذكار الصباح'],['pm','أذكار المساء'],['sl','أذكار النوم'],['sn','السنن الرواتب'],['du','الضحى'],['wt','الوتر']];
export function calcWdN(D: CalcDeps, d){var n=0; WRD.forEach(function(w){if(d.wd&&d.wd[w[0]]) n++}); return n}
export function calcFxm(D: CalcDeps, a,b){a=a-b*Math.floor(a/b); return a<0?a+b:a}
var PT_C={};
export function calcPtimes(D: CalcDeps, k){
  if(PT_C[k]) return PT_C[k];
  var p=k.split('-'),Y=+p[0],M=+p[1],DD=+p[2],la=28.4167,lo=30.7833,R=Math.PI/180;
  var tz=-new Date(Y,M-1,DD,12).getTimezoneOffset()/60, jd=Date.UTC(Y,M-1,DD)/864e5+2440587.5-lo/360;
  function sp(t){var d=jd+t-2451545,g=calcFxm(D, 357.529+0.98560028*d,360),q=calcFxm(D, 280.459+0.98564736*d,360),L=calcFxm(D, q+1.915*Math.sin(g*R)+0.02*Math.sin(2*g*R),360),e=23.439-3.6e-7*d,ra=calcFxm(D, Math.atan2(Math.cos(e*R)*Math.sin(L*R),Math.cos(L*R))/R/15,24);return {dec:Math.asin(Math.sin(e*R)*Math.sin(L*R))/R,eq:q/15-ra}}
  function md(t){return calcFxm(D, 12-sp(t).eq,24)}
  function sa(a,t,ccw?: any){var dc=sp(t).dec,v=Math.acos((-Math.sin(a*R)-Math.sin(dc*R)*Math.sin(la*R))/(Math.cos(dc*R)*Math.cos(la*R)))/R/15;return md(t)+(ccw?-v:v)}
  function as(t){var dc=sp(t).dec;return sa(-Math.atan(1/(1+Math.tan(Math.abs(la-dc)*R)))/R,t)}
  var o=tz-lo/15;
  return PT_C[k]={fajr:sa(19.5,5/24,true)+o,dhuhr:md(.5)+o,asr:as(13/24)+o,maghrib:sa(0.833,.75)+o,isha:sa(17.5,.75)+o};
}
export function calcPf(D: CalcDeps, h){h=calcFxm(D, h+0.5/60, 24); var H=Math.floor(h),m=Math.floor((h-H)*60); return (H%12||12)+':'+(m<10?'0':'')+m+(H<12?' ص':' م')}
export function calcNextP(D: CalcDeps, k,T){
  if(k!==D.todayKey()) return '';
  var nw=new Date(), hn=nw.getHours()+nw.getMinutes()/60, nm='', t=0;
  for(var i=0;i<5;i++){if(T[PR[i][0]]>hn){nm=PR[i][1]; t=T[PR[i][0]]; break}}
  if(!nm){nm=PR[0][1]; t=calcPtimes(D, D.addDays(k,1)).fajr+24}
  var m=Math.max(0,Math.round((t-hn)*60)), x=m>=60?Math.floor(m/60)+' س '+(m%60)+' د':m+' د';
  return '<div id="nxP" class="muted num" style="font-size:13px;margin:6px 0 10px">الجاية: '+nm+' '+calcPf(D, t)+' · بعد '+x+' · توقيت مطاي</div>';
}
export function calcDsc(D: CalcDeps, k){var d=D.days[k]; if(!d) return 0; var a=[calcPrayN(D, d)/5,calcWdN(D, d)/WRD.length], hb=D.habsActive(k); if(hb.length) a.push(hb.filter(function(x){return d.hb&&d.hb[x.id]}).length/hb.length); return a.reduce(function(s,x){return s+x},0)/a.length}
export const PR: any[][] =[['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
export function calcPrayN(D: CalcDeps, d){var n=0; PR.forEach(function(p){if(d.pray&&d.pray[p[0]]) n++}); return n}
