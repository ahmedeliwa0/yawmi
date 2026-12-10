/* ---------- metrics ---------- */
var DEF={pray:5,taskRate:80};
function gBase(){return {pray:Math.min(5,goals.pray||DEF.pray),taskRate:Math.min(100,goals.taskRate||DEF.taskRate)}}
function pick(map,k){var b=null; Object.keys(map||{}).forEach(function(x){if(x<=k&&(b===null||x>b)) b=x}); return b}
function gw(k){var b=pick(goals.w,weekStart(k||todayKey())); var o=Object.assign(gBase(),b?goals.w[b]:{}); o.taskRate=Math.min(100,o.taskRate); o.pray=Math.min(5,o.pray); return o}
function pKey(mode,a){return mode==='week'?weekStart(a):mode==='month'?a.slice(0,7):a.slice(0,4)}
function nextKey(mode,pk){if(mode==='week') return addDays(pk,7); if(mode==='month'){var y=+pk.slice(0,4),m=+pk.slice(5,7); return m===12?(y+1)+'-01':y+'-'+p2(m+1)} return String(+pk+1)}
function periodKeys(mode,a){
  var o=[],y=+a.slice(0,4);
  if(mode==='week'){var st=weekStart(a); for(var i=0;i<7;i++) o.push(addDays(st,i)); return o}
  if(mode==='month'){var m=+a.slice(5,7)-1; for(var j=1;j<=daysIn(y,m);j++) o.push(y+'-'+p2(m+1)+'-'+p2(j)); return o}
  for(var mm=0;mm<12;mm++) for(var dd=1;dd<=daysIn(y,mm);dd++) o.push(y+'-'+p2(mm+1)+'-'+p2(dd));
  return o;
}
function gRes(mode,pk){
  var bag=mode==='week'?goals.w:mode==='month'?goals.m:goals.y, b=pick(bag,pk);
  if(mode==='week') return {v:Object.assign(gBase(),b?bag[b]:{}),explicit:!!b,own:b===pk,from:b};
  var g=gw(mode==='month'?pk+'-15':pk+'-07-01'), n=mode==='month'?daysIn(+pk.slice(0,4),+pk.slice(5,7)-1):365;
  var d={pray:g.pray,taskRate:g.taskRate};
  return {v:Object.assign(d,b?bag[b]:{}),explicit:!!b,own:b===pk,from:b};
}
function setGoal(f,v){
  var mode=ui.gMode, pk=pKey(mode,ui.gAnchor), bag=mode==='week'?'w':mode==='month'?'m':'y';
  goals[bag]=goals[bag]||{};
  var nx=nextKey(mode,pk);
  // freeze the next period at its old values, so changing this one never rewrites periods that already passed
  if(nx<=pKey(mode,todayKey())&&!goals[bag][nx]) goals[bag][nx]=Object.assign({},gRes(mode,nx).v);
  var r=goals[bag][pk]||Object.assign({},gRes(mode,pk).v); r[f]=v; goals[bag][pk]=r;
  goals.u=Date.now(); saveLocal();
}
function hrs(min){
  if(!min) return '0 س';
  if(min<60) return Math.round(min)+' د';
  var h=Math.round(min/6)/10;
  return String(h).replace(/\.0$/,'')+' س';
}
function num(n){return String(Math.round(n*10)/10).replace(/\.0$/,'')}
function dayM(k){
  var d=days[k]; if(!d) return {tracked:false};
  var pn=prayN(d), hasTasks=d.tasks.length>0;
  if(!hasTasks&&!pn) return {tracked:false};
  var g=gw(k), done=d.tasks.filter(function(t){return t.d}).length;
  var tasks=hasTasks?Math.min(1,(done/d.tasks.length)/(g.taskRate/100)):null;
  var pray=Math.min(1,pn/g.pray);
  var parts=[pray]; if(tasks!=null) parts.push(tasks);
  var score=parts.reduce(function(a,b){return a+b},0)/parts.length*100;
  return {tracked:true,score:score,pray:pray,tasks:tasks,done:done,total:d.tasks.length,prayN:pn};
}
function prayProg(A,keys,g){
  var el=elapsedN(keys), want=g*el;
  return {txt:A.pray+' صلاة (هدفك '+num(g)+' في اليوم)', pct:want?Math.min(100,A.pray/want*100):0};
}
function glowC(x){if(x.c!==undefined) return x.c; var b=null; Object.keys(days).forEach(function(k){var d=days[k]; if(d&&d.glow&&d.glow[x.id]&&(b===null||k>b)) b=k}); return b}
function glowIn(keys){var set={}; keys.forEach(function(k){set[k]=1}); return (goals.g||[]).filter(function(x){var c=glowC(x); return c&&set[c]}).sort(function(a,b){return glowC(a)<glowC(b)?-1:1})}
function shortD(k){var d=parse(k); return d.getDate()+' '+MONTHS[d.getMonth()]}
function lvl(s){return s>=90?'ممتاز':s>=70?'كويس':s>=50?'مقبول':'محتاج شغل'}
function bikeStats(d){var a=(d&&d.bike)||[],km=0,mn=0,kt=0; a.forEach(function(b){km+=+b.km||0; mn+=+b.m||0; if(+b.m>0) kt+=+b.km||0}); return {km:r2(km),m:mn,n:a.length,kt:r2(kt)}}
function hm(t){var a=String(t).split(':'),h=+a[0]; return (h%12||12)+':'+a[1]+' '+(h>=12?'م':'ص')}
function speed(km,mn){return mn>0?num(km/(mn/60)):'—'}
function funStrip(A,per){return '<div class="funstrip">🚲 الرحلات '+per+': '+(A.rides?'<b class="num">'+num(A.bikeKm)+' كم</b> · <b class="num">'+hrs(A.bikeMin)+'</b> · <span class="num">'+A.rides+' '+rideW(A.rides)+'</span>':'مفيش رحلات')+'</div>'}
/* ---------- trip measurement: distance and average speed straight from the GPS ---------- */
var TRIP={on:false,dist:0,last:null,pts:0,acc:null,fixAt:0,err:'',src:'',web:null,warn:'',hint:'',diag:null,endWhy:'',path:[],npath:''};
var TRIP_KEY='yawmi.trip';
function tripNative(){return !!(window.YawmiTrip&&window.YawmiTrip.start)}
/* What the phone actually says about the tracker: permission level, providers, fixes received.
   A ride that measures nothing used to look identical to a ride that measured fine. */
