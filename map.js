/* الإدارة — خريطة مسار الرحلة.
   MapLibre GL مع بلاطات مفتوحة بلا مفتاح ولا فلوس (OpenFreeMap).
   لو الستايل مش وصل: بلاطات OSM عادية. لو المكتبة نفسها مش وصلت: المسار مرسوم على كانفس.
   مفيش Google Maps SDK ومفيش مفتاح ومفتاح فاتورة. */
(function(){
'use strict';

var VER='4.7.1';
var CDN=['https://cdn.jsdelivr.net/npm/maplibre-gl@'+VER+'/dist/','https://unpkg.com/maplibre-gl@'+VER+'/dist/'];
var VEC='https://tiles.openfreemap.org/styles/dark';
var RASTER={version:8,
  sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© OpenStreetMap'}},
  layers:[{id:'bg',type:'background',paint:{'background-color':'#0F1720'}},
          {id:'osm',type:'raster',source:'osm',paint:{'raster-opacity':0.78,'raster-saturation':-0.5,'raster-contrast':0.1,'raster-brightness-max':0.6}}]};

/* ---------- polyline codec (Google encoded, precision 1e5) ---------- */
function enc(pts){
  var out='',i=0,plat=0,plon=0;
  for(;i<pts.length;i++){
    var lat=Math.round(pts[i][0]*1e5), lon=Math.round(pts[i][1]*1e5);
    out+=chunk(lat-plat)+chunk(lon-plon); plat=lat; plon=lon;
  }
  return out;
}
function chunk(v){
  v=v<0?~(v<<1):(v<<1); var s='';
  while(v>=0x20){ s+=String.fromCharCode((0x20|(v&0x1f))+63); v>>=5 }
  return s+String.fromCharCode(v+63);
}
function dec(str){
  var pts=[],i=0,lat=0,lon=0,n=str.length,b,r,sh;
  while(i<n){
    sh=0; r=0;
    do{ b=str.charCodeAt(i++)-63; r|=(b&0x1f)<<sh; sh+=5 }while(b>=0x20);
    lat+=(r&1)?~(r>>1):(r>>1);
    sh=0; r=0;
    do{ b=str.charCodeAt(i++)-63; r|=(b&0x1f)<<sh; sh+=5 }while(b>=0x20);
    lon+=(r&1)?~(r>>1):(r>>1);
    pts.push([lat/1e5,lon/1e5]);
  }
  return pts;
}

/* ---------- helpers ---------- */
function cssv(n,d){ try{ var v=getComputedStyle(document.body).getPropertyValue(n).trim(); return v||d }catch(e){ return d } }
function pal(){ return {fun:cssv('--accent','#D9A566'),accent:cssv('--accent','#D9A566'),ink:cssv('--ink','#ECE6DC'),muted:cssv('--muted','#a9a8a7'),surface:cssv('--surface','#1A2533'),line:cssv('--line','#3a424e'),bg:cssv('--bg','#0F1720'),ink2:cssv('--ink2','#cbc7c1')} }
function alpha(hex,a){
  var h=hex.slice(1), n=parseInt(h.length===3?h.replace(/./g,'$&$&'):h,16);
  return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';
}
function esc(s){ return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}) }
function bounds(pts){
  var w=pts[0][1],e=w,s=pts[0][0],n=s,i;
  for(i=1;i<pts.length;i++){ var p=pts[i]; if(p[1]<w)w=p[1]; if(p[1]>e)e=p[1]; if(p[0]<s)s=p[0]; if(p[0]>n)n=p[0] }
  return [[w,s],[e,n]];
}
function dist(a,b){
  var R=6371000,r=Math.PI/180,dlat=(b[0]-a[0])*r,dlon=(b[1]-a[1])*r;
  var q=Math.sin(dlat/2)*Math.sin(dlat/2)+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dlon/2)*Math.sin(dlon/2);
  return 2*R*Math.asin(Math.min(1,Math.sqrt(q)));
}
/* يقلّل النقط للمشاركة: بداية + نهاية + 8 في النص */
function gmaps(pts){
  if(!pts||pts.length<2) return '';
  var s=pts[0], e=pts[pts.length-1];
  var n=Math.min(8,Math.max(0,pts.length-2)), wps=[], i, p;
  for(i=1;i<=n;i++){ p=pts[Math.round(i*(pts.length-1)/(n+1))]; wps.push(p[0].toFixed(5)+','+p[1].toFixed(5)) }
  var u='https://www.google.com/maps/dir/?api=1&travelmode=bicycling'+
        '&origin='+s[0].toFixed(5)+','+s[1].toFixed(5)+
        '&destination='+e[0].toFixed(5)+','+e[1].toFixed(5);
  if(wps.length) u+='&waypoints='+wps.join('|');
  return u;
}

