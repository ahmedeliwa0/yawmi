declare const window: any;
declare const navigator: any;
declare const localStorage: any;

/* Ride measurement: the GPS trip tracker behind the ride box, and saving a finished ride.
   The TRIP object and its storage key stay on the page (actions and boot read them); the
   behaviour lives here and reaches the page through deps. */

export interface TripDeps {
  TRIP: any;
  TRIP_KEY: string;
  st(): any;
  ui(): any;
  gid(id: string): any;
  toast(msg: string): void;
  render(): void;
  dur(ms: number): string;
  clock(ms: number): string;
  num(n: any): string;
  esc(s: any): string;
  key(d: Date): string;
  rideCheck(km: number, mins: number): string | null;
  editDay(k: string): any;
  commit(what: string): void;
  uid(): string;
  r2(x: number): number;
  p2(n: number): string;
}

export function tNative(D: TripDeps){return !!(window.YawmiTrip&&window.YawmiTrip.start)}
/* What the phone actually says about the tracker: permission level, providers, fixes received.
   A ride that measures nothing used to look identical to a ride that measured fine. */
export function tDiag(D: TripDeps){return D.TRIP.diag||{}}
export function tApply(D: TripDeps, r){
  if(!r) return;
  if(typeof r.distM==='number') D.TRIP.dist=r.distM;
  if(r.points) D.TRIP.pts=r.points;
  if(r.lastFixAt) D.TRIP.fixAt=r.lastFixAt;
  if(r.accuracy!=null) D.TRIP.acc=r.accuracy;
  if(r.path&&window.YawmiMap&&r.path!==D.TRIP.npath){
    D.TRIP.npath=r.path;
    try{ var q=window.YawmiMap.dec(r.path); if(q&&q.length>=(D.TRIP.path||[]).length) D.TRIP.path=q }catch(e){}
  }
  D.TRIP.diag=r; tReadDiag(D);
}
export function tStatus(D: TripDeps, cb?){
  if(!tNative(D)||!window.YawmiTrip.status){ if(cb) cb(null); return }
  try{
    window.YawmiTrip.status().then(function(s){ D.TRIP.diag=s||null; tReadDiag(D); if(cb) cb(s) })
      .catch(function(){ if(cb) cb(null) });
  }catch(e){ if(cb) cb(null) }
}
export function tReadDiag(D: TripDeps){
  var s=tDiag(D), w='', hint='';
  if(s.fine===false&&s.coarse===true) w='الإدارة مسموح له بالموقع التقريبي بس — خليه «دقيق» من إعدادات الموقع.';
  else if(s.fine===false&&s.coarse===false) w='الإدارة مش مسموح له بالموقع — من إعدادات التطبيقات › الإدارة › الأذونات › الموقع.';
  else if(s.gpsOn===false&&s.netOn===false) w='الموقع مقفول من إعدادات الفون — مفيش قياس خالص.';
  else if(s.running&&s.subs===0&&!(s.startedAt&&Date.now()-s.startedAt<6000)) w='الفون مقالش للقياس يبدأ ('+(s.provErr||'مفيش اشتراك')+').';
  if(!w){
    if(s.bg===false) hint='لو الشاشة قفلت القياس ممكن يقف — من إعدادات الموقع اختار «السماح دائماً» للإدارة.';
    else if(s.batteryOk===false) hint='لو الفون بيوفّر بطارية جامد ممكن يوقف القياس — خلي الإدارة «بدون قيود».';
  }
  D.TRIP.warn=w; D.TRIP.hint=hint;
}
/* why a ride ended with nothing, in his words rather than a shrug */
export function tZeroWhy(D: TripDeps){
  var s=tDiag(D);
  var fixes=+s.fixes||0, rej=+s.rej||0, best=+s.best||0;
  if(!fixes&&!s.running&&!s.subs) return 'القياس مقامش أصلاً.';
  if(!fixes&&!s.subs) return 'الفون مقالش للقياس يبدأ'+(s.provErr?(' ('+s.provErr+')'):'')+'.';
  if(!fixes) return 'مفيش ولا إشارة GPS وصلت — اتأكد إن الموقع مفتوح وإن الإدارة مسموح له بيه.';
  if(rej>=fixes) return 'الإشارة كانت ضعيفة: '+fixes+' إشارة وكلها مرفوضة'+(best?(' (أحسن دقة '+Math.round(best)+' م)'):'')+'.';
  return 'وصلت '+fixes+' إشارة بس المسافة فضلت صفر.';
}
/* ending a ride: stop the service, then read its final total before the sheet is drawn — the
   WebView only polls every two seconds, so a ride the service did measure could still show 0 */
