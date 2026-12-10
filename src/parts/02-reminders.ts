/* ---------- task reminders -> worker (and native local notifications) ---------- */
var remT=null;
/* --- reminder time helpers: fractional prayer hour -> "HH:MM", and "has this time already passed today" --- */
function hhmm(h){h=fxm(h+0.5/60,24); var H=Math.floor(h); return p2(H)+':'+p2(Math.floor((h-H)*60))}
function remPad(t){var a=String(t).split(':'); return p2(+a[0])+':'+p2(+a[1])}
function remMins(t){var a=String(t).split(':'); return (+a[0])*60+(+a[1])}
function remPassed(t){var n=new Date(); return (n.getHours()*60+n.getMinutes())-remMins(t)>3}
function remItems(){
  var out=[], today=todayKey();
  Object.keys(days).forEach(function(k){
    if(k<today) return;
    (days[k].tasks||[]).forEach(function(t){ if(t.r&&!t.d&&/^\d{1,2}:\d{2}$/.test(t.r)) out.push({id:t.id,date:k,time:t.r,title:'⏰ '+t.t,body:'تذكير مهمة'}) });
  });
  (goals.g||[]).forEach(function(x){ if(x.r&&!glowC(x)&&/^\d{1,2}:\d{2}$/.test(x.r)) out.push({id:'g'+x.id,time:x.r,title:'✨ '+x.t,body:'هدف Glow up'}) });
  (goals.habs||[]).forEach(function(x){ var e=habEnd(x); if(x.r&&/^\d{1,2}:\d{2}$/.test(x.r)&&!(e&&todayKey()>e)) out.push({id:'h'+x.id,time:x.r,title:(x.q?'🚫 ':'🔁 ')+x.t,body:(x.q?'تذكير: كمّل امتناعك':'تذكير عادة')}) });
  var c=goals.camp;
  if(c&&c.r&&c.s&&c.d&&/^\d{1,2}:\d{2}$/.test(c.r)){
    for(var i=0;i<30;i++){
      var k2=addDays(today,i), n=Math.round((parse(k2)-parse(c.s))/864e5)+1;
      if(n<1||n>c.d) continue;
      out.push({id:'c'+k2,date:k2,time:c.r,title:'🏕️ '+(c.n||'المعسكر'),body:'يوم '+n+' من '+c.d+(c.t?' · '+c.t:'')});
    }
  }
  /* --- prayer reminders: today + the next 2 days, one per prayer not marked done --- */
  for(var pi=0;pi<3;pi++){
    var pk=addDays(today,pi), PT=ptimes(pk), pd=getDay(pk);
    PR.forEach(function(p){
      if(pd.pray&&pd.pray[p[0]]) return;
      var tm=hhmm(PT[p[0]]);
      if(pi===0&&remPassed(tm)) return;
      out.push({id:'p-'+pk+'-'+p[0],date:pk,time:tm,title:'🕌 '+p[1],body:'وقت صلاة '+p[1]+' · مطاي'});
    });
  }
  /* --- wird / adhkar reminders: one time per item, saved in goals.wr --- */
  var WRt=(goals.wr&&typeof goals.wr==='object')?goals.wr:{};
  WRD.forEach(function(w){
    var raw=WRt[w[0]]; if(!raw||!/^\d{1,2}:\d{2}$/.test(raw)) return;
    var tm=remPad(raw);
    for(var wi=0;wi<3;wi++){
      var wk=addDays(today,wi), wd=getDay(wk);
      if(wd.wd&&wd.wd[w[0]]) continue;
      if(wi===0&&remPassed(tm)) continue;
      out.push({id:'w-'+w[0]+'-'+wk,date:wk,time:tm,title:'📖 '+w[1],body:'تذكير الورد والأذكار'});
    }
  });
  return out;
}
function syncRem(){
  clearTimeout(remT); remT=setTimeout(function(){
    var items=remItems();
    try{ if(window.YawmiNative&&YawmiNative.setTasks) YawmiNative.setTasks(items) }catch(e){}
    var w=window.YAWMI&&YAWMI.worker; if(!w||/PASTE/.test(w)) return;
    var sig=JSON.stringify(items);
    if(sig===localStorage.getItem('yawmi_rsig')) return;
    var cu=null; try{ cu=firebase.auth().currentUser }catch(e){}
    if(!cu) return;
    cu.getIdToken().then(function(tk){
      return fetch(w+'/sync',{method:'POST',headers:{Authorization:'Bearer '+tk},body:JSON.stringify({items:items})}).then(function(r){
        if(r.ok) localStorage.setItem('yawmi_rsig',sig);
      });
    }).catch(function(){});
  },1500);
}
setTimeout(syncRem,6000);
function commit(k){
  var now=Date.now();
  if(k==='state') st.u=now; else if(k==='goals') goals.u=now; else if(days[k]) days[k].u=now;
  saveLocal(); queue(k); render(); if(/^\d{4}-/.test(k)||k==='goals') syncRem();
}
function queue(k){
  dirty[k]=true; ver[k]=(ver[k]||0)+1; saveOutbox();
  clearTimeout(timers[k]); timers[k]=setTimeout(function(){flush(k)},400); showStatus();
}
function remoteOf(k){
  if(k==='goals') return {id:'goals',body:Object.assign({},goals)};
  if(k==='state') return {id:'state',body:{rideStart:st.rideStart||null,rideEnd:st.rideEnd||null,seed1:!!st.seed1,u:st.u}};
  if(k.indexOf('m:')===0){var m=moms[k.slice(2)]; return {id:'m-'+k.slice(2),del:!m,body:m&&JSON.parse(JSON.stringify(m))}}
  return {id:'d-'+k,body:Object.assign({},norm(days[k]))};
}
function flush(k){
  if(!col||!dirty[k]) return;          // not connected yet: the change stays in the outbox
  var v=ver[k], r=remoteOf(k);
  chain[k]=(chain[k]||Promise.resolve()).then(function(){
    return r.del?col.doc(r.id).delete():col.doc(r.id).set(r.body);
  }).then(function(){
    if(ver[k]===v){delete dirty[k]; saveOutbox()}
    lastOk=Date.now(); conn.lastUp=lastOk; retry.n=0; showStatus();
  }).catch(function(){ backoff(k) });
}
function backoff(k){
  retry.n++;
  var ms=Math.min(300000,2000*Math.pow(2,Math.min(retry.n,8)))*(0.7+Math.random()*0.6);
  clearTimeout(timers[k]); timers[k]=setTimeout(function(){flush(k)},ms);
  setStatus('err','فشل الرفع، هيعيد المحاولة ('+pending()+')');
}
function flushAll(){retry.n=0; Object.keys(dirty).forEach(function(k){clearTimeout(timers[k]); flush(k)}); showStatus()}
window.addEventListener('online',flushAll); window.addEventListener('offline',showStatus);
document.addEventListener('visibilitychange',function(){if(!document.hidden) flushAll()});
function applySnapshot(snap){
  try{applySnapshot2(snap); migrateImgs()}catch(e){setStatus('err','مشكلة في قراءة البيانات')}
}
function applySnapshot2(snap){
  var before=JSON.stringify([days,goals,st,moms]), wasSynced=synced, fromCache=snap.metadata&&snap.metadata.fromCache;
  var seen={}, behind={};
  snap.docs.forEach(function(doc){
    var id=doc.id, data=JSON.parse(JSON.stringify(doc.data()||{})), u=(typeof data.u==='number')?data.u:0, k, cur, apply, mid;
    if(id==='goals'){k='goals'; cur=goals.u||0; apply=function(){goals=Object.assign({pray:5,taskRate:80},data)}}
    else if(id==='state'){k='state'; cur=st.u||0; apply=function(){st={rideStart:(typeof data.rideStart==='number')?data.rideStart:null,rideEnd:(typeof data.rideEnd==='number')?data.rideEnd:null,seed1:!!data.seed1,u:u}}}
    else if(id.indexOf('m-')===0){mid=id.slice(2); k='m:'+mid; seen[k]=1; if(gone[mid]) return; cur=moms[mid]?(moms[mid].u||0):-1; apply=function(){moms[mid]=normMom(data,mid)}}
    else if(id.indexOf('d-')===0){k=id.slice(2); cur=days[k]?(days[k].u||0):-1; apply=function(){days[k]=norm(data)}}
    else return;
    seen[k]=1;
    if(dirty[k]) return;                 // a snapshot never overwrites a change that is still waiting to upload
    if(u>=cur) apply(); else behind[k]=1;
  });
  if(!fromCache){
    if(!synced){
      Object.keys(days).forEach(function(k){ if(!seen[k]||behind[k]) queue(k) });
      if((!seen.goals||behind.goals)&&goals.u) queue('goals');
      if((!seen.state||behind.state)&&st.u) queue('state');
      Object.keys(moms).forEach(function(i){ var mk='m:'+i; if(!seen[mk]||behind[mk]) queue(mk) });
      if(!st.seed1){st.seed1=true; st.u=Date.now(); queue('state')}
    }else Object.keys(moms).forEach(function(i){ if(!seen['m:'+i]&&!dirty['m:'+i]&&Date.now()-(moms[i].u||0)>60000) delete moms[i] });
    Object.keys(gone).forEach(function(i){ if(!seen['m:'+i]&&!dirty['m:'+i]) delete gone[i] });
    synced=true; lastOk=Date.now(); clearTimeout(loadTimer); saveOutbox(); flushAll();
  }
  saveLocal();
  if(!snapShown||JSON.stringify([days,goals,st,moms])!==before){snapShown=true; render()}
}
var snapShown=false;
function initStore(){
  var c=window.claude;
  if(!c||!c.use){setStatus('err','على الجهاز بس'); return}
  loadTimer=setTimeout(function(){ if(!synced) setStatus('err','مش قادر يتصل، بيانات الجهاز بس') },10000);
  Promise.all([c.use('db'),c.use('user')]).then(function(r){
    var db=r[0], user=r[1];
    if(!db||!user){setStatus('err','على الجهاز بس'); clearTimeout(loadTimer); return}
    return user.id().then(function(id){
      if(!id){setStatus('err','سجّل دخول عشان المزامنة'); clearTimeout(loadTimer); return}
      col=db.collection('data/users/'+id);
      col.onSnapshot(applySnapshot,function(){setStatus('err','فشل الاتصال، بيانات الجهاز بس')});
    });
  }).catch(function(){setStatus('err','على الجهاز بس'); clearTimeout(loadTimer)});
}
