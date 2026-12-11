/* The where-am-I screen: the last week's score, the month, the tasks that piled up, the camp,
   and the goals that have been standing still. */

export interface WhereDeps {
  todayKey(): string;
  addDays(k: string, n: number): string;
  agg(keys: string[]): any;
  carryList(): any[];
  campInfo(): any;
  goals: any;
  glowC(x: any): boolean;
  parse(k: string): Date;
  elapsedN(keys: string[]): number;
  esc(s: any): string;
}

export function where(P: WhereDeps) {
function whereView(){
  var tk=P.todayKey(), K=function(n,off){var a=[]; for(var i=0;i<n;i++) a.push(P.addDays(tk,-(i+off))); return a};
  var a7=P.agg(K(7,0)), p7=P.agg(K(7,7)), a30=P.agg(K(30,0));
  var dd=(a7.avg!=null&&p7.avg!=null)?Math.round(a7.avg-p7.avg):null;
  var row=function(l,v?,act?){return (act?'<button class="row" data-act="'+act+'" style="width:100%;background:none;border:0;border-top:1px solid var(--line);color:inherit;font:inherit;text-align:inherit;justify-content:space-between;padding:9px 0;cursor:pointer">':'<div class="row" style="justify-content:space-between;padding:9px 0;border-top:1px solid var(--line)">')+'<span class="muted">'+l+'</span><b class="num">'+v+(act?' ‹':'')+'</b>'+(act?'</button>':'</div>')};
  var cl=P.carryList().length, ci=P.campInfo(), st=null, sa=0;
  (P.goals.g||[]).forEach(function(x){ if(P.glowC(x)) return; var a=Math.round((P.parse(tk)-P.parse(x.lt||x.s||tk))/864e5); if(a>=7&&a>sa){sa=a; st=x} });
  var stN=(P.goals.g||[]).filter(function(x){return !P.glowC(x)&&Math.round((P.parse(tk)-P.parse(x.lt||x.s||tk))/864e5)>=7}).length;
  return '<div class="pg" style="--pc:var(--task)"><div class="card"><h2>أنا فين دلوقتي</h2><div class="score-head"><div class="big num">'+(a7.avg==null?'—':Math.round(a7.avg))+'<small>%</small></div><div><div class="muted" style="font-size:13px">متوسط درجة اليوم (مهام + صلاة) · آخر 7 أيام</div>'+
    (dd==null?'':'<div class="delta '+(dd>=0?'up':'down')+' num">'+(dd===0?'زي الأسبوع اللي قبله':(dd>0?'▲ أحسن بـ '+dd+' نقطة':'▼ أقل بـ '+Math.abs(dd)+' نقطة')+' من الأسبوع اللي قبله')+'</div>')+'</div></div>'+
    row('درجة آخر 30 يوم',(a30.avg==null?'—':Math.round(a30.avg)+'%')+' · '+a30.tracked+' من 30 مسجل')+
    row('المهام (آخر 7 أيام)',a7.done+' من '+a7.total)+
    row('الصلوات (آخر 7 أيام)',a7.pray+' من '+((P.elapsedN(K(7,0))||7)*5))+
    row('مهام متراكمة',cl,'gocarry')+
    (ci?row('المعسكر','يوم '+Math.min(ci.n,ci.c.d)+' من '+ci.c.d,'gocamp'):'')+
    row('أهداف واقفة من 7+ أيام',stN,'goglow')+
    (st?'<div class="muted" style="font-size:13px;margin-top:6px">أقدمهم: '+P.esc(st.t)+' · من '+sa+' يوم'+(st.nx?' · الجاية: '+P.esc(st.nx):'')+'</div>':'')+
    '</div></div>';
}
  return { whereView };
}
