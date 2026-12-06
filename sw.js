importScripts('config.js?v=5');
var V='yawmi-v10', SHELL=['./','index.html','shim.js','config.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(V).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==V}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var r=e.request; if(r.method!=='GET') return;
  var u=new URL(r.url);
  if(u.origin!==location.origin){
    if(u.href.indexOf('gstatic.com/firebasejs')<0) return;
    e.respondWith(caches.match(r).then(function(m){return m||fetch(r).then(function(res){var cp=res.clone(); caches.open(V).then(function(c){c.put(r,cp)}); return res})}));
    return;
  }
  e.respondWith(fetch(r,{cache:'no-cache'}).then(function(res){var cp=res.clone(); caches.open(V).then(function(c){c.put(r,cp)}); return res}).catch(function(){return caches.match(r).then(function(m){return m||caches.match('index.html')})}));
});
self.addEventListener('push',function(e){
  e.waitUntil(fetch(self.YAWMI.worker+'/last').then(function(r){return r.json()}).catch(function(){return {title:'يومي',body:'تذكير'}}).then(function(m){
    return self.registration.showNotification(m.title,{body:m.body,icon:'icon-192.png',badge:'icon-192.png',tag:m.tag||'yawmi',renotify:true,dir:'rtl',lang:'ar'})}));
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window'}).then(function(l){return l.length?l[0].focus():self.clients.openWindow('./')}));
});
