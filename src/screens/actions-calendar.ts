/* The calendar page's buttons: moving between months, picking a day, asking for the phone's
   calendar, and saving a new appointment into it. State lives on the page; it arrives here. */
export interface CalActionDeps {
  ui: any;
  CAL: any;
  render: any;
  monthOf: any;
  todayKey: any;
  calAsk: any;
  calNative: any;
  val: any;
  gid: any;
  toast: any;
  parse: any;
  calTarget: any;
  calPickSave: any;
  evSave: any;
  key: any;
  uid: any;
  apptNotify: any;
  setTab: any;
  YawmiCal: any;
}

export function calActions(D: CalActionDeps) {
  return {
    gocal:function(){D.setTab('cal')},
    calprev:function(){D.ui.cM--; if(D.ui.cM<0){D.ui.cM=11; D.ui.cY--} D.CAL.loadedFor=''; D.CAL.add=false; D.render()},
    calnext:function(){D.ui.cM++; if(D.ui.cM>11){D.ui.cM=0; D.ui.cY++} D.CAL.loadedFor=''; D.CAL.add=false; D.render()},
    caltoday:function(){var n=new Date(); D.ui.cY=n.getFullYear(); D.ui.cM=n.getMonth(); D.ui.cSel=D.todayKey(); D.CAL.loadedFor=''; D.CAL.add=false; D.render()},
    calsel:function(a){
      D.ui.cSel=a; D.CAL.add=false;
      if(D.monthOf(a)!==D.ui.cM||+a.slice(0,4)!==D.ui.cY){D.ui.cY=+a.slice(0,4); D.ui.cM=D.monthOf(a); D.CAL.loadedFor=''}
      D.render();
    },
    calask:function(){D.calAsk()},
    calrefresh:function(){D.CAL.loadedFor=''; D.CAL.err=''; D.render()},
    caladdopen:function(){D.CAL.add=true; D.CAL.addFor=D.ui.cSel||D.todayKey(); D.render()},
    caladdclose:function(){D.CAL.add=false; D.render()},
    caldur:function(a){D.CAL.dur=+a||60; D.render()},
    calsave:function(){
      if(D.CAL.saving) return;
      if(!D.calNative()||!D.CAL.granted){D.toast('التقويم مش متاح هنا'); return}
      var t=(D.val('caT')||'').trim();
      if(!t){var e=D.gid('caT'); if(e) e.focus(); D.toast('اكتب اسم الموعد'); return}
      var dk=D.val('caD')||D.ui.cSel||D.todayKey(), tm=D.val('caS')||'09:00';
      if(!/^\d{1,2}:\d{2}$/.test(tm)){D.toast('اختار وقت صحيح'); return}
      var a=String(tm).split(':'), d=D.parse(dk);
      d.setHours(+a[0],+a[1],0,0);
      var begin=d.getTime(), end=begin+(+D.CAL.dur||60)*60000;
      var tg=D.calTarget(), calId=D.val('caC')||(tg?tg.id:'')||D.CAL.pick||D.CAL.primary||'';
      if(calId) D.calPickSave(calId);
      D.ui.calPick=false;
      D.CAL.saving=true; D.render();
      D.YawmiCal.add({title:t,begin:begin,end:end,calendarId:calId}).then(function(r){
        var pid=String((r&&r.id)||'');
        D.evSave(D.key(new Date(begin)),{id:D.uid(),t:t,s:begin,e:end,cal:calId,pid:pid,loc:''});
        D.apptNotify();
        D.CAL.saving=false; D.CAL.add=false; D.CAL.loadedFor=''; D.CAL.err='';
        D.toast('اتضاف الموعد');
        if(D.ui.tab==='cal') D.render();
      }).catch(function(){
        D.CAL.saving=false;
        D.toast('التقويم رفض الموعد — جرّب تقويم تاني');
        if(D.ui.tab==='cal') D.render();
      });
    }
  };
}