/* ---------- stylesheet (once) ---------- */
function style(){
  if(document.getElementById('rmapCss')) return;
  var s=document.createElement('style'); s.id='rmapCss';
  s.textContent=[
    '.rmap-c{position:relative;width:100%;height:100%;min-height:120px;overflow:hidden;border-radius:16px;background:var(--bg,#0F1720)}',
    '.rmap-c canvas{outline:none}',
    '.rmap-inline{position:relative;width:100%;border:1px solid color-mix(in srgb,var(--fun) 34%,transparent);border-radius:16px;overflow:hidden;margin:0 0 12px;background:var(--bg,#0F1720)}',
    '.rmap-pin{position:relative;width:15px;height:15px;border-radius:50%;box-shadow:0 0 0 3px color-mix(in srgb,var(--shadow-ink,#0F1720) 80%,transparent),0 0 0 4.5px color-mix(in srgb,var(--ink,#ECE6DC) 24%,transparent),0 5px 12px color-mix(in srgb,var(--shadow-ink,#0F1720) 55%,transparent)}',
    '.rmap-pin.s{background:var(--accent,#D9A566)}',
    '.rmap-pin.e{background:var(--ink,#ECE6DC)}',
    '.rmap-pin.e:after{content:"";position:absolute;inset:4.5px;border-radius:50%;background:color-mix(in srgb,var(--shadow-ink,#0F1720) 85%,transparent)}',
    '.rmap-pin.s:after{content:"";position:absolute;inset:4.5px;border-radius:50%;background:color-mix(in srgb,var(--shadow-ink,#0F1720) 75%,transparent)}',
    '.rmap-cred{position:absolute;bottom:4px;inset-inline-start:6px;font:500 9px/1 var(--font-body,system-ui);color:color-mix(in srgb,var(--ink,#ECE6DC) 50%,transparent);background:color-mix(in srgb,var(--shadow-ink,#0F1720) 42%,transparent);border-radius:4px;padding:2px 4px;pointer-events:none;letter-spacing:.2px}',
    '.rmap-tag{font:600 11px/1 var(--font-body,system-ui);color:var(--bg,#0F1720);background:var(--ink,#ECE6DC);border-radius:6px;padding:3px 6px;box-shadow:0 2px 8px color-mix(in srgb,var(--shadow-ink,#0F1720) 40%,transparent)}',
    '.rmap-note{position:absolute;inset-inline:0;bottom:0;padding:6px 8px;font:500 11px/1.4 var(--font-body,system-ui);color:color-mix(in srgb,var(--ink,#ECE6DC) 75%,transparent);background:linear-gradient(to top,color-mix(in srgb,var(--shadow-ink,#0F1720) 85%,transparent),color-mix(in srgb,var(--shadow-ink,#0F1720) 0%,transparent));text-align:center;pointer-events:none}',
    '.rmapb{position:fixed;inset:0;z-index:70;background:color-mix(in srgb,var(--shadow-ink,#0F1720) 55%,transparent);display:flex;align-items:flex-end;justify-content:center}',
    '.rmapb .rmaps{width:100%;max-width:720px;background:var(--surface,#1A2533);border:1px solid var(--line,#3a424e);border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px}',
    '.rmapb .rmap-h{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.rmapb h3{margin:0;font-size:16px;font-weight:600;color:var(--ink,#ECE6DC)}',
    '.rmapb .rmap-x{width:44px;height:44px;border-radius:16px;border:1px solid var(--line,#3a424e);background:transparent;color:var(--ink2,#cbc7c1);font-size:20px;line-height:1}',
    '.rmapb .rmap-meta{font-size:13px;color:var(--ink2,#cbc7c1)}',
    '.rmapb #rmapC{height:min(46vh,320px);min-height:200px}',
    '.rmapb .rmap-acts{display:flex;gap:8px}',
    '.rmapb .rmap-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line,#3a424e);background:var(--surface,#1A2533);color:var(--ink,#ECE6DC);border-radius:16px;padding:11px 12px;font:500 15px var(--font-body,system-ui);text-decoration:none}',
    '.rmapb .rmap-btn.primary{background:var(--primary-fill,#D9A566);border-color:var(--primary-border,transparent);color:var(--primary-text,#0F1720)}',
    '.rmapb .rmap-attr{font-size:11px;color:var(--muted,#a9a8a7);text-align:center}'
  ].join('');
  document.head.appendChild(s);
}

