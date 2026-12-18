/* The sync engine: what the phone should buzz for, committing a change, the outbox queue, uploading to the cloud with retry, and applying a snapshot back into the store. */
export interface SyncDeps {
  WRD: any;
  addDays: any;
  buildReminders: any;
  chain: any;
  col: any;
  conn: any;
  days: any;
  dirty: any;
  fetch: any;
  firebase: any;
  getDay: any;
  glowC: any;
  goals: any;
  gone: any;
  habEnd: any;
  /* the habits lock's copy in the account (src/data/hlock.ts) */
  hlock: any;
  key: any;
  lastOk: any;
  loadTimer: any;
  localStorage: any;
  migrateImgs: any;
  moms: any;
  norm: any;
  normMom: any;
  parse: any;
  pending: any;
  remMins: any;
  remPad: any;
  remT: any;
  render: any;
  retry: any;
  saveLocal: any;
  saveOutbox: any;
  setStatus: any;
  showStatus: any;
  snapShown: any;
  st: any;
  synced: any;
  timers: any;
  ver: any;
  window: any;
}

export function sync(D: SyncDeps) {
function remItems(){
  return D.buildReminders(D.days, D.goals, new Date(), {
    key:D.key, addDays:D.addDays, parse:D.parse, getDay:D.getDay,
    WRD:D.WRD, glowC:D.glowC, habEnd:D.habEnd, remPad:D.remPad, remMins:D.remMins
  });
}
function syncRem(){
  clearTimeout(D.remT); D.remT=setTimeout(function(){
    var items=remItems();
    try{ if(D.window.YawmiNative&&YawmiNative.setTasks) YawmiNative.setTasks(items) }catch(e){}
    var w=D.window.YAWMI&&YAWMI.worker; if(!w||/PASTE/.test(w)) return;
    var sig=JSON.stringify(items);
    if(sig===D.localStorage.getItem('yawmi_rsig')) return;
    var cu=null; try{ cu=D.firebase.auth().currentUser }catch(e){}
    if(!cu) return;
    cu.getIdToken().then(function(tk){
      return D.fetch(w+'/sync',{method:'POST',headers:{Authorization:'Bearer '+tk},body:JSON.stringify({items:items})}).then(function(r){
        if(r.ok) D.localStorage.setItem('yawmi_rsig',sig);
      });
    }).catch(function(){});
  },1500);
}
function commit(k){
  var now=Date.now();
  if(k==='state') D.st.u=now; else if(k==='goals') D.goals.u=now; else if(D.days[k]) D.days[k].u=now;
  D.saveLocal(); queue(k); D.render(); if(/^\d{4}-/.test(k)||k==='goals') syncRem();
}
function queue(k){
  D.dirty[k]=true; D.ver[k]=(D.ver[k]||0)+1; D.saveOutbox();
  clearTimeout(D.timers[k]); D.timers[k]=setTimeout(function(){flush(k)},400); D.showStatus();
}
function remoteOf(k){
  if(k==='goals') return {id:'goals',body:Object.assign({},D.goals)};
  if(k==='state') return {id:'state',body:{rideStart:D.st.rideStart||null,rideEnd:D.st.rideEnd||null,seed1:!!D.st.seed1,u:D.st.u}};
  if(k.indexOf('m:')===0){var m=D.moms[k.slice(2)]; return {id:'m-'+k.slice(2),del:!m,body:m&&JSON.parse(JSON.stringify(m))}}
  return {id:'d-'+k,body:Object.assign({},D.norm(D.days[k]))};
}
function flush(k){
  if(!D.col||!D.dirty[k]) return;          // not connected yet: the change stays in the outbox
  var v=D.ver[k], r=remoteOf(k);
  D.chain[k]=(D.chain[k]||Promise.resolve()).then(function(){
    return r.del?D.col.doc(r.id).delete():D.col.doc(r.id).set(r.body);
  }).then(function(){
    if(D.ver[k]===v){delete D.dirty[k]; D.saveOutbox()}
    D.lastOk=Date.now(); D.conn.lastUp=D.lastOk; D.retry.n=0; D.showStatus();
  }).catch(function(){ backoff(k) });
}
function backoff(k){
  D.retry.n++;
  var ms=Math.min(300000,2000*Math.pow(2,Math.min(D.retry.n,8)))*(0.7+Math.random()*0.6);
  clearTimeout(D.timers[k]); D.timers[k]=setTimeout(function(){flush(k)},ms);
  D.setStatus('err','فشل الرفع، هيعيد المحاولة ('+D.pending()+')');
}
function flushAll(){D.retry.n=0; Object.keys(D.dirty).forEach(function(k){clearTimeout(D.timers[k]); flush(k)}); D.showStatus()}
function applySnapshot(snap){
  try{applySnapshot2(snap); D.migrateImgs()}catch(e){D.setStatus('err','مشكلة في قراءة البيانات')}
}
function applySnapshot2(snap){
  var before=JSON.stringify([D.days,D.goals,D.st,D.moms]), wasSynced=D.synced, fromCache=snap.metadata&&snap.metadata.fromCache;
  var seen: any = {}, behind: any = {};
  snap.docs.forEach(function(doc){
    var id=doc.id, data=JSON.parse(JSON.stringify(doc.data()||{})), u=(typeof data.u==='number')?data.u:0, k, cur, apply, mid;
    if(id==='goals'){k='goals'; cur=D.goals.u||0; apply=function(){D.goals=Object.assign({pray:5,taskRate:80},data)}}
    else if(id==='state'){k='state'; cur=D.st.u||0; apply=function(){D.st={rideStart:(typeof data.rideStart==='number')?data.rideStart:null,rideEnd:(typeof data.rideEnd==='number')?data.rideEnd:null,seed1:!!data.seed1,u:u}}}
    else if(id.indexOf('m-')===0){mid=id.slice(2); k='m:'+mid; seen[k]=1; if(D.gone[mid]) return; cur=D.moms[mid]?(D.moms[mid].u||0):-1; apply=function(){D.moms[mid]=D.normMom(data,mid)}}
    else if(id.indexOf('d-')===0){k=id.slice(2); cur=D.days[k]?(D.days[k].u||0):-1; apply=function(){D.days[k]=D.norm(data)}}
    else return;
    seen[k]=1;
    if(D.dirty[k]) return;                 // a snapshot never overwrites a change that is still waiting to upload
    if(u>=cur) apply(); else behind[k]=1;
  });
  if(!fromCache){
    if(!D.synced){
      Object.keys(D.days).forEach(function(k){ if(!seen[k]||behind[k]) queue(k) });
      if((!seen.goals||behind.goals)&&D.goals.u) queue('goals');
      if((!seen.state||behind.state)&&D.st.u) queue('state');
      Object.keys(D.moms).forEach(function(i){ var mk='m:'+i; if(!seen[mk]||behind[mk]) queue(mk) });
      if(!D.st.seed1){D.st.seed1=true; D.st.u=Date.now(); queue('state')}
    }else Object.keys(D.moms).forEach(function(i){ if(!seen['m:'+i]&&!D.dirty['m:'+i]&&Date.now()-(D.moms[i].u||0)>60000) delete D.moms[i] });
    Object.keys(D.gone).forEach(function(i){ if(!seen['m:'+i]&&!D.dirty['m:'+i]) delete D.gone[i] });
    D.synced=true; D.lastOk=Date.now(); clearTimeout(D.loadTimer); D.saveOutbox(); flushAll();
  }
  D.saveLocal();
  if(!D.snapShown||JSON.stringify([D.days,D.goals,D.st,D.moms])!==before){D.snapShown=true; D.render()}
}
function initStore(){
  var c=D.window.claude;
  if(!c||!c.use){D.setStatus('err','على الجهاز بس'); return}
  D.loadTimer=setTimeout(function(){ if(!D.synced) D.setStatus('err','مش قادر يتصل، بيانات الجهاز بس') },10000);
  Promise.all([c.use('db'),c.use('user')]).then(function(r){
    var db=r[0], user=r[1];
    if(!db||!user){D.setStatus('err','على الجهاز بس'); clearTimeout(D.loadTimer); return}
    return user.id().then(function(id){
      if(!id){D.setStatus('err','سجّل دخول عشان المزامنة'); clearTimeout(D.loadTimer); return}
      D.col=db.collection('data/users/'+id);
      try{ if(D.hlock) D.hlock.init(D.col) }catch(e){}
      D.col.onSnapshot(applySnapshot,function(){D.setStatus('err','فشل الاتصال، بيانات الجهاز بس')});
    });
  }).catch(function(){D.setStatus('err','على الجهاز بس'); clearTimeout(D.loadTimer)});
}
  return { remItems, syncRem, commit, queue, remoteOf, flush, backoff, flushAll, applySnapshot, applySnapshot2, initStore };
}
