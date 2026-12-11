/* The edit sheet's buttons and the page it opens: editing or deleting the thing he tapped, saving, cancelling, and jumping to a day, the study page or the goals page. */
export interface SheetActionDeps {
  commit: any;
  edClose: any;
  edOpen: any;
  edState: any;
  editDay: any;
  goals: any;
  num: any;
  numval: any;
  r2: any;
  render: any;
  setTab: any;
  swap: any;
  toast: any;
  todayKey: any;
  ui: any;
  uid: any;
  undoDay: any;
  val: any;
}

export function sheetActions(D: SheetActionDeps) {
  return {
  edit:function(a){var i=String(a).indexOf(':'); if(i>0) D.edOpen(a.slice(0,i),a.slice(i+1))},
  eddel:function(){
    if(!D.edState()||D.edState().kind!=='task') return;
    var dk=D.edState().day, d=D.editDay(dk); if(!d) return;
    if(!confirm('تحذف المهمة دي؟')) return;
    var sn=JSON.stringify(d);
    d.tasks=(d.tasks||[]).filter(function(x){return x.id!==D.edState().id});
    D.edClose(); D.commit(dk); D.undoDay(dk,sn);
  },
  sjump:function(a){ if(!a) return; D.ui.dayKey=a; D.setTab('day') },
  sgstudy:function(){ D.setTab('study') },
  sggoals:function(){ D.setTab('goals') },
  edstop:function(){},
  edcancel:function(){D.edClose()},
  edsave:function(){
    if(!D.edState()) return;
    var dk=D.edState().day, d=D.editDay(dk), k=D.edState().kind, id=D.edState().id;
    function f(a){return (a||[]).filter(function(x){return x.id===id})[0]}
    if(k==='task'||k==='note'||k==='glow'){
      var it=f(k==='task'?d.tasks:k==='glow'?(D.goals.g||[]):d.notes), t=D.val('edTx').trim(); if(!t){D.toast('اكتب النص'); return}
      if(it){it.t=t; if(k==='task'||k==='glow') it.r=D.val('edRm')||null; if(k==='glow'){var ls=D.val('edLs').trim(); if(ls!==(it.ls||'')) it.lt=D.todayKey(); it.ls=ls; it.nx=D.val('edNx').trim(); it.hz=D.val('edHz')||''; it.dl=D.val('edDl')||null; var old=it.st||[], ln=D.val('edSt').split('\n').map(function(z){return z.trim().slice(0,80)}).filter(Boolean).slice(0,12); it.st=ln.map(function(z){var o=old.filter(function(y){return y.t===z})[0]; return o?o:{id:D.uid(),t:z,d:false}})}}
    }else if(k==='spend'){
      var sp=f(d.expenses), v=D.numval('edAmt');
      if(v>100000){D.toast('المبلغ كبير أوي، الحد الأقصى 100000 جنيه'); return}
      if(!(v>0)){D.toast('اكتب المبلغ'); return}
      if(sp){sp.c=D.val('edCat')||sp.c; sp.a=D.r2(v); sp.n=(sp.c==='other')?D.val('edNote').trim():''}
    }else if(k==='bike'){
      var b=f(d.bike), km=D.numval('edKm'), hh=D.numval('edH')||0, mn=D.numval('edM')||0, tot=Math.round(hh*60+mn);
      var bad=rideCheck(km,tot); if(bad){D.toast(bad); return}
      if(!(km>0)){D.toast('اكتب المسافة بالكيلو'); return}
      if(b){b.km=D.r2(Math.min(km,1000)); if(tot!==(b.m||0)){b.s=null; b.e=null} b.m=Math.max(0,Math.min(tot,1440))}
    }
    D.edClose(); D.commit(k==='glow'?'goals':dk); 
  },
  emback:function(){D.ui.eMom=false; D.ui.momBig=null; D.render(); window.scrollTo(0,0); D.swap()},
  openpage:function(a){D.ui.page=a; D.render(); window.scrollTo(0,0); D.swap()},
  };
}
