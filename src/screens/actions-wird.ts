/* The wird: opening the sheet, cancelling it, and saving. */
export interface WirdActionDeps {
  commit: any;
  goals: any;
  render: any;
  toast: any;
  todayKey: any;
  ui: any;
  val: any;
  weekStart: any;
}

export function wirdActions(D: WirdActionDeps) {
  return {
  wropen:function(){D.ui.wrOpen=true; D.ui.wrW=undefined; D.ui.wrN=undefined; D.render()},
  wrcancel:function(){D.ui.wrOpen=false; D.ui.wrW=D.ui.wrN=undefined; D.render()},
  wrsave:function(){var w=D.val('wrW').trim().slice(0,400), n=D.val('wrN').trim().slice(0,400); if(!w&&!n){D.toast('اكتب أي حاجة الأول'); return} D.goals.wr=D.goals.wr||{}; var ws=D.weekStart(D.todayKey()); D.goals.wr[ws]={w:w,n:n,t:Date.now()}; var ks=Object.keys(D.goals.wr).sort(); while(ks.length>60) delete D.goals.wr[ks.shift()]; D.ui.wrOpen=false; D.ui.wrW=D.ui.wrN=undefined; D.commit('goals'); D.toast('اتحفظت مراجعة الأسبوع')},
  };
}