/* ---------- maplibre, once, with a second CDN and a timeout ---------- */
var lib=null;
function loadLib(){
  if(lib) return lib;
  lib=new Promise(function(res,rej){
    var i=0, done=false;
    function fail(e){ if(done) return; done=true; lib=null; rej(e) }
    function next(){
      if(i>=CDN.length) return fail(new Error('cdn'));
      var base=CDN[i++];
      var css=document.createElement('link'); css.rel='stylesheet'; css.href=base+'maplibre-gl.css';
      document.head.appendChild(css);
      var s=document.createElement('script'); s.async=true; s.src=base+'maplibre-gl.js';
      s.onload=function(){
        if(done) return;
        var M=window.maplibregl;
        if(!M){ return next() }
        if(M.supported&&!M.supported()) return fail(new Error('nogl'));
        done=true; res(M);
      };
      s.onerror=function(){ try{ s.remove() }catch(e){} next() };
      document.head.appendChild(s);
    }
    next();
    setTimeout(function(){ if(!done) fail(new Error('timeout')) },20000);
  });
  return lib;
}

/* ---------- بلاطات OSM على كانفس: الخطة البديلة لما الفيكتور مش موجود ----------
   نفس بلاطات openstreetmap.org العادية، بس بفلتر بيغمّقها عشان تليق مع التطبيق،
   والمسار بيترسم فوقها بنفس الشكل. مفيش WebGL ومفيش مكتبة. */
