/* The photos: reading and shrinking a picked image, the IndexedDB copy of each full photo, the asset upload queue, and packing them into the backup. */
export interface ImgStoreDeps {
  astP: any;
  dirty: any;
  idbP: any;
  migrating: any;
  moms: any;
  queue: any;
  render: any;
  saveLocal: any;
  toast: any;
  upBusy: any;
  upQ: any;
  upWarned: any;
  ver: any;
}

export function imgStore(D: ImgStoreDeps) {
function readImg(file,cb){
  var fr=new FileReader();
  fr.onerror=function(){cb(null)};
  fr.onload=function(){
    var im=new Image();
    im.onerror=function(){cb(null)};
    im.onload=function(){
      try{
        var u=null, tries=[[800,0.6],[800,0.45],[600,0.45],[480,0.4]];
        for(var ti=0; ti<tries.length; ti++){
          var sc=Math.min(1,tries[ti][0]/Math.max(im.width,im.height)), c=document.createElement('canvas');
          c.width=Math.max(1,Math.round(im.width*sc)); c.height=Math.max(1,Math.round(im.height*sc));
          var x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(im,0,0,c.width,c.height);
          u=c.toDataURL('image/jpeg',tries[ti][1]); if(u.length<=180000) break;
        }
        cb(u);
      }catch(e){cb(null)}
    };
    im.src=fr.result as string;
  };
  fr.readAsDataURL(file);
}
function idb(){
  if(!D.idbP) D.idbP=new Promise(function(ok,no){
    try{var r=indexedDB.open('yawmi-img',2);
      r.onupgradeneeded=function(){var d=r.result; if(!d.objectStoreNames.contains('f')) d.createObjectStore('f'); if(!d.objectStoreNames.contains('pdf')) d.createObjectStore('pdf')};
      r.onsuccess=function(){ok(r.result)}; r.onerror=function(){no(r.error)};
    }catch(e){no(e)}
  });
  return D.idbP;
}
function idbDo(mode,fn){
  return idb().then(function(db){return new Promise(function(ok,no){
    var tx=db.transaction('f',mode), q=fn(tx.objectStore('f'));
    tx.oncomplete=function(){ok(q&&q.result)}; tx.onerror=tx.onabort=function(){no(tx.error)};
  })});
}
function imgPut(id,u){return idbDo('readwrite',function(s){return s.put(u,id)})}
function imgGet(id){return idbDo('readonly',function(s){return s.get(id)}).catch(function(){return null})}
function imgDel(id){return idbDo('readwrite',function(s){return s.delete(id)}).catch(function(){})}
function scaleImg(src,max,q,cb){
  var im=new Image(); im.onerror=function(){cb(null)};
  im.onload=function(){try{
    var sc=Math.min(1,max/Math.max(im.width,im.height)), c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(im.width*sc)); c.height=Math.max(1,Math.round(im.height*sc));
    var x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(im,0,0,c.width,c.height);
    cb(c.toDataURL('image/jpeg',q));
  }catch(e){cb(null)}};
  im.src=src;
}
function readImg2(file,cb){
  var fr=new FileReader(); fr.onerror=function(){cb(null)};
  fr.onload=function(){
    scaleImg(fr.result,1600,0.8,function(full){
      if(!full) return cb(null);
      scaleImg(full,360,0.6,function(t){cb(t?{t:t,f:full}:null)});
    });
  };
  fr.readAsDataURL(file);
}
function assetsNs(){
  if(!D.astP) D.astP=Promise.resolve(window.claude&&window.claude.use?window.claude.use('assets'):null).catch(function(){return null});
  return D.astP;
}
function delAsset(a){assetsNs().then(function(as){if(as) return as.delete(a)}).catch(function(){})}
function dataBlob(u){var p=u.split(','), b=atob(p[1]), a=new Uint8Array(b.length); for(var i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return new Blob([a],{type:'image/jpeg'})}
function packFull(full,cb){
  scaleImg(full,1280,0.7,function(u){
    if(u&&u.length>340000) return scaleImg(full,1000,0.6,function(v){cb(v||u)});
    cb(u);
  });
}
function pumpUp(){
  if(D.upBusy||!D.upQ.length) return; D.upBusy=true;
  var id=D.upQ.shift(), done=function(){D.upBusy=false; setTimeout(pumpUp,300)};
  assetsNs().then(function(as){
    var m=D.moms[id]; if(!as||!m||m.aid||!m.img) return;
    var th=m.img;
    return imgGet(id).then(function(full){
      if(!full) return;
      return new Promise(function(ok){packFull(full,ok)}).then(function(u){
        if(!u) return;
        var blob=dataBlob(u);
        return as.list().then(function(l){
          var q=l.usage;
          if(q.files>=q.maxFiles||q.bytes+blob.size>q.maxBytes*0.9){
            if(!D.upWarned){D.upWarned=true; D.toast('مساحة الصور قربت تخلص')}
            D.upQ.length=0; return;
          }
          return as.upload(blob).then(function(r){
            var cur=D.moms[id];
            if(!cur||cur.img!==th||cur.aid){as.delete(r.id).catch(function(){}); return}
            cur.aid=r.id; cur.u=Date.now(); commitMom(id);
          });
        });
      });
    });
  }).catch(function(e){if(e&&e.code==='rate_limited') D.upQ.length=0}).then(done);
}
function backfill(){
  Object.keys(D.moms).forEach(function(i){var m=D.moms[i]; if(m.img&&!m.aid&&D.upQ.indexOf(i)<0) D.upQ.push(i)});
  pumpUp();
}
function blobData(b){return new Promise(function(ok,no){var fr=new FileReader(); fr.onload=function(){ok(fr.result)}; fr.onerror=no; fr.readAsDataURL(b)})}
function fullPhoto(m){
  return imgGet(m.id).then(function(u){
    if(u) return u;
    if(!m.aid) return null;
    return fetch('/_blob/'+m.aid).then(function(r){if(!r.ok) throw 0; return r.blob()}).then(blobData);
  }).catch(function(){return null});
}
function collectPhotos(){
  var ids=Object.keys(D.moms).filter(function(i){return D.moms[i].img}), p={}, bad=0, n=0;
  return new Promise(function(done){
    (function next(){
      if(n>=ids.length) return done({p:p,bad:bad});
      var batch=ids.slice(n,n+4); n+=4;
      Promise.all(batch.map(function(i){return fullPhoto(D.moms[i]).then(function(u){if(u) p[i]=u; else bad++})})).then(next);
    })();
  });
}
function migrateImgs(){
  Object.keys(D.moms).forEach(function(id){
    var m=D.moms[id], old=m.img;
    if(!old||old.length<60000||D.migrating[id]) return;
    D.migrating[id]=1;
    imgPut(id,old).then(function(){
      scaleImg(old,360,0.6,function(t){
        if(t&&D.moms[id]&&D.moms[id].img===old){D.moms[id].img=t; D.moms[id].u=Date.now(); commitMom(id); D.upQ.push(id); pumpUp()}
        D.migrating[id]=0;
      });
    }).catch(function(){D.migrating[id]=0});
  });
}
function commitMom(id){
  var k='m:'+id; D.ver[k]=(D.ver[k]||0)+1; D.dirty[k]=true; D.saveLocal(); D.queue(k); D.render();
}
  return { readImg, idb, idbDo, imgPut, imgGet, imgDel, scaleImg, readImg2, assetsNs, delAsset, dataBlob, packFull, pumpUp, backfill, blobData, fullPhoto, collectPhotos, migrateImgs, commitMom };
}