export function tEnd(D: TripDeps, cb){
  D.TRIP.on=false;
  if(D.TRIP.web!=null){try{navigator.geolocation.clearWatch(D.TRIP.web)}catch(e){} D.TRIP.web=null}
  if(tNative(D)&&window.YawmiTrip.stop){
    try{
      window.YawmiTrip.stop()
        .then(function(r){ tApply(D, r); return window.YawmiTrip.status?window.YawmiTrip.status():null })
        .then(function(s){ if(s){D.TRIP.diag=s;tReadDiag(D)} D.TRIP.endWhy=tZeroWhy(D); if(cb) cb() })
        .catch(function(){ D.TRIP.endWhy=tZeroWhy(D); if(cb) cb() });
      return;
    }catch(e){}
  }
  D.TRIP.endWhy=tZeroWhy(D);
  if(cb) cb();
}
export function tKm(D: TripDeps){return Math.max(0,D.TRIP.dist)/1000}
export function tElapsed(D: TripDeps){return D.st().rideStart?Math.max(0,(D.st().rideEnd||Date.now())-D.st().rideStart):0}
export function tAvg(D: TripDeps){var s=tElapsed(D); return (s>3000&&D.TRIP.dist>5)?(D.TRIP.dist/1000)/(s/3600000):null}
export function tRad(D: TripDeps, x){return x*Math.PI/180}
export function tM(D: TripDeps, a,b){var R=6371000,dLat=tRad(D, b.lat-a.lat),dLon=tRad(D, b.lon-a.lon);
  var q=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(tRad(D, a.lat))*Math.cos(tRad(D, b.lat))*Math.sin(dLon/2)*Math.sin(dLon/2);
  return 2*R*Math.asin(Math.min(1,Math.sqrt(q)))}