var TILE='https://tile.openstreetmap.org/{z}/{x}/{y}.png';
function prj(lat,lon,z){
  var sc=Math.pow(2,z), r=lat*Math.PI/180;
  return [(lon+180)/360*sc, (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*sc];
}
function tileMap(el,pts,opt){
  opt=opt||{};
  var W=Math.max(140,el.clientWidth||320), H=Math.max(120,el.clientHeight||200);
  var dpr=Math.min(2,window.devicePixelRatio||1), P=pal();
  var cv=document.createElement('canvas');
  cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr);
  cv.style.cssText='width:100%;height:100%;display:block;background:var(--bg,#0F1720)';
  var g=cv.getContext('2d');
  if(!g){ flat(el,pts); return }
  g.scale(dpr,dpr);
  el.innerHTML=''; el.appendChild(cv); credit(el);
  var xs=pts.map(function(p){return p[1]}), ys=pts.map(function(p){return p[0]});
  var w=Math.min.apply(null,xs), e=Math.max.apply(null,xs), so=Math.min.apply(null,ys), n=Math.max.apply(null,ys);
  var pad=24, z=17, A, B;
  for(;z>=5;z--){
    A=prj(n,w,z); B=prj(so,e,z);
    if((B[0]-A[0])*256<=W-pad*2&&(B[1]-A[1])*256<=H-pad*2) break;
  }
  if(z<5) z=5;
  A=prj(n,w,z); B=prj(so,e,z);
  var spanX=(B[0]-A[0])*256, spanY=(B[1]-A[1])*256;
  var ox=A[0]*256-(W-spanX)/2, oy=A[1]*256-(H-spanY)/2;
  var n2=Math.pow(2,z), tiles={}, total=0, got=0, dead=false;
  var tx0=Math.floor(ox/256), tx1=Math.floor((ox+W)/256), ty0=Math.floor(oy/256), ty1=Math.floor((oy+H)/256);
  for(var tx=tx0;tx<=tx1;tx++) for(var ty=ty0;ty<=ty1;ty++){
    if(ty<0||ty>=n2) continue;
    var k=tx+':'+ty; total++;
    (function(tx,ty,k){
      var im=new Image();
      im.crossOrigin='anonymous';
      im.onload=function(){ tiles[k]=im; got++; paint() };
      im.onerror=function(){ got++; paint() };
      im.src=TILE.replace('{z}',z).replace('{x}',((tx%n2)+n2)%n2).replace('{y}',ty);
    })(tx,ty,k);
  }
  function px(p){ var q=prj(p[0],p[1],z); return [q[0]*256-ox,q[1]*256-oy] }
  function paint(){
    if(dead) return;
    g.save();
    g.fillStyle=P.bg; g.fillRect(0,0,W,H);
    g.filter=document.documentElement.dataset.appearance==='dawn'?'saturate(.42)':'invert(1) hue-rotate(180deg) brightness(.92) contrast(.92) saturate(.28)';
    for(var k in tiles){
      if(!Object.prototype.hasOwnProperty.call(tiles,k)) continue;
      var a=k.split(':');
      g.drawImage(tiles[k],(+a[0])*256-ox,(+a[1])*256-oy,256,256);
    }
    g.filter='none';
    g.lineCap='round'; g.lineJoin='round';
    function path(){
      g.beginPath();
      for(var i=0;i<pts.length;i++){ var q=px(pts[i]); i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]) }
    }
    g.strokeStyle=P.fun; g.globalAlpha=.16; g.lineWidth=12; path(); g.stroke();
    g.globalAlpha=1; g.strokeStyle=alpha(P.bg,.6); g.lineWidth=7; path(); g.stroke();
    g.strokeStyle=P.fun; g.lineWidth=4; path(); g.stroke();
    [[pts[0],P.accent],[pts[pts.length-1],P.fun]].forEach(function(d){
      var q=px(d[0]);
      g.beginPath(); g.arc(q[0],q[1],7,0,Math.PI*2); g.fillStyle=alpha(P.bg,.85); g.fill();
      g.beginPath(); g.arc(q[0],q[1],4.5,0,Math.PI*2); g.fillStyle=d[1]; g.fill();
    });
    g.restore();
    if(got<total) return;
    var ok=Object.keys(tiles).length>0;
    if(!ok&&!dead){ dead=true; flat(el,pts) }
  }
  paint();
  setTimeout(function(){ if(!Object.keys(tiles).length&&!dead){ dead=true; flat(el,pts) } },8000);
}

