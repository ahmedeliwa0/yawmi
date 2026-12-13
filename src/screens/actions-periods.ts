/* Moving through time on the screens: the month arrows, picking a day, the week and month and goals period arrows, the sub-tab, and the back button. */
export interface PeriodActionDeps {
  shiftAnchor: any;
  gShift: any;
  soft: any;
  swapLite: any;
  commit: any;
  goals: any;
  p2: any;
  render: any;
  setTab: any;
  swap: any;
  toast: any;
  todayKey: any;
  ui: any;
}

export function periodActions(D: PeriodActionDeps) {
  return {
  pageback:function(){D.ui.page=null; D.render(); window.scrollTo(0,0); D.swap()},
  togglestep:function(a){var p=a.split('|'), all=false; (D.goals.g||[]).forEach(function(x){if(x.id!==p[0]) return; (x.st||[]).forEach(function(y){if(y.id===p[1]) y.d=!y.d}); all=(x.st||[]).length>0&&x.st.every(function(y){return y.d})}); D.commit('goals'); if(all) D.toast('خلصت كل الخطوات. علّم الهدف إنه اتحقق.')},
  carrytog:function(){D.ui.carryOpen=!D.ui.carryOpen; D.render()},
  mstats:function(){D.ui.eMode='month'; D.ui.eAnchor=D.ui.mY+'-'+D.p2(D.ui.mM+1)+'-01'; D.ui.cs={}; D.ui.eMom=false; D.setTab('review')},
  dsub:function(a){D.ui.dsub=a; D.ui.page=null; D.render(); D.swapLite()},
  mprev:function(){D.ui.mM--; if(D.ui.mM<0){D.ui.mM=11; D.ui.mY--} D.render()},
  mnext:function(){D.ui.mM++; if(D.ui.mM>11){D.ui.mM=0; D.ui.mY++} D.render()},
  mtoday:function(){var n=new Date(); D.ui.mY=n.getFullYear(); D.ui.mM=n.getMonth(); D.render()},
  selday:function(a,el){D.ui.sel[el.getAttribute('data-wk')]=a; D.render()},
  openday:function(a){
    if(D.ui.tab==='day'||D.ui.tab==='spend'||D.ui.tab==='moments'||D.ui.tab==='fun'){
      /* already in the day tab: just switch the day in place, keep page, sub-tab and scroll position */
      D.ui.dayKey=a; D.render(); D.soft();
    } else {D.ui.dayKey=a; D.setTab('day')}
  },
  emode:function(a){D.ui.eMode=a; D.ui.cs={}; D.render(); D.swapLite()},
  eprev:function(){D.ui.eAnchor=D.shiftAnchor(D.ui.eAnchor,D.ui.eMode,-1); D.ui.cs={}; D.render()},
  enext:function(){D.ui.eAnchor=D.shiftAnchor(D.ui.eAnchor,D.ui.eMode,1); D.ui.cs={}; D.render()},
  enow:function(){D.ui.eAnchor=D.todayKey(); D.ui.cs={}; D.render()},
  gmode:function(a){D.ui.gMode=a; D.render(); D.swapLite()},
  gprev:function(){D.ui.gAnchor=D.gShift(D.ui.gAnchor,D.ui.gMode,-1); D.render()},
  gnext:function(){D.ui.gAnchor=D.gShift(D.ui.gAnchor,D.ui.gMode,1); D.render()},
  gnow:function(){D.ui.gAnchor=D.todayKey(); D.render()}
  };
}