export function tSave(D: TripDeps){try{localStorage.setItem(D.TRIP_KEY,JSON.stringify({d:D.TRIP.dist,l:D.TRIP.last,p:D.TRIP.pts,a:D.TRIP.acc,f:D.TRIP.fixAt,s:D.st().rideStart,pt:(D.TRIP.path&&D.TRIP.path.length>1&&window.YawmiMap)?window.YawmiMap.enc(D.TRIP.path):''}))}catch(e){}}
export function tLoad(D: TripDeps){try{var o=JSON.parse(localStorage.getItem(D.TRIP_KEY)||'null'); if(o&&o.s&&o.s===D.st().rideStart){D.TRIP.dist=+o.d||0;D.TRIP.last=o.l||null;D.TRIP.pts=+o.p||0;D.TRIP.acc=(o.a==null?null:+o.a);D.TRIP.fixAt=+o.f||0; if(o.pt&&window.YawmiMap){try{D.TRIP.path=window.YawmiMap.dec(o.pt)}catch(e){}} if(!D.TRIP.path) D.TRIP.path=[]}}catch(e){}}
/* the shape of the ride, one point every 12 m; long rides are halved rather than clipped */
export function tPathAdd(D: TripDeps, lat,lon){
  if(!D.TRIP.path) D.TRIP.path=[];
  var p=D.TRIP.path[D.TRIP.path.length-1];
  if(p&&tM(D, {lat:p[0],lon:p[1]},{lat:lat,lon:lon})<12) return;
  D.TRIP.path.push([Math.round(lat*1e5)/1e5,Math.round(lon*1e5)/1e5]);
  if(D.TRIP.path.length>2500){
    var k=[],i=0; for(;i<D.TRIP.path.length;i+=2) k.push(D.TRIP.path[i]);
    k.push(D.TRIP.path[D.TRIP.path.length-1]); D.TRIP.path=k;
  }
}
/* one reading: throw away weak fixes, noise under 5 m, and jumps no bike makes */
export function tFix(D: TripDeps, lat,lon,acc,ts){
  acc=+acc; ts=+ts||Date.now();
  if(!(acc>0)||acc>25){D.TRIP.acc=acc||D.TRIP.acc; return}
  D.TRIP.acc=acc; D.TRIP.fixAt=ts;
  if(!D.TRIP.last){D.TRIP.last={lat:lat,lon:lon,t:ts}; tPathAdd(D, lat,lon); tSave(D); return}
  var d=tM(D, D.TRIP.last,{lat:lat,lon:lon}), dt=ts-D.TRIP.last.t;
  if(dt>0&&dt<3000&&d>60) return;
  if(dt>0&&d/dt>45) return;
  if(d<5) return;
  D.TRIP.dist+=d; D.TRIP.pts++; D.TRIP.last={lat:lat,lon:lon,t:ts};
  tPathAdd(D, lat,lon);
  tSave(D);
}
export function tNote(D: TripDeps){
  if(D.TRIP.err) return D.TRIP.err;
  if(D.TRIP.warn) return '⚠️ '+D.TRIP.warn;
  var s=tDiag(D);
  if(tNative(D)&&s.running){
    var bits=[];
    if(+s.fixes) bits.push('📡 '+s.fixes+' إشارة');
    else bits.push('📡 مفيش إشارة لسه');
    if(+s.rej) bits.push(s.rej+' مرفوضة');
    if(+s.best) bits.push('أحسن دقة '+Math.round(s.best)+' م');
    if(+s.retries) bits.push('جرّبت تاني '+s.retries+' مرة');
    if(s.bg!==false) bits.push('وبيكمل والشاشة مقفولة');
    return bits.join(' · ');
  }
  if(!D.TRIP.fixAt) return 'بنستنى إشارة GPS… سيب الموبايل في إيدك أو في جيبك بره';
  var t='📡 القياس شغال'+(D.TRIP.acc?(' · دقة '+Math.round(D.TRIP.acc)+' م'):'');
  if(tNative(D)) return t+' · بيكمل والشاشة مقفولة';
  return t+' · لو قفلت الشاشة أو خرجت من المتصفح القياس بيقف';
}
export function tStop(D: TripDeps){
  D.TRIP.on=false;
  if(D.TRIP.web!=null){try{navigator.geolocation.clearWatch(D.TRIP.web)}catch(e){} D.TRIP.web=null}
  if(tNative(D)&&window.YawmiTrip.stop){try{window.YawmiTrip.stop()}catch(e){}}
}
export function tPull(D: TripDeps){
  if(!tNative(D)||!window.YawmiTrip.stats) return;
  try{ window.YawmiTrip.stats().then(function(r){
    if(!r) return;
    tApply(D, r);
    if(r.running===false&&D.TRIP.on) D.TRIP.on=false;
  }).catch(function(){}) }catch(e){}
}
export function tWatch(D: TripDeps, fresh){
  D.TRIP.err='';
  if(tNative(D)){
    D.TRIP.src='native';
    try{
      window.YawmiTrip.start(fresh!==false).then(function(r){
        D.TRIP.on=true; tApply(D, r); tPull(D);
        setTimeout(function(){ tStatus(D, function(s){
          if(D.TRIP.warn) D.toast(D.TRIP.warn);
          else if(D.TRIP.hint&&fresh!==false) D.toast(D.TRIP.hint);
          if(D.ui().tab==='fun') D.render();
        }) }, 1200);
      }).catch(function(e){
        D.TRIP.on=false;
        D.TRIP.err='القياس مش شغال — '+(e&&e.message?e.message:'مفيش إذن للموقع')+'. اكتب المسافة بإيدك.';
        if(D.ui().tab==='fun') D.render();
      });
    }catch(e){D.TRIP.err='مفيش إذن للموقع — اكتب المسافة بإيدك'}
    return;
  }
  if(!navigator.geolocation){D.TRIP.err='الجهاز ده مش بيدّي موقع'; return}
  D.TRIP.src='web';
  try{
    D.TRIP.web=navigator.geolocation.watchPosition(function(p){
      D.TRIP.on=true; D.TRIP.err='';
      tFix(D, p.coords.latitude,p.coords.longitude,p.coords.accuracy,p.timestamp);
    },function(e){
      D.TRIP.on=false;
      D.TRIP.err=(e&&e.code===1)?'مفيش إذن للموقع. اكتب المسافة بإيدك.':'مش قادر أقرا الـ GPS دلوقتي';
      if(D.ui().tab==='fun') D.render();
    },{enableHighAccuracy:true,maximumAge:0,timeout:15000});
  }catch(e){D.TRIP.err='مش قادر أشغّل الـ GPS'}
}
export function tLive(D: TripDeps){
  var e=D.gid('rideDur');
  if(!e||!D.st().rideStart||D.st().rideEnd) return;
  e.textContent=D.dur(Date.now()-D.st().rideStart);
  var k=D.gid('rideKm'); if(k) k.textContent=D.num(tKm(D));
  var v=D.gid('rideSpd'); if(v){var a=tAvg(D); v.textContent=(a!=null?D.num(a):'—')}
  var n=D.gid('rideNote'); if(n){var t=tNote(D); if(n.textContent!==t) n.textContent=t}
}
export function tRideBox(D: TripDeps){
  var h='<div class="ridebox">';
  if(D.st().rideStart&&D.st().rideEnd){
    var mk=tKm(D), ma=tAvg(D);
    h+='<div class="muted" style="font-size:13px">'+(D.TRIP.dist>5?'القياس سجّل':'اكتب المسافة')+'</div><div class="rt num">'+D.dur(D.st().rideEnd-D.st().rideStart)+'</div>'+
      '<div class="muted num" style="font-size:13px;margin-bottom:8px">من '+D.clock(D.st().rideStart)+' إلى '+D.clock(D.st().rideEnd)+(D.TRIP.dist>5?(' · '+D.num(mk)+' كم'+(ma!=null?(' · '+D.num(ma)+' كم/س'):'')):'')+'</div>'+
      ((D.TRIP.path&&D.TRIP.path.length>1&&window.YawmiMap)?'<div class="rmap-inline" data-rmap="'+D.esc(window.YawmiMap.enc(D.TRIP.path))+'" data-h="190" style="height:190px"></div>':'')+
      '<div class="row" style="justify-content:center;align-items:flex-end"><div style="flex:0 1 130px;text-align:start"><label class="field-label" for="rdKm">المسافة (كم)</label><input type="text" id="rdKm" inputmode="decimal" placeholder="12.5" data-enter="saveride" autocomplete="off" value="'+(D.TRIP.dist>5?D.num(mk):'')+'"></div><button class="btn primary" data-act="saveride">احفظ الرحلة</button></div>'+
      '<div class="muted" style="font-size:12px;margin-top:6px">'+(D.TRIP.dist>5?'الأرقام دي من الـ GPS. لو عايز تعدّلها اكتب في الخانة.':((D.TRIP.endWhy||tZeroWhy(D))+' اكتب المسافة بإيدك.'))+'</div>'+
      (D.TRIP.dist>5?'':'<div style="margin-top:6px"><button class="btn ghost sm" data-act="openloc">إعدادات الموقع</button></div>')+
      '<div style="margin-top:10px"><button class="btn ghost sm" data-act="cancelride">إلغاء الرحلة</button></div>';
  }else if(D.st().rideStart){
    h+='<div class="muted" style="font-size:13px">الرحلة شغالة من <span class="num">'+D.clock(D.st().rideStart)+'</span></div>'+
      '<div class="odo num" style="margin:8px 0"><div><b id="rideKm">'+D.num(tKm(D))+'</b><span>كم</span></div><div><b id="rideDur">'+D.dur(Date.now()-D.st().rideStart)+'</b><span>الوقت</span></div><div><b id="rideSpd">'+(tAvg(D)!=null?D.num(tAvg(D)):'—')+'</b><span>كم/س</span></div></div>'+
      '<div class="muted" id="rideNote" style="font-size:12px;margin-bottom:10px">'+tNote(D)+'</div>'+
      '<button class="btn stop" data-act="endride">■ أنهي الرحلة</button>'+
      '<div style="margin-top:6px"><button class="btn ghost sm" data-act="cancelride">ضغطت ابدأ بالغلط</button></div>';
  }else{
    h+='<button class="btn primary" data-act="startride">▶ ابدأ الرحلة</button>'+
      '<div class="muted" style="font-size:12px;margin-top:8px">'+(tNative(D)?'المسافة والوقت والسرعة بيتقاسوا لوحدهم من الـ GPS، وبيكمّل والشاشة مقفولة':'المسافة والوقت بيتقاسوا لوحدهم من الـ GPS طول ما الشاشة مفتوحة')+'</div>';
  }
  return h+'</div>';
}
export function tFinishRide(D: TripDeps, km){
  var s=D.st().rideStart, e=D.st().rideEnd||Date.now(), sd=new Date(s), ed=new Date(e), tk=D.key(sd);
  var mins=Math.max(1,Math.min(Math.round((e-s)/60000),1440));
  var bad=D.rideCheck(km,mins); if(bad){D.toast(bad); D.commit('state'); return}
  var rec: any = {id:D.uid(),km:D.r2(Math.min(km,1000)),m:mins,s:D.p2(sd.getHours())+':'+D.p2(sd.getMinutes()),e:D.p2(ed.getHours())+':'+D.p2(ed.getMinutes())};
  if(D.TRIP.path&&D.TRIP.path.length>1&&window.YawmiMap){try{rec.p=window.YawmiMap.enc(D.TRIP.path)}catch(e){}}
  D.editDay(tk).bike.push(rec);
  D.st().rideStart=null; D.st().rideEnd=null; D.TRIP.path=[];
  ['bkKm','rdKm','bkH','bkM','bkS','bkE'].forEach(function(i){var el=D.gid(i); if(el) el.value=''});
  D.commit(tk); D.commit('state'); 
}