/* ---------- canvas fallback: المسار من غير خريطة ---------- */
function flat(el,pts){
  var W=Math.max(120,el.clientWidth||320), H=Math.max(120,el.clientHeight||200);
  var dpr=Math.min(2,window.devicePixelRatio||1), P=pal();
  var c=document.createElement('canvas');
  c.width=Math.round(W*dpr); c.height=Math.round(H*dpr);
  c.style.width='100%'; c.style.height='100%'; c.style.display='block';
  var g=c.getContext('2d'); if(!g) return;
  g.scale(dpr,dpr);
  g.fillStyle=P.bg; g.fillRect(0,0,W,H);
  g.strokeStyle=alpha(P.ink,.05); g.lineWidth=1;
  for(var x=0;x<W;x+=28){ g.beginPath(); g.moveTo(x+.5,0); g.lineTo(x+.5,H); g.stroke() }
  for(var y=0;y<H;y+=28){ g.beginPath(); g.moveTo(0,y+.5); g.lineTo(W,y+.5); g.stroke() }
  var xs=pts.map(function(p){return p[1]}), ys=pts.map(function(p){return p[0]});
  var w=Math.min.apply(null,xs), e=Math.max.apply(null,xs), s=Math.min.apply(null,ys), n=Math.max.apply(null,ys);
  var pad=22, sx=(W-pad*2)/Math.max(1e-9,e-w), sy=(H-pad*2)/Math.max(1e-9,n-s), k=Math.min(sx,sy);
  var ox=(W-(e-w)*k)/2, oy=(H-(n-s)*k)/2;
  function px(p){ return [ox+(p[1]-w)*k, H-(oy+(p[0]-s)*k)] }
  function path(){
    g.beginPath();
    for(var i=0;i<pts.length;i++){ var q=px(pts[i]); i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]) }
  }
  g.lineCap='round'; g.lineJoin='round';
  g.strokeStyle=P.fun; g.globalAlpha=.18; g.lineWidth=11; path(); g.stroke();
  g.globalAlpha=1; g.strokeStyle=alpha(P.bg,.55); g.lineWidth=7; path(); g.stroke();
  g.strokeStyle=P.fun; g.lineWidth=4; path(); g.stroke();
  function dot(p,col){
    var q=px(p);
    g.beginPath(); g.arc(q[0],q[1],7,0,Math.PI*2); g.fillStyle=alpha(P.bg,.85); g.fill();
    g.beginPath(); g.arc(q[0],q[1],4.5,0,Math.PI*2); g.fillStyle=col; g.fill();
  }
  dot(pts[0],P.accent); dot(pts[pts.length-1],P.fun);
  var d=document.createElement('div'); d.className='rmap-note';
  d.textContent='الخريطة محتاجة نت — ده شكل المسار';
  el.appendChild(c); el.appendChild(d);
}

/* ---------- live maps ---------- */
var live=[];
function track(m,el){ live.push({m:m,el:el}) }
function sweep(){
  live=live.filter(function(x){
    if(x.el&&document.body.contains(x.el)) return true;
    try{ x.m.remove() }catch(e){}
    return false;
  });
}

/* الستايل بيتجاب الأول: لو مش موجود بنبدأ على بلاطات OSM من غير ما نجرب الفيكتور أصلاً */
function pickStyle(url){
  if(url&&typeof url==='object') return Promise.resolve(url);
  var u=url||VEC;
  return fetch(u,{cache:'no-store'}).then(function(r){
    if(!r.ok) throw new Error('style '+r.status);
    return r.json();
  }).catch(function(){ return null });
}

