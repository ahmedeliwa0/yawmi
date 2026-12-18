/* An appointment as الإدارة's own day record: reading it back, marking it deleted on the web,
   bringing the phone's copy in line, saving, dropping, the notification permission ask, and
   opening the calendar on one appointment. */

export interface ApptDeps {
  days: any;
  key: any;
  commit: any;
  editDay: any;
  calNative: any;
  CAL: any;
  ui: any;
  render: any;
  toast: any;
  setTab: any;
  calEvOpen: any;
}

export function appointments(P: ApptDeps) {
function evRec(k,id){return ((P.days[k]&&P.days[k].evs)||[]).filter(function(x){return x.id===id})[0]||null}
function evKey(x){return P.key(new Date(+x.s))}
function ownEvs(k){return ((P.days[k]&&P.days[k].evs)||[]).filter(function(x){return !x.del&&evKey(x)===k})}
function evMarkDel(k,id){
  var d=P.days[k]; if(!d||!d.evs) return;
  d.evs.forEach(function(x){ if(x.id===id){ x.del=true; x.w='web' } });
  P.commit(k);
}
function evReconcile(){
  if(!P.calNative()||!P.CAL.granted||!window.YawmiCal) return;
  var jobs=[];
  Object.keys(P.days).forEach(function(k){
    ((P.days[k]&&P.days[k].evs)||[]).forEach(function(x){ if(x.pid&&(x.del||x.w==='web')) jobs.push({k:k,x:x}) });
  });
  if(!jobs.length) return;
  var work=jobs.slice(0,20).map(function(j){
    var x=j.x;
    if(x.del){
      return window.YawmiCal.del({eventId:x.pid}).then(function(){ evDrop(j.k,x.id) }).catch(function(){});
    }
    return window.YawmiCal.update({eventId:x.pid,title:x.t,begin:+x.s,end:+x.e}).then(function(){
      var d=P.editDay(j.k);
      (d.evs||[]).forEach(function(y){ if(y.id===x.id) y.w='app' });
      P.commit(j.k);
    }).catch(function(){});
  });
  Promise.all(work).then(function(){ P.CAL.loadedFor=''; if(P.ui.tab==='cal') P.render() });
}
function evSave(k,rec){
  var d=P.editDay(k); d.evs=d.evs||[];
  var hit=false;
  d.evs.forEach(function(x,i){if(x.id===rec.id){d.evs[i]=rec; hit=true}});
  if(!hit) d.evs.push(rec);
  P.commit(k);
}
function evDrop(k,id){
  if(!P.days[k]||!P.days[k].evs) return;
  P.days[k].evs=P.days[k].evs.filter(function(x){return x.id!==id}); P.commit(k);
}
function apptNotify(){
  if(!window.YawmiNotify) return;
  var first=false;
  try{ first=!localStorage.getItem('yawmi.appt.asked') }catch(e){}
  window.YawmiNotify.ensure().then(function(s){
    s=s||{};
    if(first){ try{ localStorage.setItem('yawmi.appt.asked','1') }catch(e){} }
    if(s.notif===false){
      P.toast('الإشعارات مقفولة للإدارة — الموعد مش هينبّهك. الإعدادات › التطبيقات › الإدارة › الإشعارات');
      return;
    }
    if(s.exact===false){
      if(first&&confirm('عشان التنبيه يجي في ميعاد الموعد بالظبط، لازم تسمح للإدارة بـ«المنبهات والتذكيرات». أفتحلك الإعدادات؟'))
        window.YawmiNotify.openSettings();
      else if(!first) P.toast('المنبّه الدقيق مقفول — التنبيه ممكن يتأخر شوية');
    }
  }).catch(function(){});
}
function evOpenById(id){
  if(!id) return false;
  var k='', rec=null;
  Object.keys(P.days).forEach(function(x){
    ((P.days[x]&&P.days[x].evs)||[]).forEach(function(y){ if(y&&y.id===id&&!y.del){ rec=y; k=x } });
  });
  if(!rec) return false;
  P.ui.cY=+k.slice(0,4); P.ui.cM=+k.slice(5,7)-1; P.ui.cSel=k; P.CAL.add=false;
  P.setTab('cal');
  P.calEvOpen('|'+(+rec.s)+'|'+rec.id+'|'+k);
  return true;
}
  return { evRec, evKey, ownEvs, evMarkDel, evReconcile, evSave, evDrop, apptNotify, evOpenById };
}
