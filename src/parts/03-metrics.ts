/* ---------- metrics ---------- */
/* the stats numbers live in src/data/metrics.ts */
var MET_DEPS:any = {
  todayKey:todayKey, weekStart:weekStart, addDays:addDays, parse:parse, MONTHS:MONTHS, p2:p2, r2:r2, rideW:rideW, prayN:function(d){ return prayN(d) }, wdN:function(d){ return wdN(d) }, habsActive:function(k){ return habsActive(k) }, dsc:function(k){ return dsc(k) }, daysIn:daysIn, elapsedN:function(d){ return elapsedN(d) },
  get goals(){ return goals }, get days(){ return days }
};
var DEF = MET.M_DEF;
function gBase(){ return MET.mGBase(MET_DEPS) }
function pick(map,k){ return MET.mPick(MET_DEPS,map,k) }
function gw(k){ return MET.mGw(MET_DEPS,k) }
function pKey(mode,a){ return MET.mPKey(MET_DEPS,mode,a) }
function nextKey(mode,pk){ return MET.mNextKey(MET_DEPS,mode,pk) }
function periodKeys(mode,a){ return MET.mPeriodKeys(MET_DEPS,mode,a) }
function gRes(mode,pk){ return MET.mGRes(MET_DEPS,mode,pk) }
function hrs(min){ return MET.mHrs(MET_DEPS,min) }
function num(n){ return MET.mNum(MET_DEPS,n) }
function dayM(k){ return MET.mDayM(MET_DEPS,k) }
function prayProg(A,keys,g){ return MET.mPrayProg(MET_DEPS,A,keys,g) }
function glowC(x){ return MET.mGlowC(MET_DEPS,x) }
function glowIn(keys){ return MET.mGlowIn(MET_DEPS,keys) }
function shortD(k){ return MET.mShortD(MET_DEPS,k) }
function lvl(s){ return MET.mLvl(MET_DEPS,s) }
function bikeStats(d){ return MET.mBikeStats(MET_DEPS,d) }
function hm(t){ return MET.mHm(MET_DEPS,t) }
function speed(km,mn){ return MET.mSpeed(MET_DEPS,km,mn) }
/* ---------- metrics ---------- */








function setGoal(f,v){
  var mode=ui.gMode, pk=pKey(mode,ui.gAnchor), bag=mode==='week'?'w':mode==='month'?'m':'y';
  goals[bag]=goals[bag]||{};
  var nx=nextKey(mode,pk);
  // freeze the next period at its old values, so changing this one never rewrites periods that already passed
  if(nx<=pKey(mode,todayKey())&&!goals[bag][nx]) goals[bag][nx]=Object.assign({},gRes(mode,nx).v);
  var r=goals[bag][pk]||Object.assign({},gRes(mode,pk).v); r[f]=v; goals[bag][pk]=r;
  goals.u=Date.now(); saveLocal();
}











function funStrip(A,per){return '<div class="funstrip">🚲 الرحلات '+per+': '+(A.rides?'<b class="num">'+num(A.bikeKm)+' كم</b> · <b class="num">'+hrs(A.bikeMin)+'</b> · <span class="num">'+A.rides+' '+rideW(A.rides)+'</span>':'مفيش رحلات')+'</div>'}
/* ---------- trip measurement: distance and average speed straight from the GPS ---------- */
var TRIP={on:false,dist:0,last:null,pts:0,acc:null,fixAt:0,err:'',src:'',web:null,warn:'',hint:'',diag:null,endWhy:'',path:[],npath:''};
var TRIP_KEY='yawmi.trip';
/* ---------- trip measurement: the tracker itself lives in src/data/trip.ts ---------- */
var TRIP={on:false,dist:0,last:null,pts:0,acc:null,fixAt:0,err:'',src:'',web:null,warn:'',hint:'',diag:null,endWhy:'',path:[],npath:''};
var TRIP_KEY='yawmi.trip';
var TRIP_DEPS:any = {
  TRIP:TRIP, TRIP_KEY:TRIP_KEY,
  st:function(){ return st }, ui:function(){ return ui },
  gid:gid, toast:toast, render:render, dur:dur, clock:clock, num:num, esc:esc, key:key,
  rideCheck:function(km,mins){ return rideCheck(km,mins) }, editDay:function(k){ return storeEdit(k) }, commit:commit,
  uid:uid, r2:r2, p2:p2
};
function tripNative(){ return TRIPX.tNative(TRIP_DEPS) }
function tripDiag(){ return TRIPX.tDiag(TRIP_DEPS) }
function tripApply(r){ return TRIPX.tApply(TRIP_DEPS,r) }
function tripStatus(cb?){ return TRIPX.tStatus(TRIP_DEPS,cb) }
function tripReadDiag(){ return TRIPX.tReadDiag(TRIP_DEPS) }
function tripZeroWhy(){ return TRIPX.tZeroWhy(TRIP_DEPS) }
function tripEnd(cb){ return TRIPX.tEnd(TRIP_DEPS,cb) }
function tripKm(){ return TRIPX.tKm(TRIP_DEPS) }
function tripElapsed(){ return TRIPX.tElapsed(TRIP_DEPS) }
function tripAvg(){ return TRIPX.tAvg(TRIP_DEPS) }
function tripRad(x){ return TRIPX.tRad(TRIP_DEPS,x) }
function tripM(a,b){ return TRIPX.tM(TRIP_DEPS,a,b) }
function tripSave(){ return TRIPX.tSave(TRIP_DEPS) }
function tripLoad(){ return TRIPX.tLoad(TRIP_DEPS) }
function tripPathAdd(lat,lon){ return TRIPX.tPathAdd(TRIP_DEPS,lat,lon) }
function tripFix(lat,lon,acc,ts){ return TRIPX.tFix(TRIP_DEPS,lat,lon,acc,ts) }
function tripNote(){ return TRIPX.tNote(TRIP_DEPS) }
function tripStop(){ return TRIPX.tStop(TRIP_DEPS) }
function tripPull(){ return TRIPX.tPull(TRIP_DEPS) }
function tripWatch(fresh){ return TRIPX.tWatch(TRIP_DEPS,fresh) }
function tripLive(){ return TRIPX.tLive(TRIP_DEPS) }
function rideBox(){ return TRIPX.tRideBox(TRIP_DEPS) }
function finishRide(km){ return TRIPX.tFinishRide(TRIP_DEPS,km) }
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
function cmpTxt(d,unit,W,sameWord?){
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
function agg(keys): any {
  var r: any = {n:keys.length,tracked:0,scoreSum:0,pray:0,done:0,total:0,per:[],bikeKm:0,bikeKmT:0,bikeMin:0,rides:0,bikeDays:0,spend:0,spendBy:{}};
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