function mount(el,pts,opt){
  opt=opt||{};
  if(!el||!pts||pts.length<2) return;
  style(); sweep();
  el.classList.add('rmap-c');
  if(opt.h) el.style.height=opt.h+'px';
  var P=pal();
  Promise.all([loadLib(),pickStyle(opt.style)]).then(function(r){
    var ML=r[0], STY=r[1];
    if(!document.body.contains(el)) return;
    if(el.getAttribute('data-rm')==='1') return;
    if(!STY){ tileMap(el,pts,opt); return }
    el.setAttribute('data-rm','1');
    var m;
    try{
      m=new ML.Map({
        container:el, style:STY, attributionControl:false,
        dragRotate:false, pitchWithRotate:false, touchPitch:false,
        maxZoom:17.5, minZoom:5, fadeDuration:120,
        interactive:opt.lock!==true
      });
    }catch(e){ flat(el,pts); return }
    track(m,el); credit(el); el.__map=m;
    try{ m.fitBounds(bounds(pts),{padding:opt.pad||34,duration:0,maxZoom:16.2}) }catch(e){}
    var ready=false, swapped=false, t=setTimeout(function(){
      if(ready) return;
      try{ m.remove() }catch(e){}
      tileMap(el,pts,opt);
    },9000);
    function swap(){
      if(swapped) return; swapped=true;
      try{ m.remove() }catch(e){}
      tileMap(el,pts,opt);
    }
    m.on('style.load',function(){
      if(!ready){ ready=true; clearTimeout(t) }
      if(opt.look!==false) restyle(m,opt,P);
      draw(m,pts,P);
    });
    m.on('error',function(){ if(!ready) swap() });
  }).catch(function(){ flat(el,pts) });
}

/* الستايل المفتوح بيبقى غامق أوي في الشارع: بنرفع الطرق شوية وبنخلي الأسماء بالعربي.
   لو الستايل اتغير عندهم ومبقاش فيه الطبقات دي، السطر بيتجاهل نفسه */
function paintMap(P){ return {
  'background':['background-color',P.bg],
  'water':['fill-color',P.surface],
  'landuse_residential':['fill-color',alpha(P.ink,.015)],
  'landcover_wood':['fill-color',alpha(P.ink,.02)],
  'landuse_park':['fill-color',alpha(P.ink,.05)],
  'building':['fill-color',alpha(P.ink,.05)],
  'waterway':['line-color',alpha(P.ink,.25)],
  'highway_path':['line-color',alpha(P.ink,.08)],
  'highway_minor':['line-color',alpha(P.ink,.145)],
  'highway_major_subtle':['line-color',alpha(P.ink,.06)],
  'highway_major_casing':['line-color',alpha(P.ink,.26)],
  'highway_major_inner':['line-color',alpha(P.ink,.17)],
  'highway_motorway_subtle':['line-color',alpha(P.ink,.06)],
  'highway_motorway_casing':['line-color',alpha(P.ink,.30)],
  'highway_motorway_inner':['line-color',alpha(P.ink,.25)],
  'railway':['line-color',alpha(P.ink,.09)],
  'railway_dashline':['line-color',alpha(P.bg,.9)]
}; }
function restyle(m,opt,P){
  try{
    var st=m.getStyle(); if(!st||!st.layers) return;
    var n=0, LOOK=paintMap(P);
    st.layers.forEach(function(l){
      var i=l.id;
      if(LOOK[i]&&(l.type==='line'||l.type==='fill'||l.type==='background')){
        if(!l.paint) l.paint={};
        l.paint[LOOK[i][0]]=LOOK[i][1]; n++;
        return;
      }
      if(l.type!=='symbol'||!l.layout||!l.layout['text-field']) return;
      if(opt.ar!==false) l.layout['text-field']=['coalesce',['get','name:ar'],['get','name:latin'],['get','name']];
      if(!l.paint) l.paint={};
      if(/^highway_name/.test(i)) l.paint['text-color']=alpha(P.ink,.42);
      else if(/^place_/.test(i)) l.paint['text-color']=alpha(P.ink,.66);
      else if(/^water_name/.test(i)) l.paint['text-color']=alpha(P.ink,.7);
      l.paint['text-halo-color']=alpha(P.bg,.85);
      l.paint['text-halo-width']=1.1;
      n++;
    });
    if(n) m.setStyle(st,{diff:true});
  }catch(e){}
}
/* الترخيص لازم يبان مع الخريطة نفسها */
function credit(el){
  if(el.querySelector('.rmap-cred')) return;
  var d=document.createElement('div');
  d.className='rmap-cred'; d.textContent='© OpenStreetMap';
  el.appendChild(d);
}

