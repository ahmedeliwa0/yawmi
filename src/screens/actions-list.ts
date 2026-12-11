/* The day's list actions: adding, starting, ticking and deleting a task, moving the day's carried tasks forward, notes, the wird and prayer toggles, and glow-up goals. */
export interface ListActionDeps {
  addDays: any;
  carryMove: any;
  commit: any;
  editDay: any;
  gid: any;
  glowC: any;
  goals: any;
  p2: any;
  toast: any;
  todayKey: any;
  ui: any;
  uid: any;
  undoDay: any;
  val: any;
  days: any;
}

export function listActions(D: ListActionDeps) {
  return {
  delglow:function(a){var sn=JSON.stringify(D.goals.g||[]); D.goals.g=(D.goals.g||[]).filter(function(x){return x.id!==a}); D.commit('goals'); D.toast('اتحذف',function(){D.goals.g=JSON.parse(sn); D.commit('goals')})},
  toggleglow:function(a){(D.goals.g||[]).forEach(function(x){if(x.id!==a) return; x.c=D.glowC(x)?null:D.todayKey()}); D.commit('goals'); 0},
  addtask:function(){
    var t=D.val('tkTx').trim(); if(!t){D.gid('tkTx').focus(); return}
    var rm=D.val('tkRm'); D.editDay(D.ui.dayKey).tasks.push({id:D.uid(),t:t,k:'other',d:false,c:Date.now(),r:rm||null}); var rme=D.gid('tkRm'); if(rme) rme.value='';
    (function(e){e.value=''; e.style.height=''})(D.gid('tkTx')); D.commit(D.ui.dayKey);  var el=D.gid('tkTx'); if(el) el.focus();
  },
  starttask:function(a){D.editDay(D.ui.dayKey).tasks.forEach(function(t){if(t.id!==a) return;
    if(t.a&&!t.d){t.a=null; t.z=null} else if(!t.a){t.a=Date.now(); t.z=null; t.d=false}
  }); D.commit(D.ui.dayKey)},
  toggletask:function(a){D.editDay(D.ui.dayKey).tasks.forEach(function(t){if(t.id!==a) return;
    if(t.d){t.d=false; t.z=null} else {t.d=true; if(!t.z) t.z=Date.now()}
  }); D.commit(D.ui.dayKey)},
  deltask:function(a){var k=D.ui.dayKey, d=D.editDay(k), sn=JSON.stringify(d); d.tasks=d.tasks.filter(function(x){return x.id!==a}); D.commit(k); D.undoDay(k,sn)},
  carry:function(){var yk=D.addDays(D.ui.dayKey,-1); D.carryMove(yk,null,D.ui.dayKey); D.commit(yk); D.commit(D.ui.dayKey)},
  ctoggle:function(a){var p=a.split('|'); D.editDay(p[0]).tasks.forEach(function(t){if(t.id===p[1]){t.d=true; if(!t.z) t.z=Date.now()}}); D.commit(p[0])},
  cmv:function(a){var p=a.split('|'); D.carryMove(p[0],p[1]); D.commit(p[0]); D.commit(D.todayKey())},
  cdel:function(a){var p=a.split('|'),d=D.editDay(p[0]),sn=JSON.stringify(d); d.tasks=d.tasks.filter(function(x){return x.id!==p[1]}); D.commit(p[0]); D.undoDay(p[0],sn)},
  cmvall:function(){var tk=D.todayKey(); Object.keys(D.days).forEach(function(k){if(k<tk&&D.carryMove(k)) D.commit(k)}); D.commit(tk)},
  addnote:function(){
    var t=D.val('ntTx').trim(); if(!t){D.gid('ntTx').focus(); return}
    var n=new Date();
    D.editDay(D.ui.dayKey).notes.push({id:D.uid(),at:D.p2(n.getHours())+':'+D.p2(n.getMinutes()),t:t});
    (function(e){e.value=''; e.style.height=''})(D.gid('ntTx')); D.commit(D.ui.dayKey); 
  },
  delnote:function(a){var k=D.ui.dayKey, d=D.editDay(k), sn=JSON.stringify(d); d.notes=d.notes.filter(function(x){return x.id!==a}); D.commit(k); D.undoDay(k,sn)},
  togglewd:function(a){var d=D.editDay(D.ui.dayKey); if(!d.wd) d.wd={}; d.wd[a]=!d.wd[a]; D.commit(D.ui.dayKey)},
  togglepray:function(a){var d=D.editDay(D.ui.dayKey); if(!d.pray) d.pray={}; d.pray[a]=!d.pray[a]; D.commit(D.ui.dayKey)},
  };
}
