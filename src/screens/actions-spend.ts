/* The spend page's buttons: the category filter, logging an expense, setting the day's cash, and deleting one. */
export interface SpendActionDeps {
  commit: any;
  editDay: any;
  gid: any;
  num: any;
  numval: any;
  p2: any;
  r2: any;
  render: any;
  toast: any;
  ui: any;
  uid: any;
  undoDay: any;
  val: any;
}

export function spendActions(D: SpendActionDeps) {
  return {
  spcat:function(a){D.ui.spCat=a; D.render()},
  addspend:function(){
    var v=D.numval('spAmt'); if(v>100000){D.toast('المبلغ كبير أوي، الحد الأقصى 100000 جنيه'); return}
    if(!(v>0)){var el=D.gid('spAmt'); if(el) el.focus(); D.toast('اكتب المبلغ'); return}
    var cat=D.ui.spCat||'transport', n=new Date(), note=(cat==='other')?D.val('spNote').trim():'', d=D.editDay(D.ui.dayKey);
    if(!d.expenses) d.expenses=[];
    d.expenses.push({id:D.uid(),c:cat,a:D.r2(Math.min(v,1000000)),n:note,at:D.p2(n.getHours())+':'+D.p2(n.getMinutes())});
    ['spAmt','spNote'].forEach(function(i){var e=D.gid(i); if(e) e.value=''});
    D.commit(D.ui.dayKey); 
  },
  setcash:function(){
    var el=D.gid('spCash'), raw=el?el.value.trim():'', d=D.editDay(D.ui.dayKey);
    if(raw===''){d.cash=null; D.commit(D.ui.dayKey);  return}
    var v=D.numval('spCash'); if(!(v>=0)||v>1000000){D.toast('اكتب مبلغ صح'); return}
    d.cash=D.r2(v); D.commit(D.ui.dayKey); 
  },
  delspend:function(a){var k=D.ui.dayKey, d=D.editDay(k), sn=JSON.stringify(d); d.expenses=(d.expenses||[]).filter(function(x){return x.id!==a}); D.commit(k); D.undoDay(k,sn)},
  };
}
