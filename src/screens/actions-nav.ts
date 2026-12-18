/* Moving around: the tabs, the day arrows, the home-screen cards' landing pages, and the share panel. */
export interface NavActionDeps {
  A_: any;
  SHARE_ON: any;
  SHARE_SEC: any;
  addDays: any;
  gid: any;
  render: any;
  setTab: any;
  shareClose: any;
  shareDraw: any;
  shareGo: any;
  shareOpen: any;
  todayKey: any;
  ui: any;
  weekStart: any;
}

export function navActions(D: NavActionDeps) {
  return {
  tab:function(a){D.setTab(a)},
  tkmenu:function(a){D.ui.tkMenu=(D.ui.tkMenu===a)?null:a; D.render()},
  emetric:function(a){D.ui.eMetric=a; D.render()},
  menu:function(){var m=D.gid('menuP'),b=D.gid('menuB'); m.hidden=!m.hidden; b.setAttribute('aria-expanded',String(!m.hidden))},
  dprev:function(){D.ui.dayKey=D.addDays(D.ui.dayKey,-1); D.render()},
  dnext:function(){D.ui.dayKey=D.addDays(D.ui.dayKey,1); D.render()},
  dtoday:function(){D.ui.dayKey=D.todayKey(); D.render()},
  gospend:function(){D.ui.dayKey=D.todayKey(); D.setTab('spend')},
  gofun:function(){D.ui.dayKey=D.todayKey(); D.setTab('fun')},
  /* a home-screen card was tapped: land on the page it belongs to */
  wgo:function(a){
    if(a==='tasks'){D.ui.dayKey=D.todayKey(); D.setTab('day'); D.A_.openpage('tasks'); return 'tasks'}
    if(a==='pray'){D.ui.dayKey=D.todayKey(); D.ui.dsub='pray'; D.ui.page=null; D.setTab('day'); return 'pray'}
    if(a==='cal'){D.setTab('cal'); return 'cal'}
    if(a==='fun'){D.A_.gofun(); return 'fun'}
    if(a==='week'){D.ui.eMode='week'; D.ui.eAnchor=D.weekStart(D.todayKey()); D.ui.eMom=false; D.ui.cs={}; D.setTab('review'); return 'week'}
    return ''
  },
  gomoments:function(){D.setTab('moments')},
  /* مذاكرة: تطبيق الدراسة المنفصل. جوه الغلاف بيفتح في نفس الشاشة (والرجوع بيرجع للإدارة)،
     وبره الغلاف بيفتح في تاب جديد عشان الإدارة يفضل مفتوح. */
  gostudy:function(){
    /* جوه الأبك صفحة مذاكرة بقت جوه التطبيق نفسه (assets/study) فبتفتح من غير نت؛
       في المتصفح لسه على الموقع. */
    var C0=(window as any).Capacitor;
    var nat=!!(C0&&C0.isNativePlatform&&C0.isNativePlatform());
    var u=nat?((window as any).YawmiStudyLocal||'https://appassets.androidplatform.net/assets/study/index.html')
             :location.origin+'/Study-preview/';
    /* جوه التطبيق: الغلاف بيفتحها في نافذة جوه الإدارة (الرجوع بيرجع للإدارة زي أي شاشة) */
    var S=(window as any).YawmiShell;
    if(S&&S.openStudy){ try{ S.openStudy({url:u}); return }catch(e){} }
    var C=(window as any).Capacitor;
    if(C&&C.isNativePlatform&&C.isNativePlatform()){ location.href=u; return }
    window.open(u,'_blank','noopener');
  },
  shareopen:function(){D.shareOpen()},
  shareclose:function(){D.shareClose()},
  sharetog:function(a){D.SHARE_ON[a]=!D.SHARE_ON[a]; D.shareDraw()},
  shareall:function(){var on=!D.SHARE_SEC.every(function(x){return D.SHARE_ON[x[0]]}); D.SHARE_SEC.forEach(function(x){D.SHARE_ON[x[0]]=on}); D.shareDraw()},
  sharego:function(){D.shareGo()},
  gocarry:function(){D.ui.dsub='carry'; D.setTab('day')},
  goglow:function(){D.setTab('goals')},
  gocamp:function(){D.setTab('camp')},
  };
}
