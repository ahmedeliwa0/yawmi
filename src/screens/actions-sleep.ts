/* The sleep marker and the day's logged events: going to sleep, waking up, logging and deleting an event, and saving the review line. */
export interface SleepActionDeps {
  commit: any;
  editDay: any;
  openSleep: any;
  parse: any;
  toast: any;
  todayKey: any;
  ui: any;
  uid: any;
  undoDay: any;
  val: any;
}

export function sleepActions(D: SleepActionDeps) {
  return {
  sleepgo:function(){if(D.openSleep()){D.toast('انت نايم بالفعل'); return} var k=D.todayKey(), d=D.editDay(k), sn=JSON.stringify(d); if(!d.ev) d.ev=[]; d.ev.push({id:D.uid(),k:'sleep',at:Date.now()}); D.commit(k); D.undoDay(k,sn)},
  wakeup:function(){var o=D.openSleep(); if(!o){D.toast('مفيش نوم متسجل'); return} var k=D.todayKey(), d=D.editDay(k), sn=JSON.stringify(d), n=Date.now(); if(!d.ev) d.ev=[]; d.ev.push({id:D.uid(),k:'wake',at:n,dur:Math.max(0,n-o.e.at-36e5)}); D.commit(k); D.undoDay(k,sn)},
  evlog:function(a){var k=D.ui.dayKey, d=D.editDay(k), sn=JSON.stringify(d); if(!d.ev) d.ev=[]; var t=D.parse(k), n=new Date(); t.setHours(n.getHours(),n.getMinutes(),0,0); d.ev.push({id:D.uid(),k:a,at:t.getTime()}); D.commit(k); D.undoDay(k,sn)},
  evdel:function(a){var k=D.ui.dayKey, d=D.editDay(k), sn=JSON.stringify(d); d.ev=(d.ev||[]).filter(function(x){return x.id!==a}); D.commit(k); D.undoDay(k,sn)},
  rvsave:function(){var k=D.ui.dayKey, d=D.editDay(k); if(!d.rv) d.rv={}; d.rv.l=D.val('rvL'+k.replace(/-/g,'')).trim(); D.commit(k); D.toast('اتحفظت المراجعة')},
  };
}
