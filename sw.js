importScripts('config.js?v=5');
var V='yawmi-v162', SHELL=['./','index.html','app.js','map.js','shim.js','config.js','manifest.webmanifest','icon-192.png','icon-512.png',
  'cinematic.css?v=2','cinematic-controls.css?v=2','app.js?v=101','shim.js?v=13','map.js?v=2','native.js?v=7','config.js?v=5',
  'fonts/tajawal-arabic-400-normal.woff2','fonts/tajawal-arabic-500-normal.woff2','fonts/tajawal-arabic-700-normal.woff2',
  'fonts/tajawal-latin-400-normal.woff2','fonts/tajawal-latin-500-normal.woff2','fonts/tajawal-latin-700-normal.woff2'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(V).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==V}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var r=e.request; if(r.method!=='GET') return;
  var u=new URL(r.url);
  if(u.origin!==location.origin){
    if(u.href.indexOf('gstatic.com/firebasejs')<0) return;
    e.respondWith(caches.match(r).then(function(m){return m||fetch(r).then(function(res){if(res&&res.ok){var cp=res.clone(); caches.open(V).then(function(c){c.put(r,cp)})} return res})}));
    return;
  }
  e.respondWith(fetch(r,{cache:'no-cache'}).then(function(res){if(res&&res.ok){var cp=res.clone(); caches.open(V).then(function(c){c.put(r,cp)})} return res}).catch(function(){return caches.match(r).then(function(m){return m||caches.match('index.html')})}));
});
/* /last is closed to anonymous callers; this worker proves it is a registered
   subscriber by sending the SHA-256 of its own push endpoint. */
function epKey(){
  try{
    return self.registration.pushManager.getSubscription().then(function(s){
      if(!s||!s.endpoint) return '';
      return crypto.subtle.digest('SHA-256',new TextEncoder().encode(s.endpoint)).then(function(b){
        return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2)}).join('');
      });
    }).catch(function(){return ''});
  }catch(e){ return Promise.resolve('') }
}
self.addEventListener('push',function(e){
  e.waitUntil(epKey().then(function(k){
    return fetch(self.YAWMI.worker+'/last'+(k?'?e='+k:'')).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json() });
  }).catch(function(){return {title:'الإدارة',body:'تذكير'}}).then(function(m){
    return self.registration.showNotification(m.title,{body:m.body,icon:'icon-192.png',badge:'icon-192.png',tag:m.tag||'yawmi',renotify:true,dir:'rtl',lang:'ar'})}));
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window'}).then(function(l){return l.length?l[0].focus():self.clients.openWindow('./')}));
});
