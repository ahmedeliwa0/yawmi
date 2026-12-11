/* Camp and abstention actions: start/end a camp, camp goals, habit frequency.
   Each edits goals or the open day and commits it. */
export interface CampActionDeps {
  campInfo: any;
  campProg: any;
  campSum: any;
  cmSave: any;
  commit: any;
  days: any;
  dr: any;
  gid: any;
  goals: any;
  habLv: any;
  hfCap: any;
  numval: any;
  queue: any;
  render: any;
  toast: any;
  todayKey: any;
  ui: any;
  uid: any;
  val: any;
  gs: any;
}

export function campActions(P: CampActionDeps): Record<string, (a?: any) => void> {
  return {
  addhab:function(){var t=P.val('hbTx').trim(); if(!t){var e=P.gid('hbTx'); if(e) e.focus(); return} P.goals.habs=P.goals.habs||[]; P.goals.habs.push({id:P.uid(),t:t}); P.commit('goals'); var e2=P.gid('hbTx'); if(e2) e2.focus()},
  hfset:function(a){P.hfCap(); var q=a.split(':'); if(q[0]==='perm') P.ui.hf.perm=(q[1]==='1'); else if(q[0]==='lv'){P.ui.hf.lv=(q[1]==='1'); if(P.ui.hf.lv&&!(P.ui.hf.lvs||[]).length) P.ui.hf.lvs=[{n:'',d:7},{n:'',d:14}]} else if(q[0]==='q') P.ui.hf.q=(q[1]==='1'); else if(q[0]==='n') P.ui.hf.n=+q[1]; P.render()},
  hfaddlv:function(){P.hfCap(); P.ui.hf.lvs=P.ui.hf.lvs||[]; if(P.ui.hf.lvs.length<6) P.ui.hf.lvs.push({n:'',d:14}); P.render()},
  hfdellv:function(a){P.hfCap(); P.ui.hf.lvs.splice(+a,1); P.render()},
  hfcancel:function(){P.ui.hedit=null; P.ui.hf=null; P.render()},
  hfedit:function(a){var x=(P.goals.habs||[]).filter(function(h){return h.id===a})[0]; if(!x) return; P.ui.hedit=a; P.ui.hf={q:!!x.q,perm:!!x.perm||!x.n,n:x.n||30,lv:!!(x.lv&&x.lv.length),t:x.t,r:x.r||'',lvs:P.habLv(x).map(function(l){return {n:l.n,d:l.d}})}; P.render(); window.scrollTo(0,0)},
  hfsave:function(){
    P.hfCap(); var f=P.ui.hf, t=(f.t||'').trim(); if(!t){var e=P.gid('hbTx'); if(e) e.focus(); P.toast(f.q?'اكتب اسم العادة اللي هتبطلها':'اكتب اسم العادة'); return}
    var lv=null; if(f.lv){lv=(f.lvs||[]).filter(function(l){return String(l.n||'').trim()}).map(function(l){return {n:String(l.n).trim(),d:Math.max(1,Math.min(3650,+l.d||14))}}).slice(0,6); if(lv.length<2){P.toast('اكتب مستويين على الأقل'); return}}
        var n=Math.max(1,Math.min(3650,Math.round(+f.n)||30)); P.goals.habs=P.goals.habs||[];
    if(P.ui.hedit){P.goals.habs.forEach(function(x){if(x.id===P.ui.hedit){x.t=t; if(f.q) x.q=1; else delete x.q; x.perm=!!f.perm; if(f.r) x.r=f.r; else delete x.r; if(f.perm){delete x.n}else{x.n=n; x.s=x.s||P.todayKey()} if(lv) x.lv=lv; else delete x.lv}})}
    else{var o: any = {id:P.uid(),t:t,perm:!!f.perm,s:P.todayKey()}; if(f.q) o.q=1; if(f.r) o.r=f.r; if(!f.perm) o.n=n; if(lv) o.lv=lv; P.goals.habs.push(o)}
    P.ui.hedit=null; P.ui.hf=null; P.commit('goals'); P.toast('اتحفظت')
  },
  delhab:function(a){var sn=JSON.stringify(P.goals.habs||[]), sd={}; Object.keys(P.days).forEach(function(k){var d=P.days[k]; if(d&&d.hb&&d.hb[a]!==undefined){sd[k]=d.hb[a]; delete d.hb[a]; d.u=Date.now(); P.queue(k)}}); P.goals.habs=(P.goals.habs||[]).filter(function(x){return x.id!==a}); P.commit('goals'); P.toast('',function(){P.goals.habs=JSON.parse(sn); Object.keys(sd).forEach(function(k){if(P.days[k]){P.days[k].hb[a]=sd[k]; P.days[k].u=Date.now(); P.queue(k)}}); P.commit('goals')})},
  campstart:function(){var dd=Math.round(P.numval('cmD')); if(!(dd>0)){P.toast('اكتب عدد الأيام'); return} P.goals.camp={n:P.val('cmN').trim(),s:P.todayKey(),d:Math.min(dd,3650),t:P.val('cmT').trim(),p:0,r:P.val('cmR')||null,gs:P.dr().gs.concat([P.val('cmGn0')]).map(function(x){return x.trim()}).filter(Boolean).slice(0,30).map(function(x){return {id:P.uid(),t:x,s:P.todayKey()}})}; P.ui.cmDraft=null; P.commit('goals')},
  campp:function(a){if(!P.goals.camp) return; P.goals.camp.p=Math.max(0,Math.min(100,(+P.goals.camp.p||0)+(+a))); P.commit('goals')},
  campend:function(){var c=P.goals.camp; if(!c) return; var ci=P.campInfo(), len=ci?Math.min(ci.n,+c.d):0, sn=JSON.stringify(c), hl=(P.goals.camps||[]).length; P.goals.camps=(P.goals.camps||[]).concat([{n:c.n,s:c.s,e:P.todayKey(),d:c.d,len:len,t:c.t,p:P.campProg(c),z:P.campSum(c,len)}]); P.goals.camp=null; P.commit('goals'); P.toast('',function(){P.goals.camp=JSON.parse(sn); P.goals.camps=(P.goals.camps||[]).slice(0,hl); P.commit('goals')})},
  cmgadd:function(){var D=P.dr(); P.cmSave(); var t=P.val('cmGn0').trim(); if(t&&P.gs.length<30) P.gs.push(t); P.render(); setTimeout(function(){var e=P.gid('cmGn0'); if(e) e.focus()},30)},
  cmgdel:function(a){P.cmSave(); P.dr().gs.splice(+a,1); P.render()},
  campgadd:function(){var el=P.gid('cmGn'), t=((el&&el.value)||'').trim(); if(!t||!P.goals.camp) return; (P.goals.camp.gs=P.goals.camp.gs||[]).push({id:P.uid(),t:t,s:P.todayKey()}); P.commit('goals')},
  campgx:function(a){if(!P.goals.camp) return; P.goals.camp.gs=(P.goals.camp.gs||[]).filter(function(x){return x.id!==a}); P.commit('goals')},
  delcamp:function(a){var i=+a, sn=JSON.stringify(P.goals.camps||[]); P.goals.camps=(P.goals.camps||[]).filter(function(_,j){return j!==i}); P.commit('goals'); P.toast('',function(){P.goals.camps=JSON.parse(sn); P.commit('goals')})},
  };
}
