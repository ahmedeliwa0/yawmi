/* ---------- small html builders ---------- */
function meter(label,color,valueTxt,pct){
  var w=Math.max(0,Math.min(100,pct||0));
  return '<div><div class="meter-h"><span><i class="dot" style="background:var('+color+')"></i>'+label+'</span><b class="num">'+valueTxt+'</b></div>'+
         '<div class="track"><span style="width:'+w+'%;background:var('+color+')"></span></div></div>';
}
function dayMeters(m,d,k?){
  k=k||ui.dayKey; var g=gw(k);
  var tTxt=d.tasks.length?(d.tasks.filter(function(t){return t.d}).length+' من '+d.tasks.length):'مفيش مهام';
  var tPct=d.tasks.length?d.tasks.filter(function(t){return t.d}).length/d.tasks.length*100:0;
  return '<div class="meters">'+
    meter('المهام','--task',tTxt,tPct)+
    meter('الصلاة','--pc-pray',prayN(d)+' من '+g.pray,Math.min(100,prayN(d)/g.pray*100))+'</div>';
}


/* ---------- exciting moments ---------- */
function normMom(d,id){
  d=d||{};
  return {id:String(d.id||id||uid()),k:String(d.k||''),t:String(d.t||''),at:String(d.at||''),img:(typeof d.img==='string'&&d.img.indexOf('data:image/')===0)?d.img:null,aid:(typeof d.aid==='string'&&/^[0-9a-f]{32}$/.test(d.aid))?d.aid:null,u:(typeof d.u==='number')?d.u:0};
}
function momsIn(keys){
  var set={}; keys.forEach(function(x){set[x]=1});
  return Object.keys(moms).map(function(i){return moms[i]}).filter(function(m){return set[m.k]}).sort(function(a,b){return a.k<b.k?-1:a.k>b.k?1:(a.at<b.at?-1:a.at>b.at?1:(a.u-b.u))});
}
function momItem(m,del){
  return '<li class="ni"><span class="notetime num">'+esc(m.at)+'</span><span class="tx">'+(m.t?'<span class="momtx">'+esc(m.t)+'</span>':'')+
    (m.img?'<img class="momimg" src="'+m.img+'" alt="صورة اللحظة" data-act="mombig" data-arg="'+m.id+'">':'')+'</span>'+
    (del?'<span class="mact"><button class="x" data-act="editmom" data-arg="'+m.id+'" aria-label="تعديل">✎</button><button class="x" data-act="delmom" data-arg="'+m.id+'" aria-label="احذف">×</button></span>':'')+'</li>';
}
function momBox(){
  var m=ui.momBig&&moms[ui.momBig]; if(!m||!m.img) return '';
  var lbc=ui.lbSeen?'':' lbin'; ui.lbSeen=true; return '<div class="lightbox'+lbc+'" data-act="momclose" role="dialog" aria-label="الصورة"><img src="'+((ui.momBigFor===m.id&&ui.momBigSrc)||m.img)+'" alt="صورة اللحظة"></div>';
}
function momPage(k){
  var list=momsIn([k]), ed=ui.momEdit&&moms[ui.momEdit], h='<div class="card">';
  if(!ui.momForm&&!ed){
    h+='<button class="btn primary sm" data-act="momnew">+ أضف الجديد</button>';
  }else{
    requestAnimationFrame(growMom); h+='<h2>'+(ed?'تعديل اللحظة':'لحظة جديدة')+'</h2><textarea id="momTx" rows="1" placeholder="اكتب اللحظة" aria-label="اللحظة">'+(ed?esc(ed.t):'')+'</textarea>'+
      '<div class="row" style="margin-top:8px"><label class="icon-btn" for="momCam" role="button" aria-label="كاميرا" title="كاميرا"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg></label><label class="icon-btn" for="momImg" role="button" aria-label="المعرض" title="المعرض"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5.5-5.5 4 4 2.5-2.5L21 18"/></svg></label><input type="file" id="momCam" accept="image/*" capture="environment" class="vh"><input type="file" id="momImg" accept="image/*" class="vh">'+
      (ui.momImg?'<button class="icon-btn" data-act="momrmimg" aria-label="شيل الصورة" title="شيل الصورة">✕</button>':'')+'</div>'+
      (ui.momImg?'<img class="momprev" src="'+ui.momImg+'" alt="الصورة المختارة">':'')+
      '<div class="row" style="margin-top:12px"><button class="btn primary" data-act="momsave">حفظ</button><button class="btn" data-act="momcancel">إلغاء</button></div>';
  }
  h+='</div><div class="dh">لحظات اليوم <span class="num">'+(list.length||'')+'</span></div>';
  h+=list.length?list.map(function(m){return '<div class="card ic mm"><ul class="list nt">'+momItem(m,true)+'</ul></div>'}).join(''):'<div class="card"><div class="empty">مفيش لحظات مسجلة في اليوم ده.</div></div>';
  return h+momBox();
}
function momsReview(keys,title){
  var all=momsIn(keys), h='<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><button class="btn sm" data-act="emback">› رجوع</button><div style="text-align:end"><b style="font-size:19px">لحظات مثيرة</b><div class="muted num" style="font-size:13px">'+title+' · '+all.length+' لحظة</div></div></div></div>';
  if(!all.length) return h+'<div class="card"><div class="empty">مفيش لحظات مسجلة في الفترة دي.</div></div>';
  keys.forEach(function(dk){
    var l=all.filter(function(m){return m.k===dk}); if(!l.length) return;
    h+='<div class="dh">'+longDate(dk)+' <span class="num">'+l.length+'</span></div>'+l.map(function(m){return '<div class="card ic mm"><ul class="list nt">'+momItem(m,false)+'</ul></div>'}).join('');
  });
  return h+momBox();
}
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
    im.src=fr.result;
  };
  fr.readAsDataURL(file);
}
/* ---------- moment photos: full image in IndexedDB, small thumbnail inside the synced doc ---------- */
var idbP=null, migrating={};
function idb(){
  if(!idbP) idbP=new Promise(function(ok,no){
    try{var r=indexedDB.open('yawmi-img',2);
      r.onupgradeneeded=function(){var d=r.result; if(!d.objectStoreNames.contains('f')) d.createObjectStore('f'); if(!d.objectStoreNames.contains('pdf')) d.createObjectStore('pdf')};
      r.onsuccess=function(){ok(r.result)}; r.onerror=function(){no(r.error)};
    }catch(e){no(e)}
  });
  return idbP;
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
/* full photos shared across devices through the artifact's asset store: one small file per photo, quota-checked, one upload at a time */
var astP=null, upQ=[], upBusy=false, upWarned=false;
function assetsNs(){
  if(!astP) astP=Promise.resolve(window.claude&&window.claude.use?window.claude.use('assets'):null).catch(function(){return null});
  return astP;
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
  if(upBusy||!upQ.length) return; upBusy=true;
  var id=upQ.shift(), done=function(){upBusy=false; setTimeout(pumpUp,300)};
  assetsNs().then(function(as){
    var m=moms[id]; if(!as||!m||m.aid||!m.img) return;
    var th=m.img;
    return imgGet(id).then(function(full){
      if(!full) return;
      return new Promise(function(ok){packFull(full,ok)}).then(function(u){
        if(!u) return;
        var blob=dataBlob(u);
        return as.list().then(function(l){
          var q=l.usage;
          if(q.files>=q.maxFiles||q.bytes+blob.size>q.maxBytes*0.9){
            if(!upWarned){upWarned=true; toast('مساحة الصور قربت تخلص')}
            upQ.length=0; return;
          }
          return as.upload(blob).then(function(r){
            var cur=moms[id];
            if(!cur||cur.img!==th||cur.aid){as.delete(r.id).catch(function(){}); return}
            cur.aid=r.id; cur.u=Date.now(); commitMom(id);
          });
        });
      });
    });
  }).catch(function(e){if(e&&e.code==='rate_limited') upQ.length=0}).then(done);
}
function backfill(){
  Object.keys(moms).forEach(function(i){var m=moms[i]; if(m.img&&!m.aid&&upQ.indexOf(i)<0) upQ.push(i)});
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
  var ids=Object.keys(moms).filter(function(i){return moms[i].img}), p={}, bad=0, n=0;
  return new Promise(function(done){
    (function next(){
      if(n>=ids.length) return done({p:p,bad:bad});
      var batch=ids.slice(n,n+4); n+=4;
      Promise.all(batch.map(function(i){return fullPhoto(moms[i]).then(function(u){if(u) p[i]=u; else bad++})})).then(next);
    })();
  });
}
/* old moments kept a big base64 image in localStorage: move it to IndexedDB and keep only a thumbnail */
function migrateImgs(){
  Object.keys(moms).forEach(function(id){
    var m=moms[id], old=m.img;
    if(!old||old.length<60000||migrating[id]) return;
    migrating[id]=1;
    imgPut(id,old).then(function(){
      scaleImg(old,360,0.6,function(t){
        if(t&&moms[id]&&moms[id].img===old){moms[id].img=t; moms[id].u=Date.now(); commitMom(id); upQ.push(id); pumpUp()}
        migrating[id]=0;
      });
    }).catch(function(){migrating[id]=0});
  });
}
function commitMom(id){
  var k='m:'+id; ver[k]=(ver[k]||0)+1; dirty[k]=true; saveLocal(); queue(k); render();
}