function draw(m,pts,P){
  if(m.getSource('ride')) return;
  var co=pts.map(function(p){ return [p[1],p[0]] });
  m.addSource('ride',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:co}}});
  m.addLayer({id:'ride-halo',type:'line',source:'ride',
    layout:{'line-cap':'round','line-join':'round'},
    paint:{'line-color':P.fun,'line-width':['interpolate',['linear'],['zoom'],9,9,14,16,17,22],'line-opacity':0.15,'line-blur':7}});
  m.addLayer({id:'ride-case',type:'line',source:'ride',
    layout:{'line-cap':'round','line-join':'round'},
    paint:{'line-color':alpha(P.bg,.62),'line-width':['interpolate',['linear'],['zoom'],9,5,14,7.4,17,9.6]}});
  m.addLayer({id:'ride-line',type:'line',source:'ride',
    layout:{'line-cap':'round','line-join':'round'},
    paint:{'line-color':P.fun,'line-width':['interpolate',['linear'],['zoom'],9,3,14,4.4,17,6]}});
  pin(m,pts[0],'s');
  pin(m,pts[pts.length-1],'e');
}

function pin(m,p,kind){
  var el=document.createElement('div'); el.className='rmap-pin '+kind;
  try{ new window.maplibregl.Marker({element:el,anchor:'center'}).setLngLat([p[1],p[0]]).addTo(m) }catch(e){}
}

/* ---------- the sheet ---------- */
function close(){
  var b=document.getElementById('rmapBox');
  if(b&&b.parentNode) b.parentNode.removeChild(b);
  sweep();
}
function open(o){
  o=o||{};
  var pts=o.pts||[];
  if(pts.length<2){ return false }
  style(); close();
  var g=gmaps(pts);
  var box=document.createElement('div');
  box.id='rmapBox'; box.className='rmapb';
  box.innerHTML='<div class="rmaps" role="dialog" aria-label="مسار الرحلة">'+
    '<div class="rmap-h"><h3>'+esc(o.title||'مسار الرحلة')+'</h3><button class="rmap-x" type="button" aria-label="اقفل">×</button></div>'+
    (o.meta?'<div class="rmap-meta">'+esc(o.meta)+'</div>':'')+
    '<div class="rmap-c" id="rmapC"></div>'+
    '<div class="rmap-acts">'+
      (g?'<a class="rmap-btn primary" href="'+esc(g)+'" target="_blank" rel="noopener">افتحها في جوجل ماب</a>':'')+
      '<button class="rmap-btn" type="button" data-rmx="1">اقفل</button>'+
    '</div>'+
    '<div class="rmap-attr">خرائط OpenFreeMap · بيانات © OpenStreetMap</div>'+
  '</div>';
  document.body.appendChild(box);
  box.querySelector('.rmap-x').onclick=close;
  Array.prototype.forEach.call(box.querySelectorAll('[data-rmx]'),function(b){ b.onclick=close });
  box.addEventListener('click',function(e){ if(e.target===box) close() });
  requestAnimationFrame(function(){ mount(document.getElementById('rmapC'),pts,{pad:26}) });
  return true;
}

/* ---------- what index.html calls after every render ---------- */
function autoMount(){
  var els=document.querySelectorAll('[data-rmap]');
  Array.prototype.forEach.call(els,function(el){
    if(el.getAttribute('data-rmq')==='1') return;
    var pts=dec(el.getAttribute('data-rmap')||'');
    if(pts.length<2) return;
    el.setAttribute('data-rmq','1');
    if(el.clientHeight<80) el.style.height=(el.getAttribute('data-h')||200)+'px';
    mount(el,pts,{});
  });
}

window.YawmiMap={
  enc:enc, dec:dec, gmaps:gmaps, open:open, close:close, mount:mount, autoMount:autoMount,
  dist:dist, RASTER:RASTER, VEC:VEC, ready:function(){ return !!window.maplibregl }
};
})();
