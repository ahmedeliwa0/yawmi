(function(){
var C=self.YAWMI;
/* connection state for the app's «حالة الاتصال» tab - no debug text is drawn on the page */
var CN=self.__yawmiConn={auth:'wait',db:'wait',err:'',at:Date.now()};
function pub(){ CN.at=Date.now(); try{ document.dispatchEvent(new Event('yawmi-conn')) }catch(e){} }
function sd(t,bad){
  t=String(t);
  if(/^auth: ok/.test(t)) CN.auth='ok';
  else if(t==='auth: none') CN.auth='none';
  else if(t==='auth: wait') CN.auth='wait';
  if(/db: ok$/.test(t)) CN.db='ok';
  if(/^db: /.test(t)){ CN.db='err'; CN.err=t }
  else if(bad) CN.err=t;
  if(/^auth: ok/.test(t)&&CN.db!=='err') CN.err='';
  pub();
}
window.addEventListener('error',function(e){sd('err: '+e.message,1)});
var fb, auth, fs, ready=new Promise(function(ok){
  try{
    fb=firebase; fb.initializeApp(C.firebase); auth=fb.auth(); fs=fb.firestore();
    try{fs.settings({experimentalForceLongPolling:true,merge:true})}catch(e){try{console.warn('settings: '+((e&&e.message)||e))}catch(x){}}
    sd('auth: wait');
    /* keep the session on this device: LOCAL persistence survives app restarts, so the
       login screen only appears the first time (or after a real sign-out) */
    var PERSIST=(fb.auth&&fb.auth.Auth&&fb.auth.Auth.Persistence)?fb.auth.Auth.Persistence.LOCAL:'local';
    var pers=auth.setPersistence?auth.setPersistence(PERSIST):Promise.resolve();
    pers.catch(function(e){sd('persist: '+((e&&e.code)||e),1)}).then(function(){
    auth.onAuthStateChanged(function(u){
      var l=document.getElementById('lg');
      if(u){
        if(l) l.remove(); sd('auth: ok '+u.uid.slice(0,6));
        fs.collection('data/users/'+u.uid).limit(1).get().then(function(){sd('auth: ok '+u.uid.slice(0,6)+' | db: ok')}).catch(function(e){sd('db: '+(e.code||e.message),1)});
        if(!window.__yawmiPushEnsured){ window.__yawmiPushEnsured=1; try{ if(window.yawmiEnsurePush) window.yawmiEnsurePush() }catch(e){} }
        ok(u); return;
      }
      sd('auth: none'); if(l) return;
      l=document.createElement('div'); l.id='lg';
      l.style.cssText='position:fixed;inset:0;z-index:99;background:#0b1020;display:grid;place-items:center;direction:rtl;font-family:inherit';
      var I='width:100%;box-sizing:border-box;padding:14px;border-radius:12px;border:1px solid #26304d;background:#0f1730;color:#fff;font:inherit;font-size:16px;direction:ltr;text-align:left',
          B='padding:14px;border-radius:12px;border:0;font:inherit;font-size:16px;';
      var lastE=''; try{ lastE=localStorage.getItem('yawmi.lastEmail')||'' }catch(e){}
      function ea(v){return String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')}
      l.innerHTML='<div style="width:min(86vw,340px)"><div style="font-size:26px;color:#fff;margin-bottom:10px">يومي</div>'
        +'<form id="lgF" action="#" method="post" autocomplete="on" novalidate style="display:grid;gap:10px;margin:0">'
        +'<input id="lgE" name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="البريد الإلكتروني" value="'+ea(lastE)+'" style="'+I+'">'
        +'<input id="lgP" name="password" type="password" autocomplete="current-password" enterkeyhint="go" placeholder="كلمة السر" style="'+I+'">'
        +'<div id="lgM" style="min-height:18px;color:#ff7b8a;font-size:13px"></div>'
        +'<button id="lgI" type="submit" style="'+B+'background:#4fcdb5;color:#06201b">دخول</button>'
        +'<button id="lgN" type="button" style="'+B+'background:#16213d;color:#cfd6e6">إنشاء حساب جديد</button>'
        +'</form></div>';
      document.body.appendChild(l);
      /* the phone remembers the password encrypted with a key that never leaves the device */
      function prefill(){
        try{
          if(!(window.YawmiSecure&&window.YawmiSecure.get)) return;
          window.YawmiSecure.get().then(function(v){
            var e=document.getElementById('lgP');
            if(v&&e&&!e.value){ e.value=v }
          });
        }catch(e){}
      }
      setTimeout(prefill,400);
      var M={'auth/invalid-credential':'البريد أو كلمة السر غلط','auth/wrong-password':'كلمة السر غلط','auth/user-not-found':'الحساب مش موجود','auth/invalid-email':'البريد غير صحيح','auth/email-already-in-use':'الحساب موجود، اضغط دخول','auth/weak-password':'كلمة السر لازم 6 حروف أو أكتر','auth/missing-password':'اكتب كلمة السر','auth/operation-not-allowed':'تسجيل الدخول بالبريد مش مفعّل في Firebase','auth/too-many-requests':'محاولات كتير. استنى شوية وجرّب تاني','auth/network-request-failed':'مفيش اتصال بالنت'};
      var signingIn=false, loginButton=document.getElementById('lgI'), createButton=document.getElementById('lgN');
      function go(create){
        if(signingIn) return;
        var m=document.getElementById('lgM'), e=document.getElementById('lgE').value.trim(), p=document.getElementById('lgP').value;
        signingIn=true; loginButton.disabled=createButton.disabled=true;
        m.textContent='...';
        (create?auth.createUserWithEmailAndPassword(e,p):auth.signInWithEmailAndPassword(e,p)).then(function(){
          try{ localStorage.setItem('yawmi.lastEmail',e) }catch(x){}
          try{ if(window.YawmiSecure&&window.YawmiSecure.set) window.YawmiSecure.set(p) }catch(x){}
        }).catch(function(x){
          signingIn=false; loginButton.disabled=createButton.disabled=false;
          m.textContent=M[x.code]||x.code||x.message; sd('login: '+(x.code||x.message),1);
        });
      }
      var lf=document.getElementById('lgF');
      if(lf) lf.addEventListener('submit',function(ev){ev.preventDefault(); go(false)});
      document.getElementById('lgN').onclick=function(){go(true)};
    });
    });
  }catch(e){ sd('init: '+e.message,1) }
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

function b64buf(buf){var b=new Uint8Array(buf||new ArrayBuffer(0)),t='';for(var i=0;i<b.length;i++)t+=String.fromCharCode(b[i]);return btoa(t).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')}function sendSub(s,tk){
  var hd={'content-type':'application/json'};
  if(tk) hd.Authorization='Bearer '+tk;
  return fetch(C.worker+'/subscribe',{method:'POST',headers:hd,body:JSON.stringify(s)}).then(function(res){
    if(!res.ok) throw new Error('HTTP '+res.status);
    return res;
  });
}
function withToken(fn){
  var u=null; try{ u=firebase.auth().currentUser }catch(e){ u=null }
  if(!u) return Promise.reject(new Error('no user'));
  return u.getIdToken().then(fn);
}
function currentSub(r){
  return r.pushManager.getSubscription().then(function(s){
    var cur=null; try{ cur=(s&&s.options&&s.options.applicationServerKey)?b64buf(s.options.applicationServerKey):null }catch(e){ cur=null }
    if(s&&cur===C.vapid) return s;
    return (s?s.unsubscribe().catch(function(){}):Promise.resolve()).then(function(){
      return r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(C.vapid)});
    });
  });
}
window.yawmiEnsurePush=function(){
  try{
    if(typeof Notification==='undefined'||Notification.permission!=='granted') return Promise.resolve('no-permission');
    if(!('serviceWorker' in navigator)||!('PushManager' in window)) return Promise.resolve('unsupported');
    return navigator.serviceWorker.ready.then(currentSub).then(function(s){
      return withToken(function(tk){ return sendSub(s,tk) }).then(function(){ return 'ok' });
    }).catch(function(e){ try{ console.warn('ensurePush: '+((e&&e.message)||e)) }catch(x){} return 'fail' });
  }catch(e){ return Promise.resolve('fail') }
};
window.yawmiPush=function(){
  Notification.requestPermission().then(function(p){if(p!=='granted') throw new Error('permission '+p); return navigator.serviceWorker.ready})
  .then(currentSub)
  .then(function(s){ return withToken(function(tk){ return sendSub(s,tk) }) })
  .then(function(){alert('تم تفعيل الإشعارات')})
  .catch(function(e){
    var msg=(e&&(e.message||e.name))||String(e);
    /* /subfail is closed to anonymous callers: send the user's ID token when we have one */
    try{
      var uu=null; try{ uu=firebase.auth().currentUser }catch(y){ uu=null }
      if(uu&&uu.getIdToken) uu.getIdToken().then(function(tk){
        fetch(C.worker+'/subfail',{method:'POST',headers:{'content-type':'application/json','Authorization':'Bearer '+tk},body:JSON.stringify({m:msg})}).catch(function(){});
      }).catch(function(){});
    }catch(x){}
    alert('تعذّر تفعيل الإشعارات: '+msg);
  });
};
if('serviceWorker' in navigator){
  var had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(function(r){
    document.addEventListener('visibilitychange',function(){if(!document.hidden) r.update()});
  });
  navigator.serviceWorker.addEventListener('controllerchange',function(){if(had) location.reload()});
}
})();