function tripDiag(){return TRIP.diag||{}}
function tripApply(r){
  if(!r) return;
  if(typeof r.distM==='number') TRIP.dist=r.distM;
  if(r.points) TRIP.pts=r.points;
  if(r.lastFixAt) TRIP.fixAt=r.lastFixAt;
  if(r.accuracy!=null) TRIP.acc=r.accuracy;
  if(r.path&&window.YawmiMap&&r.path!==TRIP.npath){
    TRIP.npath=r.path;
    try{ var q=YawmiMap.dec(r.path); if(q&&q.length>=(TRIP.path||[]).length) TRIP.path=q }catch(e){}
  }
  TRIP.diag=r; tripReadDiag();
}
function tripStatus(cb){
  if(!tripNative()||!window.YawmiTrip.status){ if(cb) cb(null); return }
  try{
    window.YawmiTrip.status().then(function(s){ TRIP.diag=s||null; tripReadDiag(); if(cb) cb(s) })
      .catch(function(){ if(cb) cb(null) });
  }catch(e){ if(cb) cb(null) }
}
function tripReadDiag(){
  var s=tripDiag(), w='', hint='';
  if(s.fine===false&&s.coarse===true) w='يومي مسموح له بالموقع التقريبي بس — خليه «دقيق» من إعدادات الموقع.';
  else if(s.fine===false&&s.coarse===false) w='يومي مش مسموح له بالموقع — من إعدادات التطبيقات › يومي › الأذونات › الموقع.';
  else if(s.gpsOn===false&&s.netOn===false) w='الموقع مقفول من إعدادات الفون — مفيش قياس خالص.';
  else if(s.running&&s.subs===0&&!(s.startedAt&&Date.now()-s.startedAt<6000)) w='الفون مقالش للقياس يبدأ ('+(s.provErr||'مفيش اشتراك')+').';
  if(!w){
    if(s.bg===false) hint='لو الشاشة قفلت القياس ممكن يقف — من إعدادات الموقع اختار «السماح دائماً» ليومي.';
    else if(s.batteryOk===false) hint='لو الفون بيوفّر بطارية جامد ممكن يوقف القياس — خلي يومي «بدون قيود».';
  }
  TRIP.warn=w; TRIP.hint=hint;
}
/* why a ride ended with nothing, in his words rather than a shrug */
function tripZeroWhy(){
  var s=tripDiag();
  var fixes=+s.fixes||0, rej=+s.rej||0, best=+s.best||0;
  if(!fixes&&!s.running&&!s.subs) return 'القياس مقامش أصلاً.';
  if(!fixes&&!s.subs) return 'الفون مقالش للقياس يبدأ'+(s.provErr?(' ('+s.provErr+')'):'')+'.';
  if(!fixes) return 'مفيش ولا إشارة GPS وصلت — اتأكد إن الموقع مفتوح وإن يومي مسموح له بيه.';
  if(rej>=fixes) return 'الإشارة كانت ضعيفة: '+fixes+' إشارة وكلها مرفوضة'+(best?(' (أحسن دقة '+Math.round(best)+' م)'):'')+'.';
  return 'وصلت '+fixes+' إشارة بس المسافة فضلت صفر.';
}
/* ending a ride: stop the service, then read its final total before the sheet is drawn — the
   WebView only polls every two seconds, so a ride the service did measure could still show 0 */
function tripEnd(cb){
  TRIP.on=false;
  if(TRIP.web!=null){try{navigator.geolocation.clearWatch(TRIP.web)}catch(e){} TRIP.web=null}
  if(tripNative()&&window.YawmiTrip.stop){
    try{
      window.YawmiTrip.stop()
        .then(function(r){ tripApply(r); return window.YawmiTrip.status?window.YawmiTrip.status():null })
        .then(function(s){ if(s){TRIP.diag=s;tripReadDiag()} TRIP.endWhy=tripZeroWhy(); if(cb) cb() })
        .catch(function(){ TRIP.endWhy=tripZeroWhy(); if(cb) cb() });
      return;
    }catch(e){}
  }
  TRIP.endWhy=tripZeroWhy();
  if(cb) cb();
}
function tripKm(){return Math.max(0,TRIP.dist)/1000}
function tripElapsed(){return st.rideStart?Math.max(0,(st.rideEnd||Date.now())-st.rideStart):0}
function tripAvg(){var s=tripElapsed(); return (s>3000&&TRIP.dist>5)?(TRIP.dist/1000)/(s/3600000):null}
function tripRad(x){return x*Math.PI/180}
function tripM(a,b){var R=6371000,dLat=tripRad(b.lat-a.lat),dLon=tripRad(b.lon-a.lon);
  var q=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(tripRad(a.lat))*Math.cos(tripRad(b.lat))*Math.sin(dLon/2)*Math.sin(dLon/2);
  return 2*R*Math.asin(Math.min(1,Math.sqrt(q)))}
