/* The appointment sheet's buttons: opening an appointment, changing its length, saving the edit back to الإدارة and the phone's calendar, and deleting it. */
export interface CalEvActionDeps {
  evMarkDel: any;
  apptNotify: any;
  calEvClose: any;
  calEvOpen: any;
  calEvUI: any;
  evDrop: any;
  evSave: any;
  key: any;
  parse: any;
  render: any;
  toast: any;
  ui: any;
  val: any;
  CAL: any;
  days: any;
}

export function calEvActions(D: CalEvActionDeps) {
  return {
  calpick:function(a){D.ui.calPick=(String(a)!=='0'); D.render()},
  calev:function(a){D.calEvOpen(a)},
  calstop:function(){},
  calevcancel:function(){D.calEvClose()},
  calevdur:function(a){
    if(!D.calEvUI) return;
    var cur=D.calEvUI;
    /* the sheet is rebuilt from the same four parts it was opened with, so a length change
       keeps the الإدارة record (and the day it lives on) attached to the appointment */
    D.calEvOpen(String(cur.eventId||'')+'|'+(+cur.begin)+'|'+String(cur.recId||'')+'|'+String(cur.day||''),+a||60);
  },
  calevsave:function(){
    if(!D.calEvUI) return;
    var t=(D.val('ceT')||'').trim(); if(!t){D.toast('اكتب اسم الموعد'); return}
    var cur=D.calEvUI, recId=cur.recId, eventId=cur.eventId;
    var beg=+cur.begin, dk=cur.day||D.key(new Date(beg)), end=beg+(+cur.dur||60)*60000;
    if(!cur.allDay){
      var dkv=D.val('ceD')||D.key(new Date(beg)), tm=D.val('ceS')||'09:00';
      if(!/^\d{1,2}:\d{2}$/.test(tm)){D.toast('اختار وقت صحيح'); return}
      var a=String(tm).split(':'), d=D.parse(dkv);
      d.setHours(+a[0],+a[1],0,0);
      beg=d.getTime(); end=beg+(+cur.dur||60)*60000; dk=dkv;
    }
    if(recId){
      var old=null;
      Object.keys(D.days).forEach(function(k){ ((D.days[k]&&D.days[k].evs)||[]).forEach(function(x){ if(x.id===recId) old=k }) });
      if(old&&old!==dk) D.evDrop(old,recId);
      D.evSave(dk,{id:recId,t:t,s:beg,e:end,cal:cur.cal||'',pid:eventId||'',loc:cur.loc||'',w:eventId?'app':'web'});
      D.apptNotify();
    }
    var done=function(msg){ D.calEvClose(); D.CAL.loadedFor=''; D.toast(msg); if(D.ui.tab==='cal') D.render() };
    if(eventId){
      window.YawmiCal.update({eventId:eventId,title:t,begin:cur.allDay?null:beg,end:cur.allDay?null:end})
        .then(function(){ done('اتعدل الموعد') })
        .catch(function(){ if(recId) done('اتحفظ في الإدارة، وتقويم الفون رفض التعديل'); else D.toast('التقويم رفض التعديل') });
    }else done('اتعدل الموعد');
  },
  calevdel:function(){
    if(!D.calEvUI) return;
    if(!confirm('تحذف الموعد ده؟')) return;
    var cur=D.calEvUI, recId=cur.recId, eventId=cur.eventId, dk=cur.day;
    var done=function(msg){ D.calEvClose(); D.CAL.loadedFor=''; D.toast(msg); if(D.ui.tab==='cal') D.render() };
    if(eventId){
      window.YawmiCal.del({eventId:eventId})
        .then(function(){ if(recId) D.evDrop(dk,recId); done('اتحذف الموعد') })
        .catch(function(){
          if(recId){ D.evMarkDel(dk,recId); done('اتشال من الإدارة، وتقويم الفون رفض الحذف') }
          else D.toast('التقويم رفض الحذف');
        });
    }else{
      if(recId) D.evMarkDel(dk,recId);
      done('اتحذف الموعد');
    }
  },
  };
}
