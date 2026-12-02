(function(){
var C=self.YAWMI, fb=firebase;
fb.initializeApp(C.firebase);
var auth=fb.auth(), fs=fb.firestore();
fs.settings({experimentalForceLongPolling:true,merge:true});
var dbg=document.createElement('div'); dbg.style.cssText='position:fixed;bottom:2px;left:4px;right:4px;z-index:100;font:10px monospace;color:#8b93a7;pointer-events:none;direction:ltr'; function sd(t){dbg.textContent=t; if(!dbg.parentNode&&document.body) document.body.appendChild(dbg)} sd('auth: wait');
var ready=new Promise(function(ok){
  auth.onAuthStateChanged(function(u){
    var l=document.getElementById('lg');
    if(u){ if(l) l.remove(); sd('auth: ok '+u.uid.slice(0,6)); fs.collection('data/users/'+u.uid).limit(1).get().then(function(){sd('auth: ok '+u.uid.slice(0,6)+' | db: ok')}).catch(function(e){sd('auth: ok | db: '+(e.code||e.message))}); ok(u); return }
    sd('auth: none');
    if(l) return;
    l=document.createElement('div'); l.id='lg';
    l.style.cssText='position:fixed;inset:0;z-index:99;background:#0b1020;display:grid;place-items:center;direction:rtl';
    l.innerHTML='<button style="padding:14px 24px;border-radius:12px;border:0;background:#4fcdb5;color:#06201b;font:inherit;font-size:17px">تسجيل الدخول بجوجل</button>';
    l.firstChild.onclick=function(){auth.signInWithPopup(new fb.auth.GoogleAuthProvider()).catch(function(e){sd('login: '+(e.code||e.message))})};
    document.body.appendChild(l);
  });
});
window.claude={use:function(n){
  if(n==='db') return Promise.resolve({collection:function(p){return fs.collection(p)}});
  if(n==='user') return Promise.resolve({id:function(){return ready.then(function(u){return u.uid})}});
  if(n==='downloads') return Promise.resolve({save:function(o){
    var b=new Blob([o.data],{type:'application/json'}), a=document.createElement('a');
    a.href=URL.createObjectURL(b); a.download=o.filename; document.body.appendChild(a); a.click();
    setTimeout(function(){a.remove(); URL.revokeObjectURL(a.href)},1000); return Promise.resolve()}});
  return Promise.resolve(null);
}};
function u8(b){var s=atob((b+'='.repeat((4-b.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/')),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a}
window.yawmiPush=function(){
  Notification.requestPermission().then(function(p){if(p!=='granted') throw 0; return navigator.serviceWorker.ready})
  .then(function(r){return r.pushManager.getSubscription().then(function(s){return s||r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(C.vapid)})})})
  .then(function(s){return fetch(C.worker+'/subscribe',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(s)})})
  .then(function(){alert('تم تفعيل الإشعارات')}).catch(function(){alert('تعذّر تفعيل الإشعارات')});
};
if('serviceWorker' in navigator){
  var had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(function(r){
    document.addEventListener('visibilitychange',function(){if(!document.hidden) r.update()});
  });
  navigator.serviceWorker.addEventListener('controllerchange',function(){if(had) location.reload()});
}
})();
