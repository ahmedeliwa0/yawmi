/* Reading the phone's own calendar: which calendar to write to, loading the month, asking for
   permission, the two-week read behind the home-screen card, and الإدارة's own prayer and habit times. */

export interface PhoneCalDeps {
  CAL: any;
  calNative: any;
  ui: any;
  calCells: any;
  calMs: any;
  evReconcile: any;
  render: any;
  goals: any;
  ptimes: any;
  PR: any;
  WRD: any;
}

export function phoneCal(P: PhoneCalDeps) {
function calTarget(){
  var pick=P.CAL.pick||'';
  var c=(P.CAL.cals||[]).filter(function(x){return String(x.id)===String(pick)})[0];
  if(!c||!c.writable) c=(P.CAL.cals||[]).filter(function(x){return x.writable&&x.primary})[0]||(P.CAL.cals||[]).filter(function(x){return x.writable})[0];
  return c||null;
}
function calEnsure(){
  if(!P.calNative()){P.CAL.granted=false; return}
  var tag=P.ui.cY+'-'+P.ui.cM;
  if(P.CAL.busy||P.CAL.loadedFor===tag) return;
  P.CAL.busy=true; P.CAL.loadedFor=tag; P.CAL.err='';
  window.YawmiCal.status().then(function(s){
    P.CAL.granted=!!(s&&s.granted); P.CAL.canWrite=!!(s&&s.write);
    if(!P.CAL.granted) return null;
    return window.YawmiCal.calendars().then(function(r){
      P.CAL.cals=(r&&r.calendars)||[]; P.CAL.primary=(r&&r.primary)||'';
      var ks=P.calCells();
      return window.YawmiCal.events(P.calMs(ks[0]),P.calMs(ks[ks.length-1])+86400000).then(function(ev){
        P.CAL.ev=(ev&&ev.events)||[]; P.CAL.err=(ev&&ev.err)||'';
        try{P.evReconcile()}catch(e){}
      });
    });
  }).catch(function(e){P.CAL.err=String((e&&(e.message||e))||'')}).then(function(){
    P.CAL.busy=false;
    if(P.ui.tab==='cal') P.render();
    calUpStart();
  });
}
function calAsk(){
  if(!P.calNative()) return;
  P.CAL.asked=true; P.CAL.busy=true;
  window.YawmiCal.request().then(function(s){
    P.CAL.granted=!!(s&&s.granted); P.CAL.canWrite=!!(s&&s.write);
  }).catch(function(){}).then(function(){
    P.CAL.busy=false; P.CAL.loadedFor='';
    if(P.ui.tab==='cal') P.render();
  });
}
function calUpStart(){
  if(!P.calNative()){P.CAL.wState='off'; calUpPush(); return}
  var now=Date.now();
  window.YawmiCal.status().then(function(s){
    P.CAL.granted=!!(s&&s.granted); P.CAL.canWrite=!!(s&&s.write);
    if(!P.CAL.granted){P.CAL.wState='perm'; return null}
    return window.YawmiCal.events(now,now+14*86400000).then(function(ev){
      P.CAL.wEv=(ev&&ev.events)||[]; P.CAL.err=(ev&&ev.err)||'';
      P.CAL.wState=P.CAL.err?'err':'ok';
    });
  }).catch(function(e){
    P.CAL.err=String((e&&(e.message||e))||''); P.CAL.wState='err';
  }).then(function(){
    P.CAL.wAt=Date.now();
    calUpPush();
  });
}
function calUpPush(){
  if(!P.CAL.wState||P.CAL.wState==='wait') return;
  try{ if(window.yawmiWidgetPush) window.yawmiWidgetPush(true) }catch(e){}
}
function calOwnTimes(k){
  var PT=P.ptimes(k), wr=(P.goals.wr&&typeof P.goals.wr==='object')?P.goals.wr:{}, out=[];
  P.PR.forEach(function(p){out.push({t:PT[p[0]],n:p[1]})});
  P.WRD.forEach(function(w){
    var v=wr[w[0]];
    if(!v||!/^\d{1,2}:\d{2}$/.test(v)) return;
    var a=String(v).split(':');
    out.push({t:(+a[0])+(+a[1])/60,n:w[1]});
  });
  out.sort(function(a,b){return a.t-b.t});
  return out;
}
  return { calTarget, calEnsure, calAsk, calUpStart, calUpPush, calOwnTimes };
}