function tripSave(){try{localStorage.setItem(TRIP_KEY,JSON.stringify({d:TRIP.dist,l:TRIP.last,p:TRIP.pts,a:TRIP.acc,f:TRIP.fixAt,s:st.rideStart,pt:(TRIP.path&&TRIP.path.length>1&&window.YawmiMap)?YawmiMap.enc(TRIP.path):''}))}catch(e){}}
function tripLoad(){try{var o=JSON.parse(localStorage.getItem(TRIP_KEY)||'null'); if(o&&o.s&&o.s===st.rideStart){TRIP.dist=+o.d||0;TRIP.last=o.l||null;TRIP.pts=+o.p||0;TRIP.acc=(o.a==null?null:+o.a);TRIP.fixAt=+o.f||0; if(o.pt&&window.YawmiMap){try{TRIP.path=YawmiMap.dec(o.pt)}catch(e){}} if(!TRIP.path) TRIP.path=[]}}catch(e){}}
/* the shape of the ride, one point every 12 m; long rides are halved rather than clipped */
function tripPathAdd(lat,lon){
  if(!TRIP.path) TRIP.path=[];
  var p=TRIP.path[TRIP.path.length-1];
  if(p&&tripM({lat:p[0],lon:p[1]},{lat:lat,lon:lon})<12) return;
  TRIP.path.push([Math.round(lat*1e5)/1e5,Math.round(lon*1e5)/1e5]);
  if(TRIP.path.length>2500){
    var k=[],i=0; for(;i<TRIP.path.length;i+=2) k.push(TRIP.path[i]);
    k.push(TRIP.path[TRIP.path.length-1]); TRIP.path=k;
  }
}
/* one reading: throw away weak fixes, noise under 5 m, and jumps no bike makes */
function tripFix(lat,lon,acc,ts){
  acc=+acc; ts=+ts||Date.now();
  if(!(acc>0)||acc>25){TRIP.acc=acc||TRIP.acc; return}
  TRIP.acc=acc; TRIP.fixAt=ts;
  if(!TRIP.last){TRIP.last={lat:lat,lon:lon,t:ts}; tripPathAdd(lat,lon); tripSave(); return}
  var d=tripM(TRIP.last,{lat:lat,lon:lon}), dt=ts-TRIP.last.t;
  if(dt>0&&dt<3000&&d>60) return;
  if(dt>0&&d/dt>45) return;
  if(d<5) return;
  TRIP.dist+=d; TRIP.pts++; TRIP.last={lat:lat,lon:lon,t:ts};
  tripPathAdd(lat,lon);
  tripSave();
}
function tripNote(){
  if(TRIP.err) return TRIP.err;
  if(TRIP.warn) return '⚠️ '+TRIP.warn;
  var s=tripDiag();
  if(tripNative()&&s.running){
    var bits=[];
    if(+s.fixes) bits.push('📡 '+s.fixes+' إشارة');
    else bits.push('📡 مفيش إشارة لسه');
    if(+s.rej) bits.push(s.rej+' مرفوضة');
    if(+s.best) bits.push('أحسن دقة '+Math.round(s.best)+' م');
    if(+s.retries) bits.push('جرّبت تاني '+s.retries+' مرة');
    if(s.bg!==false) bits.push('وبيكمل والشاشة مقفولة');
    return bits.join(' · ');
  }
  if(!TRIP.fixAt) return 'بنستنى إشارة GPS… سيب الموبايل في إيدك أو في جيبك بره';
  var t='📡 القياس شغال'+(TRIP.acc?(' · دقة '+Math.round(TRIP.acc)+' م'):'');
  if(tripNative()) return t+' · بيكمل والشاشة مقفولة';
  return t+' · لو قفلت الشاشة أو خرجت من المتصفح القياس بيقف';
}
function tripStop(){
  TRIP.on=false;
  if(TRIP.web!=null){try{navigator.geolocation.clearWatch(TRIP.web)}catch(e){} TRIP.web=null}
  if(tripNative()&&window.YawmiTrip.stop){try{window.YawmiTrip.stop()}catch(e){}}
}
function tripPull(){
  if(!tripNative()||!window.YawmiTrip.stats) return;
  try{ window.YawmiTrip.stats().then(function(r){
    if(!r) return;
    tripApply(r);
    if(r.running===false&&TRIP.on) TRIP.on=false;
  }).catch(function(){}) }catch(e){}
}
function tripWatch(fresh){
  TRIP.err='';
  if(tripNative()){
    TRIP.src='native';
    try{
      window.YawmiTrip.start(fresh!==false).then(function(r){
        TRIP.on=true; tripApply(r); tripPull();
        setTimeout(function(){ tripStatus(function(s){
          if(TRIP.warn) toast(TRIP.warn);
          else if(TRIP.hint&&fresh!==false) toast(TRIP.hint);
          if(ui.tab==='fun') render();
        }) }, 1200);
      }).catch(function(e){
        TRIP.on=false;
        TRIP.err='القياس مش شغال — '+(e&&e.message?e.message:'مفيش إذن للموقع')+'. اكتب المسافة بإيدك.';
        if(ui.tab==='fun') render();
      });
    }catch(e){TRIP.err='مفيش إذن للموقع — اكتب المسافة بإيدك'}
    return;
  }
  if(!navigator.geolocation){TRIP.err='الجهاز ده مش بيدّي موقع'; return}
  TRIP.src='web';
  try{
    TRIP.web=navigator.geolocation.watchPosition(function(p){
      TRIP.on=true; TRIP.err='';
      tripFix(p.coords.latitude,p.coords.longitude,p.coords.accuracy,p.timestamp);
    },function(e){
      TRIP.on=false;
      TRIP.err=(e&&e.code===1)?'مفيش إذن للموقع. اكتب المسافة بإيدك.':'مش قادر أقرا الـ GPS دلوقتي';
      if(ui.tab==='fun') render();
    },{enableHighAccuracy:true,maximumAge:0,timeout:15000});
  }catch(e){TRIP.err='مش قادر أشغّل الـ GPS'}
}
function tripLive(){
  var e=gid('rideDur');
  if(!e||!st.rideStart||st.rideEnd) return;
  e.textContent=dur(Date.now()-st.rideStart);
  var k=gid('rideKm'); if(k) k.textContent=num(tripKm());
  var v=gid('rideSpd'); if(v){var a=tripAvg(); v.textContent=(a!=null?num(a):'—')}
  var n=gid('rideNote'); if(n){var t=tripNote(); if(n.textContent!==t) n.textContent=t}
}
function rideBox(){
  var h='<div class="ridebox">';
  if(st.rideStart&&st.rideEnd){
    var mk=tripKm(), ma=tripAvg();
    h+='<div class="muted" style="font-size:13px">'+(TRIP.dist>5?'القياس سجّل':'اكتب المسافة')+'</div><div class="rt num">'+dur(st.rideEnd-st.rideStart)+'</div>'+
      '<div class="muted num" style="font-size:13px;margin-bottom:8px">من '+clock(st.rideStart)+' إلى '+clock(st.rideEnd)+(TRIP.dist>5?(' · '+num(mk)+' كم'+(ma!=null?(' · '+num(ma)+' كم/س'):'')):'')+'</div>'+
      ((TRIP.path&&TRIP.path.length>1&&window.YawmiMap)?'<div class="rmap-inline" data-rmap="'+esc(YawmiMap.enc(TRIP.path))+'" data-h="190" style="height:190px"></div>':'')+
      '<div class="row" style="justify-content:center;align-items:flex-end"><div style="flex:0 1 130px;text-align:start"><label class="field-label" for="rdKm">المسافة (كم)</label><input type="text" id="rdKm" inputmode="decimal" placeholder="12.5" data-enter="saveride" autocomplete="off" value="'+(TRIP.dist>5?num(mk):'')+'"></div><button class="btn primary" data-act="saveride">احفظ الرحلة</button></div>'+
      '<div class="muted" style="font-size:12px;margin-top:6px">'+(TRIP.dist>5?'الأرقام دي من الـ GPS. لو عايز تعدّلها اكتب في الخانة.':((TRIP.endWhy||tripZeroWhy())+' اكتب المسافة بإيدك.'))+'</div>'+
      (TRIP.dist>5?'':'<div style="margin-top:6px"><button class="btn ghost sm" data-act="openloc">إعدادات الموقع</button></div>')+
      '<div style="margin-top:10px"><button class="btn ghost sm" data-act="cancelride">إلغاء الرحلة</button></div>';
  }else if(st.rideStart){
    h+='<div class="muted" style="font-size:13px">الرحلة شغالة من <span class="num">'+clock(st.rideStart)+'</span></div>'+
      '<div class="odo num" style="margin:8px 0"><div><b id="rideKm">'+num(tripKm())+'</b><span>كم</span></div><div><b id="rideDur">'+dur(Date.now()-st.rideStart)+'</b><span>الوقت</span></div><div><b id="rideSpd">'+(tripAvg()!=null?num(tripAvg()):'—')+'</b><span>كم/س</span></div></div>'+
      '<div class="muted" id="rideNote" style="font-size:12px;margin-bottom:10px">'+tripNote()+'</div>'+
      '<button class="btn stop" data-act="endride">■ أنهي الرحلة</button>'+
      '<div style="margin-top:6px"><button class="btn ghost sm" data-act="cancelride">ضغطت ابدأ بالغلط</button></div>';
  }else{
    h+='<button class="btn primary" data-act="startride">▶ ابدأ الرحلة</button>'+
      '<div class="muted" style="font-size:12px;margin-top:8px">'+(tripNative()?'المسافة والوقت والسرعة بيتقاسوا لوحدهم من الـ GPS، وبيكمّل والشاشة مقفولة':'المسافة والوقت بيتقاسوا لوحدهم من الـ GPS طول ما الشاشة مفتوحة')+'</div>';
  }
  return h+'</div>';
}
function finishRide(km){
  var s=st.rideStart, e=st.rideEnd||Date.now(), sd=new Date(s), ed=new Date(e), tk=key(sd);
  var mins=Math.max(1,Math.min(Math.round((e-s)/60000),1440));
  var bad=rideCheck(km,mins); if(bad){toast(bad); commit('state'); return}
  var rec={id:uid(),km:r2(Math.min(km,1000)),m:mins,s:p2(sd.getHours())+':'+p2(sd.getMinutes()),e:p2(ed.getHours())+':'+p2(ed.getMinutes())};
  if(TRIP.path&&TRIP.path.length>1&&window.YawmiMap){try{rec.p=YawmiMap.enc(TRIP.path)}catch(e){}}
  editDay(tk).bike.push(rec);
  st.rideStart=null; st.rideEnd=null; TRIP.path=[];
  ['bkKm','rdKm','bkH','bkM','bkS','bkE'].forEach(function(i){var el=gid(i); if(el) el.value=''});
  commit(tk); commit('state'); 
}
function funCard(k,d){
  var B=bikeStats(d), tot=0; Object.keys(days).forEach(function(x){tot+=bikeStats(days[x]).km}); tot=r2(tot);
  var h='<div class="card fun"><h2>الرحلات <small class="num">إجمالي كل رحلاتك '+num(tot)+' كم</small></h2>'+
    '<div style="font-size:15px;font-weight:600;margin-bottom:10px">🚲 الرحلات</div>'+rideBox()+
    '<div class="odo num"><div><b>'+num(B.km)+'</b><span>المسافة (كم)</span></div><div><b>'+(B.m?hrs(B.m):'0 س')+'</b><span>الوقت</span></div><div><b>'+speed(B.km,B.m)+'</b><span>متوسط السرعة (كم/س)</span></div></div>'+
    '<div class="row" style="align-items:flex-end"><div style="flex:1 1 100px"><label class="field-label" for="bkKm">المسافة (كم)</label><input type="text" id="bkKm" inputmode="decimal" placeholder="12.5" data-enter="addbike" autocomplete="off"></div>'+
    '<div style="flex:1 1 70px"><label class="field-label" for="bkH">ساعات</label><input type="text" id="bkH" inputmode="decimal" placeholder="1" data-enter="addbike" autocomplete="off"></div>'+
    '<div style="flex:1 1 70px"><label class="field-label" for="bkM">دقايق</label><input type="text" id="bkM" inputmode="numeric" placeholder="30" data-enter="addbike" autocomplete="off"></div></div>'+
    '<div class="row tm" style="margin-top:10px"><div style="flex:0 1 112px"><label class="field-label" for="bkS">بدأت الساعة كام</label><input type="time" id="bkS"></div><div style="flex:0 1 112px"><label class="field-label" for="bkE">خلصت الساعة كام</label><input type="time" id="bkE"></div></div>'+
    '<div class="row" style="margin:10px 0 12px">'+[5,10,20,30].map(function(n){return '<button class="chip num" data-act="bkkm" data-arg="'+n+'">'+n+' كم</button>'}).join('')+
    [[30,'30 د'],[60,'1 س'],[120,'2 س']].map(function(t){return '<button class="chip num" data-act="bkmin" data-arg="'+t[0]+'">'+t[1]+'</button>'}).join('')+
    '<button class="btn primary" style="margin-inline-start:auto" data-act="addbike">سجّل الرحلة</button></div>';
  if(d.bike.length){
    h+='<div class="rides"><div class="rides-h"><b>📒 سجل الرحلات</b><span class="num">'+d.bike.length+' رحلة</span></div><ul class="rides-l">'+d.bike.map(function(b){
      return '<li'+(b.p?' data-act="bikemap" data-arg="'+b.id+'"':'')+'><span class="tx num"><b class="rk">🚲 '+num(+b.km||0)+' كم</b><small>'+(b.s&&b.e?'من '+hm(b.s)+' إلى '+hm(b.e)+(b.m?' · ':''):'')+(b.m?hrs(b.m)+' · '+speed(+b.km||0,b.m)+' كم/س':'من غير وقت')+(b.p?' · <span class="muted">خريطة</span>':'')+'</small></span><button class="x ed" data-act="edit" data-arg="bike:'+b.id+'" aria-label="\u062a\u0639\u062f\u064a\u0644">✎</button><button class="x" data-act="delbike" data-arg="'+b.id+'" aria-label="احذف">×</button></li>'}).join('')+'</ul></div>';
  }else h+='<div class="rides"><div class="rides-h"><b>📒 سجل الرحلات</b></div><div class="empty">مفيش رحلات اليوم ده.</div></div>';
  return h+'</div>';
}
/* ---------- pro charts (stats) ---------- */
var CH={};
var PWT={day:{per:'اليوم',prev:'امبارح',now:'النهارده'},week:{per:'الأسبوع',prev:'الأسبوع اللي فات',now:'الأسبوع ده'},month:{per:'الشهر',prev:'الشهر اللي فات',now:'الشهر ده'},year:{per:'السنة',prev:'السنة اللي فاتت',now:'السنة دي'}};
var PARTIAL=false;
function PW(m){var w=PWT[m]||PWT.week; return (PARTIAL&&m!=='day')?{per:w.per,prev:'نفس الفترة من '+w.prev,now:w.now}:w}
function firstDay(){var f=null; Object.keys(days).forEach(function(k){var d=days[k]; if(d&&(d.tasks.length||prayN(d)||d.expenses.length||d.bike.length)&&(f===null||k<f)) f=k}); return f}
function elapsedN(keys){var tk=todayKey(), f=firstDay(); return keys.filter(function(k){return (k<=tk&&(f===null||k>=f))||(days[k]&&prayN(days[k])>0)}).length}
function hasP(P){return P.tracked>0||P.spend>0||P.bikeKm>0||P.pray>0}
function rideW(n){return n===1?'رحلة':n===2?'رحلتين':(n>=3&&n<=10?'رحلات':'رحلة')}
function niceMax(v,minv){
  var t=(v||0)*1.12; if(t<=minv) return minv;
  var p=Math.pow(10,Math.floor(Math.log(t)/Math.LN10)), u=[1,1.5,2,2.5,3,4,5,6,8,10];
  for(var i=0;i<u.length;i++) if(u[i]*p>=t) return u[i]*p;
  return 10*p;
}
function rr(l,v,cls?){return '<div class="rr'+(cls?' '+cls:'')+'"><span>'+l+'</span><b class="num">'+v+'</b></div>'}
function chartGroups(mode,anchor){
  var gs=[], tk=todayKey();
  if(mode==='year'){
    var y=+anchor.slice(0,4);
    for(var m=0;m<12;m++){(function(m){var ks=[],n=daysIn(y,m); for(var d=1;d<=n;d++) ks.push(y+'-'+p2(m+1)+'-'+p2(d)); gs.push({label:m+1,title:MONTHS[m]+' '+y,keys:ks,k:null,today:(tk.slice(0,7)===y+'-'+p2(m+1))})})(m)}
  }else{
    var ks2=(mode==='day')?evalKeys(weekStart(anchor),'week'):evalKeys(anchor,mode);
    ks2.forEach(function(k){gs.push({label:dayNum(k),title:longDate(k),keys:[k],k:k,today:k===tk})});
  }
  return gs;
}
function defSel(gs,items,mode,anchor){
  if(mode==='day'){for(var i=0;i<gs.length;i++) if(gs[i].k===anchor) return i}
  for(var j=0;j<gs.length;j++) if(gs[j].today) return j;
  for(var q=items.length-1;q>=0;q--) if(items[q].v>0) return q;
  return items.length-1;
}
function proChart(id,items,o){
  var Wv=chartW(), H=o.h||190, pt=14, pb=32, pr=36, pl=4, ih=H-pt-pb, n=items.length, slot=Math.max((Wv-pr-pl)/n,40), W=pl+pr+slot*n, bw=Math.max(4,Math.min(34,slot*0.58));
  var sel=(ui.cs[id]!=null&&ui.cs[id]<n)?ui.cs[id]:(o.sel!=null?o.sel:n-1); ui.cs[id]=sel;
  CH[id]={items:items,W:W,pr:pr,slot:slot};
  var col='var('+o.color+')', step=1;
  var s='<div class="pcw" data-ch="'+id+'" style="--c:'+col+'"><div class="pcs" data-sc="'+id+'"><svg style="--lf:'+Math.max(9,Math.min(15,Math.floor(slot*0.8)))+'px;width:'+W+'px;max-width:none" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.aria)+'"><defs><linearGradient id="gr-'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:'+col+'"/><stop offset="1" style="stop-color:'+col+';stop-opacity:.55"/></linearGradient></defs>'+frame(W,H,pt,pb,pr,pl,o.max,o.ticks,o.fmt);
  s+='<rect class="selband" x="0" y="'+(pt-4)+'" width="'+slot+'" height="'+(ih+4)+'" rx="9" style="transform:translateX('+(W-pr-slot*(sel+1))+'px)"/>';
  items.forEach(function(it,i){
    var cx=W-pr-slot*(i+0.5), x=cx-bw/2;
    if(it.v!=null&&it.v>0){
      var bh=Math.max(3,(Math.min(it.v,o.max)/o.max)*ih);
      s+='<path class="bar'+(i===sel?' on':'')+'" data-i="'+i+'" d="'+topRound(x,pt+ih-bh,bw,bh,Math.min(6,bw/2))+'" fill="url(#gr-'+id+')"/>';
    }else s+='<rect class="bar zero'+(i===sel?' on':'')+'" data-i="'+i+'" x="'+x+'" y="'+(pt+ih-2)+'" width="'+bw+'" height="2" rx="1" fill="'+col+'"/>';
  });
  if(o.goal!=null){var gy=pt+ih-(o.goal/o.max)*ih; s+='<line class="goal" x1="'+pl+'" x2="'+(W-pr)+'" y1="'+gy+'" y2="'+gy+'"/>'}
  items.forEach(function(it,i){
    var cx=W-pr-slot*(i+0.5);
    s+='<text class="ax xl'+(i%step!==0?' hid':'')+(i===sel?' on':'')+'" data-i="'+i+'" x="'+cx+'" y="'+(H-6)+'" text-anchor="middle">'+it.label+'</text>';
  });
  items.forEach(function(it,i){
    s+='<rect class="hit" data-pick="'+i+'" x="'+(W-pr-slot*(i+1))+'" y="'+pt+'" width="'+slot+'" height="'+(ih+pb)+'"/>';
  });
  s+='</svg></div><input type="range" class="pc-sl" data-sl="'+id+'" min="0" max="1000" step="1" value="0" aria-label="تحريك الأيام">'+(o.legend?'<div class="legend" style="margin:10px 0 0">'+o.legend+'</div>':'');
  var it0=items[sel];
  s+='<div class="rd"><div class="rd-head"><div class="rd-date">'+it0.title+'</div><div class="rd-val"><b class="num" data-n="'+(it0.n==null?'':it0.n)+'">'+it0.big+'</b><span>'+it0.unit+'</span></div></div><div class="rd-det">'+it0.det+'</div></div></div>';
  return s;
}
function fmtN(v,dec){return dec?String(Math.round(v*10)/10).replace(/\.0$/,''):String(Math.round(v))}
function tweenNum(el,from,it){
  if(el._raf) cancelAnimationFrame(el._raf);
  el.setAttribute('data-n',it.n==null?'':it.n);
  if(it.n==null||isNaN(from)){el.textContent=it.big; return}
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches){el.textContent=it.big; return}
  var to=it.n, t0=null, dur=380;
  function f(t){
    if(t0===null) t0=t;
    var p=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-p,3);
    el.textContent=p>=1?it.big:fmtN(from+(to-from)*e,it.dec);
    if(p<1) el._raf=requestAnimationFrame(f);
  }
  el._raf=requestAnimationFrame(f);
}
function pickBar(w,i){
  var id=w.getAttribute('data-ch'), c=CH[id]; if(!c||!c.items[i]||ui.cs[id]===i) return;
  ui.cs[id]=i; var it=c.items[i];
  var band=w.querySelector('.selband'); if(band) band.style.transform='translateX('+(c.W-c.pr-c.slot*(i+1))+'px)';
  Array.prototype.forEach.call(w.querySelectorAll('[data-i]'),function(el){el.classList.toggle('on',+el.getAttribute('data-i')===i)});
  var rd=w.querySelector('.rd'); if(!rd) return;
  var h0=rd.offsetHeight, dt=rd.querySelector('.rd-date'), vb=rd.querySelector('.rd-val b'), vu=rd.querySelector('.rd-val span'), dd=rd.querySelector('.rd-det');
  var from=parseFloat(vb.getAttribute('data-n'));
  dt.textContent=it.title; vu.textContent=it.unit; dd.innerHTML=it.det; tweenNum(vb,from,it);
  var h1=rd.offsetHeight;
  if(rd.animate){
    rd.animate([{height:h0+'px'},{height:h1+'px'}],{duration:300,easing:'cubic-bezier(.4,0,.2,1)'});
    dd.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
    dt.animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});
  }
}
function scoreItems(gs){
  return gs.map(function(g){
    var a=agg(g.keys), single=g.keys.length===1, v=a.avg, det;
    if(a.tracked) det=rr('الصلاة',single?a.pray+' من 5':a.pray+' صلاة')+rr('المهام',a.total?a.done+' من '+a.total:'مفيش مهام')+(single?'':rr('أيام مسجلة',a.tracked+' من '+g.keys.length));
    else det='<div class="rd-empty">مفيش تسجيل في '+(single?'اليوم ده':'الفترة دي')+'.</div>';
    return {label:g.label,v:v,n:v==null?null:Math.round(v),dec:false,big:v==null?'—':String(Math.round(v)),unit:v==null?'':'%',title:g.title,det:det};
  });
}
function prayItems(gs){
  return gs.map(function(g){
    var a=agg(g.keys), single=g.keys.length===1, len=single?1:Math.max(1,elapsedN(g.keys)), av=single?a.pray:r2(a.pray/len), det;
    if(single){var d=days[g.k]; det=PR.map(function(x){var ok=d&&d.pray&&d.pray[x[0]]; return rr(x[1],ok?'✓ اتصلّت':'○ لسه',ok?'ok':'no')}).join('')}
    else{
      var cnt={}; PR.forEach(function(x){cnt[x[0]]=0});
      g.keys.forEach(function(k){var d=days[k]; if(d&&d.pray) PR.forEach(function(x){if(d.pray[x[0]]) cnt[x[0]]++})});
      det=rr('إجمالي الصلوات',a.pray+' صلاة')+PR.map(function(x){return rr(x[1],cnt[x[0]]+' من '+len+' يوم')}).join('');
    }
    return {label:g.label,v:av,n:av,dec:!single,big:num(av),unit:single?'من 5':'متوسط اليوم',title:g.title,det:det};
  });
}
function spendItems(gs){
  return gs.map(function(g){
    var a=agg(g.keys), single=g.keys.length===1, v=a.spend, det;
    if(single){
      var d=days[g.k], ex=(d&&d.expenses)||[];
      det=ex.length?ex.map(function(x){var c=''; SPC.forEach(function(p){if(p[0]===x.c) c=p[1]}); return rr(esc(c||x.c||'أخرى')+(x.n?' · '+esc(x.n):'')+(x.at?' <small class="num">'+x.at+'</small>':''),num(+x.a||0)+' جنيه')}).join(''):'<div class="rd-empty">مفيش مصروفات في اليوم ده.</div>';
    }else if(v>0){
      var nd=a.per.filter(function(p){return spTotal(p.d)>0}).length;
      det=rr('أيام فيها مصروفات',nd+' من '+g.keys.length)+SPC.filter(function(p){return a.spendBy[p[0]]}).sort(function(x,y){return a.spendBy[y[0]]-a.spendBy[x[0]]}).map(function(p){return rr(p[1],num(a.spendBy[p[0]])+' جنيه')}).join('');
    }else det='<div class="rd-empty">مفيش مصروفات في الفترة دي.</div>';
    return {label:g.label,v:v,n:v,dec:true,big:num(v),unit:'جنيه',title:g.title,det:det};
  });
}
function funItems(gs){
  return gs.map(function(g){
    var a=agg(g.keys), single=g.keys.length===1, v=a.bikeKm, det;
    if(single){
      var d=days[g.k], B=bikeStats(d);
      det=B.n?d.bike.map(function(b){return rr('🚲 '+num(+b.km||0)+' كم',(b.m?hrs(b.m)+' · '+speed(+b.km||0,b.m)+' كم/س':'من غير وقت')+((b.s&&b.e)?' · '+hm(b.s)+' – '+hm(b.e):''))}).join(''):'<div class="rd-empty">مفيش ركوب في اليوم ده.</div>';
    }else det=a.rides?rr('رحلات',a.rides+' في '+a.bikeDays+' يوم')+rr('وقت الركوب',hrs(a.bikeMin))+rr('متوسط السرعة',speed(a.bikeKmT,a.bikeMin)+' كم/س'):'<div class="rd-empty">مفيش ركوب في الفترة دي.</div>';
    return {label:g.label,v:v,n:v,dec:true,big:num(v),unit:'كم',title:g.title,det:det};
  });
}
function cmpTxt(d,unit,W,sameWord){
  if(d===0) return 'زي '+W.prev;
  return (d>0?'▲ أكتر بـ ':'▼ أقل بـ ')+num(Math.abs(d))+' '+unit+' من '+W.prev;
}
function funReview(A,P,mode){
  var W=PW(mode), cmp='';
  if((A.bikeKm>0||P.bikeKm>0)&&hasP(P)) cmp=cmpTxt(r2(A.bikeKm-P.bikeKm),'كم',W);
  var gs=chartGroups(mode,ui.eAnchor), items=funItems(gs), mk=0; items.forEach(function(i){if(i.v>mk) mk=i.v});
  var maxY=niceMax(mk,10);
  return '<div class="card fun chartbox"><h2>الرحلات 🚲 <small class="num">'+A.rides+' '+rideW(A.rides)+' في '+A.bikeDays+' يوم</small></h2>'+
    '<div class="odo num"><div><b>'+num(A.bikeKm)+'</b><span>كيلو في '+W.per+'</span></div><div><b>'+(A.bikeMin?hrs(A.bikeMin):'0 س')+'</b><span>ساعات الركوب</span></div><div><b>'+speed(A.bikeKmT,A.bikeMin)+'</b><span>متوسط السرعة (كم/س)'+(A.bikeKmT<A.bikeKm?' · للرحلات اللي ليها وقت':'')+'</span></div></div>'+
    (cmp?'<div class="num" style="font-size:13px;color:var(--ink2);margin:-4px 0 12px">'+cmp+'</div>':'')+
    proChart('fun',items,{max:maxY,ticks:[0,maxY/2,maxY],fmt:function(t){return num(t)},color:'--fun',aria:'كيلومترات الرحلات',h:190,sel:defSel(gs,items,mode,ui.eAnchor),legend:'<span><i class="dot" style="background:var(--fun)"></i>'+(mode==='year'?'كيلومترات كل شهر':'كيلومترات كل يوم')+'</span>'})+'</div>';
}
function prayReview(A,P,mode){
  var W=PW(mode), cmp='', cnt={}, full=0;
  function sum(Z){var t=0; Z.per.forEach(function(p){if(p.d) t+=prayN(p.d)}); return t}
  var tot=sum(A), ptot=sum(P), ne=Math.max(1,elapsedN(A.per.map(function(p){return p.k}))), max=ne*5;
  PR.forEach(function(x){cnt[x[0]]=0});
  A.per.forEach(function(p){var c=p.d?prayN(p.d):0; if(c===5) full++; if(p.d&&p.d.pray) PR.forEach(function(x){if(p.d.pray[x[0]]) cnt[x[0]]++})});
  if((tot>0||ptot>0)&&hasP(P)) cmp=cmpTxt(tot-ptot,'صلاة',W);
  var rows=PR.map(function(x){return meter(x[1],'--pc-pray',cnt[x[0]]+' من '+ne,cnt[x[0]]/ne*100)}).join('');
  var gs=chartGroups(mode,ui.eAnchor), items=prayItems(gs);
  return '<div class="card pr chartbox"><h2>الصلاة <small class="num">'+tot+' من '+max+' صلاة</small></h2>'+
    '<div class="odo num"><div><b>'+tot+'</b><span>صلاة في '+W.per+'</span></div><div><b>'+Math.round(tot/max*100)+'%</b><span>نسبة الالتزام (من 5 يوميًا)</span></div><div><b>'+full+'</b><span>يوم اتصلّي فيه الخمسة</span></div></div>'+
    (cmp?'<div class="num" style="font-size:13px;color:var(--ink2);margin:-4px 0 12px">'+cmp+'</div>':'')+
    proChart('pray',items,{max:5,ticks:[0,5],fmt:function(t){return t},color:'--pc-pray',aria:'الصلوات',h:170,sel:defSel(gs,items,mode,ui.eAnchor),legend:'<span><i class="dot" style="background:var(--pc-pray)"></i>'+(mode==='year'?'متوسط الصلوات في اليوم (من 5)':'صلوات كل يوم (من 5)')+'</span>'})+
    '<div class="meters" style="margin-top:14px">'+rows+'</div></div>';
}
function glowItems(gs){
  return gs.map(function(g){
    var l=glowIn(g.keys), single=g.keys.length===1, v=l.length, det;
    det=l.length?l.map(function(x){return rr(esc(x.t),single?'\u2713 \u0627\u062a\u062d\u0642\u0642':shortD(glowC(x)),'ok')}).join(''):'<div class="rd-empty">\u0645\u0641\u064a\u0634 \u0623\u0647\u062f\u0627\u0641 \u0627\u062a\u062d\u0642\u0642\u062a \u0641\u064a '+(single?'\u0627\u0644\u064a\u0648\u0645 \u062f\u0647':'\u0627\u0644\u0641\u062a\u0631\u0629 \u062f\u064a')+'.</div>';
    return {label:g.label,v:v,n:v,dec:false,big:String(v),unit:'\u0647\u062f\u0641',title:g.title,det:det};
  });
}
function glowReview(A,P,mode){
  if(!(goals.g&&goals.g.length)) return '';
  var W=PW(mode), keys=A.per.map(function(p){return p.k}), pkeys=P.per.map(function(p){return p.k});
  var first=keys[0], last=keys[keys.length-1], list=glowIn(keys), done=list.length, pdone=glowIn(pkeys).length;
  var added=goals.g.filter(function(x){return x.s>=first&&x.s<=last}).length;
  var open=goals.g.filter(function(x){var c=glowC(x); return x.s<=last&&(!c||c>last)}).length;
  var cmp=((done||pdone)&&(hasP(P)||pdone))?cmpTxt(done-pdone,'\u0647\u062f\u0641',W):'';
  var gs=chartGroups(mode,ui.eAnchor), items=glowItems(gs), mk=0; items.forEach(function(i){if(i.v>mk) mk=i.v});
  var maxY=niceMax(mk,4);
  return '<div class="card gl chartbox"><h2>Glow up \u2728 <small class="num">'+done+' \u0647\u062f\u0641 \u0627\u062a\u062d\u0642\u0642 \u0641\u064a '+W.per+'</small></h2>'+
    '<div class="odo num"><div><b>'+done+'</b><span>\u0627\u062a\u062d\u0642\u0642 \u0641\u064a '+W.per+'</span></div><div><b>'+added+'</b><span>\u0627\u062a\u0636\u0627\u0641 \u0641\u064a '+W.per+'</span></div><div><b>'+open+'</b><span>\u0644\u0633\u0647 \u0645\u0641\u062a\u0648\u062d</span></div></div>'+
    (cmp?'<div class="num" style="font-size:13px;color:var(--ink2);margin:-4px 0 12px">'+cmp+'</div>':'')+
    proChart('glow',items,{max:maxY,ticks:[0,maxY/2,maxY],fmt:function(t){return num(t)},color:'--glow',aria:'Glow up',h:170,sel:defSel(gs,items,mode,ui.eAnchor),legend:'<span><i class="dot" style="background:var(--glow)"></i>'+(mode==='year'?'\u0623\u0647\u062f\u0627\u0641 \u0627\u062a\u062d\u0642\u0642\u062a \u0643\u0644 \u0634\u0647\u0631':'\u0623\u0647\u062f\u0627\u0641 \u0627\u062a\u062d\u0642\u0642\u062a \u0643\u0644 \u064a\u0648\u0645')+'</span>'})+
    '<div class="dh">\u0627\u0644\u0644\u064a \u0627\u062a\u062d\u0642\u0642 \u0641\u064a \u0627\u0644\u0641\u062a\u0631\u0629</div>'+
    (list.length?'<ul class="glw">'+list.map(function(x){return '<li><span class="tx">'+esc(x.t)+'</span><span class="meta num">'+shortD(glowC(x))+'</span></li>'}).join('')+'</ul>':'<div class="empty">\u0645\u0641\u064a\u0634 \u0623\u0647\u062f\u0627\u0641 \u0627\u062a\u062d\u0642\u0642\u062a \u0641\u064a \u0627\u0644\u0641\u062a\u0631\u0629 \u062f\u064a.</div>')+'</div>';
}
function spendReview(A,P,mode){
  var W=PW(mode), cmp='', maxD=0;
  if((A.spend>0||P.spend>0)&&hasP(P)) cmp=cmpTxt(r2(A.spend-P.spend),'جنيه',W);
  var nd=0; A.per.forEach(function(p){var v=spTotal(p.d); if(v>0) nd++; if(v>maxD) maxD=v});
  var avg=nd?A.spend/nd:0;
  var gs=chartGroups(mode,ui.eAnchor), items=spendItems(gs), mv=0; items.forEach(function(i){if(i.v>mv) mv=i.v});
  var maxY=niceMax(mv,10);
  var rows=SPC.filter(function(x){return A.spendBy[x[0]]}).sort(function(a,b){return A.spendBy[b[0]]-A.spendBy[a[0]]}).map(function(x){return meter(x[1],'--spend',num(A.spendBy[x[0]])+' جنيه',A.spendBy[x[0]]/A.spend*100)}).join('');
  return '<div class="card sp chartbox"><h2>المصروفات <small class="num">'+nd+' يوم فيه مصروفات</small></h2>'+
    '<div class="odo num"><div><b>'+num(A.spend)+'</b><span>جنيه في '+W.per+'</span></div><div><b>'+num(r2(avg))+'</b><span>متوسط يوم الصرف</span></div><div><b>'+num(maxD)+'</b><span>أعلى يوم</span></div></div>'+
    (cmp?'<div class="num" style="font-size:13px;color:var(--ink2);margin:-4px 0 12px">'+cmp+'</div>':'')+
    proChart('spend',items,{max:maxY,ticks:[0,maxY/2,maxY],fmt:function(t){return num(t)},color:'--spend',aria:'المصروفات',h:190,sel:defSel(gs,items,mode,ui.eAnchor),legend:'<span><i class="dot" style="background:var(--spend)"></i>'+(mode==='year'?'مصروفات كل شهر (جنيه)':'مصروفات كل يوم (جنيه)')+'</span>'})+
    (rows?'<div class="meters" style="margin-top:14px">'+rows+'</div>':'')+'</div>';
}
function agg(keys){
  var r={n:keys.length,tracked:0,scoreSum:0,pray:0,done:0,total:0,per:[],bikeKm:0,bikeKmT:0,bikeMin:0,rides:0,bikeDays:0,spend:0,spendBy:{}};
  keys.forEach(function(k){
    var m=dayM(k), d=days[k]; r.per.push({k:k,m:m,d:d});
    if(d){
      var bs=bikeStats(d); r.bikeKm=r2(r.bikeKm+bs.km); r.bikeKmT=r2(r.bikeKmT+bs.kt); r.bikeMin+=bs.m; r.rides+=bs.n; if(bs.n) r.bikeDays++;
      (d.expenses||[]).forEach(function(x){var a=+x.a||0; r.spend=r2(r.spend+a); r.spendBy[x.c]=r2((r.spendBy[x.c]||0)+a)});
      r.pray+=prayN(d);
      r.done+=d.tasks.filter(function(t){return t.d}).length; r.total+=d.tasks.length;
    }
    if(m.tracked){r.tracked++; r.scoreSum+=m.score}
  });
  r.avg=r.tracked?r.scoreSum/r.tracked:null;
  return r;
}
