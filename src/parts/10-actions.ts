/* ---------- actions ---------- */
function val(id){var el=gid(id) as HTMLInputElement; return el?el.value:''}
var A_={
  tab:function(a){setTab(a)},
  theme:function(){var o=['auto','light','dark'],c=window.__yawmiTheme?window.__yawmiTheme():'auto',n=o[(o.indexOf(c)+1)%3]; window.__yawmiTheme(n); themeLbl()},
  tkmenu:function(a){ui.tkMenu=(ui.tkMenu===a)?null:a; render()},
  retrynow:function(){flushAll(); setStatus('wait','جاري المزامنة')},
  alarmtest:function(){ if(!window.yawmiAlarmTest){ toast('التجربة في تطبيق الأندرويد بس'); return }
    window.yawmiAlarmTest().then(function(st){ toast(st&&st.testAt? 'التنبيه جاي بعد ١٠ ثواني' : 'مش قادر أسلّح التجربة'); setTimeout(alarmPaint,500); }).catch(function(){ toast('مش قادر أسلّح التجربة') }) },
  alarmset:function(){ if(window.yawmiAlarmSettings) window.yawmiAlarmSettings().then(function(){ setTimeout(alarmPaint,800) }); else toast('ده في تطبيق الأندرويد بس') },
  menu:function(){var m=gid('menuP'),b=gid('menuB'); m.hidden=!m.hidden; b.setAttribute('aria-expanded',String(!m.hidden))},
  dprev:function(){ui.dayKey=addDays(ui.dayKey,-1); render()},
  dnext:function(){ui.dayKey=addDays(ui.dayKey,1); render()},
  dtoday:function(){ui.dayKey=todayKey(); render()},
  sleepgo:function(){if(openSleep()){toast('انت نايم بالفعل'); return} var k=todayKey(), d=editDay(k), sn=JSON.stringify(d); if(!d.ev) d.ev=[]; d.ev.push({id:uid(),k:'sleep',at:Date.now()}); commit(k); undoDay(k,sn)},
  wakeup:function(){var o=openSleep(); if(!o){toast('مفيش نوم متسجل'); return} var k=todayKey(), d=editDay(k), sn=JSON.stringify(d), n=Date.now(); if(!d.ev) d.ev=[]; d.ev.push({id:uid(),k:'wake',at:n,dur:Math.max(0,n-o.e.at-36e5)}); commit(k); undoDay(k,sn)},
  evlog:function(a){var k=ui.dayKey, d=editDay(k), sn=JSON.stringify(d); if(!d.ev) d.ev=[]; var t=parse(k), n=new Date(); t.setHours(n.getHours(),n.getMinutes(),0,0); d.ev.push({id:uid(),k:a,at:t.getTime()}); commit(k); undoDay(k,sn)},
  evdel:function(a){var k=ui.dayKey, d=editDay(k), sn=JSON.stringify(d); d.ev=(d.ev||[]).filter(function(x){return x.id!==a}); commit(k); undoDay(k,sn)},
  addhab:function(){var t=val('hbTx').trim(); if(!t){var e=gid('hbTx'); if(e) e.focus(); return} goals.habs=goals.habs||[]; goals.habs.push({id:uid(),t:t}); commit('goals'); var e2=gid('hbTx'); if(e2) e2.focus()},
  togglehab:function(a){var d=editDay(ui.dayKey); if(!d.hb) d.hb={}; d.hb[a]=d.hb[a]?false:1; commit(ui.dayKey)},
  hlevel:function(a){var q=a.split(':'), d=editDay(ui.dayKey); if(!d.hb) d.hb={}; var l=+q[1]; d.hb[q[0]]=(d.hb[q[0]]===l)?false:l; commit(ui.dayKey)},
  hfset:function(a){hfCap(); var q=a.split(':'); if(q[0]==='perm') ui.hf.perm=(q[1]==='1'); else if(q[0]==='lv'){ui.hf.lv=(q[1]==='1'); if(ui.hf.lv&&!(ui.hf.lvs||[]).length) ui.hf.lvs=[{n:'',d:7},{n:'',d:14}]} else if(q[0]==='q') ui.hf.q=(q[1]==='1'); else if(q[0]==='n') ui.hf.n=+q[1]; render()},
  hfaddlv:function(){hfCap(); ui.hf.lvs=ui.hf.lvs||[]; if(ui.hf.lvs.length<6) ui.hf.lvs.push({n:'',d:14}); render()},
  hfdellv:function(a){hfCap(); ui.hf.lvs.splice(+a,1); render()},
  hfcancel:function(){ui.hedit=null; ui.hf=null; render()},
  hfedit:function(a){var x=(goals.habs||[]).filter(function(h){return h.id===a})[0]; if(!x) return; ui.hedit=a; ui.hf={q:!!x.q,perm:!!x.perm||!x.n,n:x.n||30,lv:!!(x.lv&&x.lv.length),t:x.t,r:x.r||'',lvs:habLv(x).map(function(l){return {n:l.n,d:l.d}})}; render(); window.scrollTo(0,0)},
  hfsave:function(){
    hfCap(); var f=ui.hf, t=(f.t||'').trim(); if(!t){var e=gid('hbTx'); if(e) e.focus(); toast(f.q?'اكتب اسم العادة اللي هتبطلها':'اكتب اسم العادة'); return}
    var lv=null; if(f.lv){lv=(f.lvs||[]).filter(function(l){return String(l.n||'').trim()}).map(function(l){return {n:String(l.n).trim(),d:Math.max(1,Math.min(3650,+l.d||14))}}).slice(0,6); if(lv.length<2){toast('اكتب مستويين على الأقل'); return}}
        var n=Math.max(1,Math.min(3650,Math.round(+f.n)||30)); goals.habs=goals.habs||[];
    if(ui.hedit){goals.habs.forEach(function(x){if(x.id===ui.hedit){x.t=t; if(f.q) x.q=1; else delete x.q; x.perm=!!f.perm; if(f.r) x.r=f.r; else delete x.r; if(f.perm){delete x.n}else{x.n=n; x.s=x.s||todayKey()} if(lv) x.lv=lv; else delete x.lv}})}
    else{var o={id:uid(),t:t,perm:!!f.perm,s:todayKey()}; if(f.q) o.q=1; if(f.r) o.r=f.r; if(!f.perm) o.n=n; if(lv) o.lv=lv; goals.habs.push(o)}
    ui.hedit=null; ui.hf=null; commit('goals'); toast('اتحفظت')
  },
  delhab:function(a){var sn=JSON.stringify(goals.habs||[]), sd={}; Object.keys(days).forEach(function(k){var d=days[k]; if(d&&d.hb&&d.hb[a]!==undefined){sd[k]=d.hb[a]; delete d.hb[a]; d.u=Date.now(); queue(k)}}); goals.habs=(goals.habs||[]).filter(function(x){return x.id!==a}); commit('goals'); toast('',function(){goals.habs=JSON.parse(sn); Object.keys(sd).forEach(function(k){if(days[k]){days[k].hb[a]=sd[k]; days[k].u=Date.now(); queue(k)}}); commit('goals')})},
  rvset:function(a){var p=a.split(':'), d=editDay(ui.dayKey); if(!d.rv) d.rv={}; if(d.rv[p[0]]===+p[1]) delete d.rv[p[0]]; else d.rv[p[0]]=+p[1]; commit(ui.dayKey)},
  rvsave:function(){var k=ui.dayKey, d=editDay(k); if(!d.rv) d.rv={}; d.rv.l=val('rvL'+k.replace(/-/g,'')).trim(); commit(k); toast('اتحفظت المراجعة')},
  campstart:function(){var dd=Math.round(numval('cmD')); if(!(dd>0)){toast('اكتب عدد الأيام'); return} goals.camp={n:val('cmN').trim(),s:todayKey(),d:Math.min(dd,3650),t:val('cmT').trim(),p:0,r:val('cmR')||null,gs:dr().gs.concat([val('cmGn0')]).map(function(x){return x.trim()}).filter(Boolean).slice(0,30).map(function(x){return {id:uid(),t:x,s:todayKey()}})}; ui.cmDraft=null; commit('goals')},
  campp:function(a){if(!goals.camp) return; goals.camp.p=Math.max(0,Math.min(100,(+goals.camp.p||0)+(+a))); commit('goals')},
  campend:function(){var c=goals.camp; if(!c) return; var ci=campInfo(), len=ci?Math.min(ci.n,+c.d):0, sn=JSON.stringify(c), hl=(goals.camps||[]).length; goals.camps=(goals.camps||[]).concat([{n:c.n,s:c.s,e:todayKey(),d:c.d,len:len,t:c.t,p:campProg(c),z:campSum(c,len)}]); goals.camp=null; commit('goals'); toast('',function(){goals.camp=JSON.parse(sn); goals.camps=(goals.camps||[]).slice(0,hl); commit('goals')})},
  cmgadd:function(){var D=dr(); cmSave(); var t=val('cmGn0').trim(); if(t&&D.gs.length<30) D.gs.push(t); render(); setTimeout(function(){var e=gid('cmGn0'); if(e) e.focus()},30)},
  cmgdel:function(a){cmSave(); dr().gs.splice(+a,1); render()},
  campgadd:function(){var el=gid('cmGn'), t=((el&&el.value)||'').trim(); if(!t||!goals.camp) return; (goals.camp.gs=goals.camp.gs||[]).push({id:uid(),t:t,s:todayKey()}); commit('goals')},
  campgt:function(a){var d=editDay(todayKey()); if(!d.cg) d.cg={}; d.cg[a]=!d.cg[a]; commit(todayKey())},
  cgt:function(a){var d=editDay(ui.dayKey); if(!d.cg) d.cg={}; d.cg[a]=!d.cg[a]; commit(ui.dayKey)},
  campgx:function(a){if(!goals.camp) return; goals.camp.gs=(goals.camp.gs||[]).filter(function(x){return x.id!==a}); commit('goals')},
  delcamp:function(a){var i=+a, sn=JSON.stringify(goals.camps||[]); goals.camps=(goals.camps||[]).filter(function(_,j){return j!==i}); commit('goals'); toast('',function(){goals.camps=JSON.parse(sn); commit('goals')})},
  addglow:function(){
    var t=val('glTx').trim(); if(!t){var e0=gid('glTx'); if(e0) e0.focus(); return}
    goals.g=goals.g||[]; goals.g.push({id:uid(),t:t,s:todayKey(),c:null,r:val('glRm')||null});
    gid('glTx').value=''; var gre=gid('glRm'); if(gre) gre.value=''; commit('goals');  var el=gid('glTx'); if(el) el.focus();
  },
  logout:function(){
    var n=pending();
    var msg='تسجيل الخروج والرجوع لشاشة الدخول؟\n\n';
    msg+=n?('فيه '+n+' تعديل لسه مترفعوش للسيرفر. هيفضلوا محفوظين على الجهاز، ومش هيوصلوا لحسابك غير لما تدخل تاني من نفس الجهاز.\n\n'):'كل حاجة متزامنة مع حسابك.\n\n';
    msg+='بياناتك على الجهاز مش هتتمسح.';
    if(!confirm(msg)) return;
    var done=function(){ location.reload() };
    try{ firebase.auth().signOut().then(done,done) }catch(e){ done() }
  },
  wipelocal:function(){
    var n=pending();
    if(n){ alert('فيه '+n+' تعديل لسه مترفعوش. استنى لحد ما المزامنة تخلص قبل ما تمسح بيانات الجهاز.'); return }
    if(!confirm('مسح بيانات يومي من الجهاز؟\n\nهيتشال كل حاجة محفوظة على الموبايل: الأيام والأهداف والمصروفات والصور. اللي متزامن مع حسابك هيرجع لما تدخل تاني.')) return;
    if(!confirm('متأكد؟ الحذف من الجهاز مش بيترجع.')) return;
    try{ Object.keys(localStorage).forEach(function(k){ if(k===LS||k.indexOf(LS+'.')===0) localStorage.removeItem(k) }) }catch(e){}
    location.reload();
  },
  notif:function(){ if(typeof window.yawmiPush==='function') window.yawmiPush(); else toast('الإشعارات بتتفعّل في تطبيق الأندرويد بس'); },
  notifstatus:function(){
    if(!(window.YawmiNative&&window.YawmiNative.status)){ toast('الإشعارات بتتفعّل في تطبيق الأندرويد بس'); return }
    window.YawmiNative.status().then(function(s){ alert(s) }).catch(function(){ toast('مقدرتش أقرا حالة الإشعارات') });
  },
  exportdata:function(){
    var c=window.claude; if(!c||!c.use){toast('\u0627\u0644\u062a\u0635\u062f\u064a\u0631 \u0645\u0634 \u0645\u062a\u0627\u062d \u0647\u0646\u0627'); return}
    c.use('downloads').then(function(dl){
      if(!dl){toast('\u0627\u0644\u062a\u0635\u062f\u064a\u0631 \u0645\u0634 \u0645\u062a\u0627\u062d \u0647\u0646\u0627'); return}
      var bk={app:'yawmi',exported:new Date().toISOString(),days:days,goals:goals,state:st,moments:moms}, bkBad=0; toast('جاري تجهيز النسخة مع الصور…');
      return collectPhotos().then(function(r){bk.photos=r.p; bkBad=r.bad; return dl.save({filename:'yawmi-backup-'+todayKey()+'.json',data:JSON.stringify(bk)})}).then(function(){toast(bkBad?('اتحفظت النسخة، '+bkBad+' صورة مقدرتش أجيبها كاملة'):'اتحفظت النسخة مع الصور')});
    }).catch(function(e){if(e&&e.code==='declined') return; toast('\u062a\u0639\u0630\u0651\u0631 \u0627\u0644\u062a\u0635\u062f\u064a\u0631')});
  },
  importdata:function(){var f=gid('impF'); if(f) f.click()},
  delglow:function(a){var sn=JSON.stringify(goals.g||[]); goals.g=(goals.g||[]).filter(function(x){return x.id!==a}); commit('goals'); toast('اتحذف',function(){goals.g=JSON.parse(sn); commit('goals')})},
  toggleglow:function(a){(goals.g||[]).forEach(function(x){if(x.id!==a) return; x.c=glowC(x)?null:todayKey()}); commit('goals'); 0},
  addtask:function(){
    var t=val('tkTx').trim(); if(!t){gid('tkTx').focus(); return}
    var rm=val('tkRm'); editDay(ui.dayKey).tasks.push({id:uid(),t:t,k:'other',d:false,c:Date.now(),r:rm||null}); var rme=gid('tkRm'); if(rme) rme.value='';
    (function(e){e.value=''; e.style.height=''})(gid('tkTx')); commit(ui.dayKey);  var el=gid('tkTx'); if(el) el.focus();
  },
  starttask:function(a){editDay(ui.dayKey).tasks.forEach(function(t){if(t.id!==a) return;
    if(t.a&&!t.d){t.a=null; t.z=null} else if(!t.a){t.a=Date.now(); t.z=null; t.d=false}
  }); commit(ui.dayKey)},
  toggletask:function(a){editDay(ui.dayKey).tasks.forEach(function(t){if(t.id!==a) return;
    if(t.d){t.d=false; t.z=null} else {t.d=true; if(!t.z) t.z=Date.now()}
  }); commit(ui.dayKey)},
  deltask:function(a){var k=ui.dayKey, d=editDay(k), sn=JSON.stringify(d); d.tasks=d.tasks.filter(function(x){return x.id!==a}); commit(k); undoDay(k,sn)},
  carry:function(){var yk=addDays(ui.dayKey,-1); carryMove(yk,null,ui.dayKey); commit(yk); commit(ui.dayKey)},
  ctoggle:function(a){var p=a.split('|'); editDay(p[0]).tasks.forEach(function(t){if(t.id===p[1]){t.d=true; if(!t.z) t.z=Date.now()}}); commit(p[0])},
  cmv:function(a){var p=a.split('|'); carryMove(p[0],p[1]); commit(p[0]); commit(todayKey())},
  cdel:function(a){var p=a.split('|'),d=editDay(p[0]),sn=JSON.stringify(d); d.tasks=d.tasks.filter(function(x){return x.id!==p[1]}); commit(p[0]); undoDay(p[0],sn)},
  cmvall:function(){var tk=todayKey(); Object.keys(days).forEach(function(k){if(k<tk&&carryMove(k)) commit(k)}); commit(tk)},
  gospend:function(){ui.dayKey=todayKey(); setTab('spend')},
  gofun:function(){ui.dayKey=todayKey(); setTab('fun')},
  /* a home-screen card was tapped: land on the page it belongs to */
  wgo:function(a){
    if(a==='tasks'){ui.dayKey=todayKey(); setTab('day'); A_.openpage('tasks'); return 'tasks'}
    if(a==='pray'){ui.dayKey=todayKey(); ui.dsub='pray'; ui.page=null; setTab('day'); return 'pray'}
    if(a==='cal'){setTab('cal'); return 'cal'}
    if(a==='fun'){A_.gofun(); return 'fun'}
    if(a==='week'){ui.eMode='week'; ui.eAnchor=weekStart(todayKey()); ui.eMom=false; ui.cs={}; setTab('review'); return 'week'}
    return ''
  },
  gocal:function(){setTab('cal')},
  calprev:function(){ui.cM--; if(ui.cM<0){ui.cM=11; ui.cY--} CAL.loadedFor=''; CAL.add=false; render()},
  calnext:function(){ui.cM++; if(ui.cM>11){ui.cM=0; ui.cY++} CAL.loadedFor=''; CAL.add=false; render()},
  caltoday:function(){var n=new Date(); ui.cY=n.getFullYear(); ui.cM=n.getMonth(); ui.cSel=todayKey(); CAL.loadedFor=''; CAL.add=false; render()},
  calsel:function(a){
    ui.cSel=a; CAL.add=false;
    if(monthOf(a)!==ui.cM||+a.slice(0,4)!==ui.cY){ui.cY=+a.slice(0,4); ui.cM=monthOf(a); CAL.loadedFor=''}
    render();
  },
  calask:function(){calAsk()},
  calrefresh:function(){CAL.loadedFor=''; CAL.err=''; render()},
  caladdopen:function(){CAL.add=true; CAL.addFor=ui.cSel||todayKey(); render()},
  caladdclose:function(){CAL.add=false; render()},
  caldur:function(a){CAL.dur=+a||60; render()},
  calsave:function(){
    if(!calNative()||!CAL.granted){toast('التقويم مش متاح هنا'); return}
    var t=(val('caT')||'').trim();
    if(!t){var e=gid('caT'); if(e) e.focus(); toast('اكتب اسم الموعد'); return}
    var dk=val('caD')||ui.cSel||todayKey(), tm=val('caS')||'09:00';
    if(!/^\d{1,2}:\d{2}$/.test(tm)){toast('اختار وقت صحيح'); return}
    var a=String(tm).split(':'), d=parse(dk);
    d.setHours(+a[0],+a[1],0,0);
    var begin=d.getTime(), end=begin+(+CAL.dur||60)*60000;
    var tg=calTarget(), calId=val('caC')||(tg?tg.id:'')||CAL.pick||CAL.primary||'';
    if(calId) calPickSave(calId);
    ui.calPick=false;
    CAL.saving=true; render();
    window.YawmiCal.add({title:t,begin:begin,end:end,calendarId:calId}).then(function(r){
      var pid=String((r&&r.id)||'');
      evSave(key(new Date(begin)),{id:uid(),t:t,s:begin,e:end,cal:calId,pid:pid,loc:''});
      apptNotify();
      CAL.saving=false; CAL.add=false; CAL.loadedFor=''; CAL.err='';
      toast('اتضاف الموعد');
      if(ui.tab==='cal') render();
    }).catch(function(){
      CAL.saving=false;
      toast('التقويم رفض الموعد — جرّب تقويم تاني');
      if(ui.tab==='cal') render();
    });
  },
  gomoments:function(){setTab('moments')},
  shareopen:function(){shareOpen()},
  shareclose:function(){shareClose()},
  sharetog:function(a){SHARE_ON[a]=!SHARE_ON[a]; shareDraw()},
  shareall:function(){var on=!SHARE_SEC.every(function(x){return SHARE_ON[x[0]]}); SHARE_SEC.forEach(function(x){SHARE_ON[x[0]]=on}); shareDraw()},
  sharego:function(){shareGo()},
  gocarry:function(){ui.dsub='carry'; setTab('day')},
  goglow:function(){setTab('goals')},
  gocamp:function(){setTab('camp')},
  addnote:function(){
    var t=val('ntTx').trim(); if(!t){gid('ntTx').focus(); return}
    var n=new Date();
    editDay(ui.dayKey).notes.push({id:uid(),at:p2(n.getHours())+':'+p2(n.getMinutes()),t:t});
    (function(e){e.value=''; e.style.height=''})(gid('ntTx')); commit(ui.dayKey); 
  },
  delnote:function(a){var k=ui.dayKey, d=editDay(k), sn=JSON.stringify(d); d.notes=d.notes.filter(function(x){return x.id!==a}); commit(k); undoDay(k,sn)},
  startride:function(){
    st.rideStart=Date.now(); st.rideEnd=null;
    TRIP.dist=0; TRIP.last=null; TRIP.pts=0; TRIP.acc=null; TRIP.fixAt=0; TRIP.err=''; TRIP.path=[]; TRIP.npath='';
    tripSave(); commit('state'); tripWatch(true); toast('بدأت الرحلة. سلامتك');
  },
  endride:function(){
    st.rideEnd=Date.now(); tripSave();
    tripEnd(function(){
      commit('state');
      if(!(TRIP.dist>5)) toast(tripZeroWhy()+' اكتب المسافة بإيدك.');
    });
  },
  saveride:function(){
    var km=numval('rdKm');
    if(!(km>0)){var el=gid('rdKm'); if(el) el.focus(); toast('اكتب المسافة بالكيلو'); return}
    finishRide(km);
  },
  bikemap:function(id){
    var d=days[ui.dayKey]||{}, b=(d.bike||[]).filter(function(x){return x.id===id})[0];
    if(!b||!b.p||!window.YawmiMap){ toast('مفيش مسار مسجل للرحلة دي'); return }
    var pts=[]; try{ pts=YawmiMap.dec(b.p) }catch(e){}
    if(pts.length<2){ toast('مفيش مسار مسجل للرحلة دي'); return }
    var km=+b.km||0, mn=+b.m||0;
    YawmiMap.open({pts:pts,meta:longDate(ui.dayKey)+' · '+num(km)+' كم'+(mn?' · '+hrs(mn)+' · '+speed(km,mn)+' كم/س':'')+(b.s&&b.e?' · '+hm(b.s)+' – '+hm(b.e):'')});
  },
  openloc:function(){ if(window.YawmiTrip&&window.YawmiTrip.openLocationSettings) window.YawmiTrip.openLocationSettings() },
  cancelride:function(){tripStop(); st.rideStart=null; st.rideEnd=null; TRIP.dist=0; TRIP.last=null; TRIP.pts=0; TRIP.fixAt=0; TRIP.path=[]; TRIP.npath=''; tripSave(); commit('state')},
  bkkm:function(a){var el=gid('bkKm'); if(el){el.value=a; el.focus()}},
  bkmin:function(a){var h=gid('bkH'), m=gid('bkM'); a=+a; if(h) h.value=Math.floor(a/60)||''; if(m) m.value=(a%60)||''},
  addbike:function(){
    var km=numval('bkKm'), h=numval('bkH')||0, mn=numval('bkM')||0, tot=Math.round(h*60+mn), s=val('bkS'), e=val('bkE');
    if(s&&e&&!tot){var pa=s.split(':'), pb=e.split(':'), df=(+pb[0]*60+(+pb[1]))-(+pa[0]*60+(+pa[1])); if(df<=0) df+=1440; tot=df}
    var bad=rideCheck(km,tot); if(bad){toast(bad); return}
    if(!(km>0)){var el=gid('bkKm'); if(el) el.focus(); toast('اكتب المسافة بالكيلو'); return}
    editDay(ui.dayKey).bike.push({id:uid(),km:r2(Math.min(km,1000)),m:Math.max(0,Math.min(tot,1440)),s:(s&&e)?s:null,e:(s&&e)?e:null});
    ['bkKm','bkH','bkM','bkS','bkE'].forEach(function(i){var el=gid(i); if(el) el.value=''});
    commit(ui.dayKey); 
  },
  delbike:function(a){var k=ui.dayKey, d=editDay(k), sn=JSON.stringify(d); d.bike=d.bike.filter(function(x){return x.id!==a}); commit(k); undoDay(k,sn)},
  spcat:function(a){ui.spCat=a; render()},
  addspend:function(){
    var v=numval('spAmt'); if(v>100000){toast('المبلغ كبير أوي، الحد الأقصى 100000 جنيه'); return}
    if(!(v>0)){var el=gid('spAmt'); if(el) el.focus(); toast('اكتب المبلغ'); return}
    var cat=ui.spCat||'transport', n=new Date(), note=(cat==='other')?val('spNote').trim():'', d=editDay(ui.dayKey);
    if(!d.expenses) d.expenses=[];
    d.expenses.push({id:uid(),c:cat,a:r2(Math.min(v,1000000)),n:note,at:p2(n.getHours())+':'+p2(n.getMinutes())});
    ['spAmt','spNote'].forEach(function(i){var e=gid(i); if(e) e.value=''});
    commit(ui.dayKey); 
  },
  setcash:function(){
    var el=gid('spCash'), raw=el?el.value.trim():'', d=editDay(ui.dayKey);
    if(raw===''){d.cash=null; commit(ui.dayKey);  return}
    var v=numval('spCash'); if(!(v>=0)||v>1000000){toast('اكتب مبلغ صح'); return}
    d.cash=r2(v); commit(ui.dayKey); 
  },
  delspend:function(a){var k=ui.dayKey, d=editDay(k), sn=JSON.stringify(d); d.expenses=(d.expenses||[]).filter(function(x){return x.id!==a}); commit(k); undoDay(k,sn)},
  togglewd:function(a){var d=editDay(ui.dayKey); if(!d.wd) d.wd={}; d.wd[a]=!d.wd[a]; commit(ui.dayKey)},
  togglepray:function(a){var d=editDay(ui.dayKey); if(!d.pray) d.pray={}; d.pray[a]=!d.pray[a]; commit(ui.dayKey)},
  editmom:function(a){var m=moms[a]; if(!m) return; ui.momEdit=a; ui.momForm=false; ui.momImg=m.img||null; var el=gid('momTx'); if(el) el.value=m.t; render(); window.scrollTo(0,0); el=gid('momTx'); if(el) el.focus()},
  momnew:function(){ui.momEdit=null; ui.momImg=null; var el0=gid('momTx'); if(el0) el0.value=''; ui.momForm=true; render(); var el=gid('momTx'); if(el) el.focus()},
  momcancel:function(){ui.momForm=false; ui.momEdit=null; ui.momImg=null; render()},
  momrmimg:function(){ui.momImg=null; render()},
  momsave:function(){
    var t=val('momTx').trim();
    if(!t&&!ui.momImg){toast('اكتب اللحظة أو أضف صورة'); var el=gid('momTx'); if(el) el.focus(); return}
    if(ui.momEdit&&moms[ui.momEdit]){
      var em=moms[ui.momEdit]; em.t=t; em.img=ui.momImg||null; em.u=Date.now();
      var fl=(ui.momFull&&ui.momFullOf===ui.momImg)?ui.momFull:null, oa=em.aid;
      if(fl){imgPut(ui.momEdit,fl); em.aid=null; if(oa) delAsset(oa); upQ.push(ui.momEdit); pumpUp()}
      else if(!ui.momImg){imgDel(ui.momEdit); em.aid=null; if(oa) delAsset(oa)}
      var eid=ui.momEdit; ui.momEdit=null; ui.momForm=false; ui.momImg=null; commitMom(eid);  return;
    }
    var n=new Date(), id=uid();
    var fl=(ui.momFull&&ui.momFullOf===ui.momImg)?ui.momFull:null; if(fl){imgPut(id,fl); upQ.push(id); pumpUp()}
    moms[id]={id:id,k:ui.dayKey,t:t,at:p2(n.getHours())+':'+p2(n.getMinutes()),img:ui.momImg||null,u:Date.now()};
    ui.momForm=false; ui.momImg=null; commitMom(id); 
  },
  delmom:function(a){var m=moms[a]; if(!m) return; gone[a]=true; delete moms[a]; if(ui.momBig===a) ui.momBig=null; commitMom(a);
    var dt=setTimeout(function(){if(m.aid) delAsset(m.aid); imgDel(a)},3000);
    toast('اتحذفت اللحظة',function(){clearTimeout(dt); delete gone[a]; m.u=Date.now(); moms[a]=m; commitMom(a)})},
  mombig:function(a){ui.momBig=a; ui.lbSeen=false; ui.momBigSrc=null; render(); imgGet(a).then(function(u){ var m=moms[a]; if(!u&&m&&m.aid) u='/_blob/'+m.aid; if(u&&ui.momBig===a){ui.momBigSrc=u; ui.momBigFor=a; render()} })},
  momclose:function(){ui.momBig=null; ui.lbSeen=false; render()},
  emoms:function(){ui.eMom=true; render(); window.scrollTo(0,0); swap()},
  edit:function(a){var i=String(a).indexOf(':'); if(i>0) edOpen(a.slice(0,i),a.slice(i+1))},
  eddel:function(){
    if(!edUI||edUI.kind!=='task') return;
    var dk=edUI.day, d=editDay(dk); if(!d) return;
    if(!confirm('تحذف المهمة دي؟')) return;
    var sn=JSON.stringify(d);
    d.tasks=(d.tasks||[]).filter(function(x){return x.id!==edUI.id});
    edClose(); commit(dk); undoDay(dk,sn);
  },
  calpick:function(a){ui.calPick=(String(a)!=='0'); render()},
  calev:function(a){calEvOpen(a)},
  /* ---- الدراسة ---- */
  stnewsub:function(){stEdit('')},
  dpOpen:function(){ if(!stUI) return; stUI.pick=!stUI.pick; if(stUI.exam) stUI.ym=stUI.exam.slice(0,7); dpPaint() },
  dpPrev:function(){ var u=stUI; if(!u) return; var y=+u.ym.slice(0,4), m=+u.ym.slice(5,7)-2; if(m<0){m=11;y--} u.ym=y+'-'+p2(m+1); dpPaint() },
  dpNext:function(){ var u=stUI; if(!u) return; var y=+u.ym.slice(0,4), m=+u.ym.slice(5,7); if(m>11){m=0;y++} u.ym=y+'-'+p2(m+1); dpPaint() },
  dpPick:function(a){ var u=stUI; if(!u) return; u.exam=String(a||''); u.ym=u.exam.slice(0,7); u.pick=false; dpPaint() },
  dpClear:function(){ var u=stUI; if(!u) return; u.exam=''; u.pick=false; dpPaint() },
  stedit:function(a){stEdit(a)},
  stcancel:function(){stUI=null; var b=gid('stBox'); if(b&&b.parentNode) b.parentNode.removeChild(b)},
  stsave:function(){
    var u=stUI; if(!u) return;
    var n=gid('stN'), m=gid('stM');
    var name=((n&&n.value)||'').trim();
    if(!name){ toast('اكتب اسم المادة'); return }
    var s=studyData(), exam=u.exam||'', note=((m&&m.value)||'').trim();
    if(u.id){ var x=stSub(u.id); if(x){ x.name=name; x.exam=exam; x.note=note } }
    else s.subs.push({id:uid(),name:name,exam:exam,note:note});
    A_.stcancel(); commit('goals'); toast('اتحفظت');
  },
  stdelsub:function(){
    var u=stUI; if(!u||!u.id) return;
    var sub=stSub(u.id), nf=stFilesOf(u.id).length;
    if(!confirm('تحذف مادة «'+((sub&&sub.name)||'')+'»؟\n\nهيتشال معاها '+nf+' ملف محفوظ على الجهاز، والحذف مش بيترجع.')) return;
    var s=studyData();
    s.files.filter(function(f){return f.sub===u.id}).forEach(function(f){ fileDel(f.id) });
    s.files=s.files.filter(function(f){return f.sub!==u.id});
    s.subs=s.subs.filter(function(x){return x.id!==u.id});
    A_.stcancel(); commit('goals'); toast('اتشالت');
  },
  stpick:function(a){ var el=gid('stf-'+a); if(el) el.click() },
  stopen:function(a){ stvOpen(a) },
  stclose:function(){ stvClose() },
  stprev:function(){ if(STV.doc) stvPage(STV.page-1) },
  stnext:function(){ if(STV.doc) stvPage(STV.page+1) },
  stdel:function(a){
    var f=stFileRec(a); if(!f) return;
    var s=studyData();
    s.files=s.files.filter(function(x){return x.id!==f.id});
    fileDel(f.id); commit('goals'); toast('اتشال: '+f.name);
  },
  sjump:function(a){ if(!a) return; ui.dayKey=a; setTab('day') },
  sgstudy:function(){ setTab('study') },
  sggoals:function(){ setTab('goals') },
  calstop:function(){},
  calevcancel:function(){calEvClose()},
  calevdur:function(a){if(!calEvUI) return; calEvOpen(String(calEvUI.eventId)+'|'+(+calEvUI.begin),+a||60)},
  calevsave:function(){
    if(!calEvUI) return;
    var t=(val('ceT')||'').trim(); if(!t){toast('اكتب اسم الموعد'); return}
    var cur=calEvUI, recId=cur.recId, eventId=cur.eventId;
    var beg=+cur.begin, dk=cur.day||key(new Date(beg)), end=beg+(+cur.dur||60)*60000;
    if(!cur.allDay){
      var dkv=val('ceD')||key(new Date(beg)), tm=val('ceS')||'09:00';
      if(!/^\d{1,2}:\d{2}$/.test(tm)){toast('اختار وقت صحيح'); return}
      var a=String(tm).split(':'), d=parse(dkv);
      d.setHours(+a[0],+a[1],0,0);
      beg=d.getTime(); end=beg+(+cur.dur||60)*60000; dk=dkv;
    }
    if(recId){
      var old=null;
      Object.keys(days).forEach(function(k){ ((days[k]&&days[k].evs)||[]).forEach(function(x){ if(x.id===recId) old=k }) });
      if(old&&old!==dk) evDrop(old,recId);
      evSave(dk,{id:recId,t:t,s:beg,e:end,cal:cur.cal||'',pid:eventId||'',loc:cur.loc||'',w:eventId?'app':'web'});
      apptNotify();
    }
    var done=function(msg){ calEvClose(); CAL.loadedFor=''; toast(msg); if(ui.tab==='cal') render() };
    if(eventId){
      window.YawmiCal.update({eventId:eventId,title:t,begin:cur.allDay?null:beg,end:cur.allDay?null:end})
        .then(function(){ done('اتعدل الموعد') })
        .catch(function(){ if(recId) done('اتحفظ في يومي، وتقويم الفون رفض التعديل'); else toast('التقويم رفض التعديل') });
    }else done('اتعدل الموعد');
  },
  calevdel:function(){
    if(!calEvUI) return;
    if(!confirm('تحذف الموعد ده؟')) return;
    var cur=calEvUI, recId=cur.recId, eventId=cur.eventId, dk=cur.day;
    var done=function(msg){ calEvClose(); CAL.loadedFor=''; toast(msg); if(ui.tab==='cal') render() };
    if(eventId){
      window.YawmiCal.del({eventId:eventId})
        .then(function(){ if(recId) evDrop(dk,recId); done('اتحذف الموعد') })
        .catch(function(){
          if(recId){ evMarkDel(dk,recId); done('اتشال من يومي، وتقويم الفون رفض الحذف') }
          else toast('التقويم رفض الحذف');
        });
    }else{
      if(recId) evMarkDel(dk,recId);
      done('اتحذف الموعد');
    }
  },
  edstop:function(){},
  edcancel:function(){edClose()},
  edsave:function(){
    if(!edUI) return;
    var dk=edUI.day, d=editDay(dk), k=edUI.kind, id=edUI.id;
    function f(a){return (a||[]).filter(function(x){return x.id===id})[0]}
    if(k==='task'||k==='note'||k==='glow'){
      var it=f(k==='task'?d.tasks:k==='glow'?(goals.g||[]):d.notes), t=val('edTx').trim(); if(!t){toast('اكتب النص'); return}
      if(it){it.t=t; if(k==='task'||k==='glow') it.r=val('edRm')||null; if(k==='glow'){var ls=val('edLs').trim(); if(ls!==(it.ls||'')) it.lt=todayKey(); it.ls=ls; it.nx=val('edNx').trim(); it.hz=val('edHz')||''; it.dl=val('edDl')||null; var old=it.st||[], ln=val('edSt').split('\n').map(function(z){return z.trim().slice(0,80)}).filter(Boolean).slice(0,12); it.st=ln.map(function(z){var o=old.filter(function(y){return y.t===z})[0]; return o?o:{id:uid(),t:z,d:false}})}}
    }else if(k==='spend'){
      var sp=f(d.expenses), v=numval('edAmt');
      if(v>100000){toast('المبلغ كبير أوي، الحد الأقصى 100000 جنيه'); return}
      if(!(v>0)){toast('اكتب المبلغ'); return}
      if(sp){sp.c=val('edCat')||sp.c; sp.a=r2(v); sp.n=(sp.c==='other')?val('edNote').trim():''}
    }else if(k==='bike'){
      var b=f(d.bike), km=numval('edKm'), hh=numval('edH')||0, mn=numval('edM')||0, tot=Math.round(hh*60+mn);
      var bad=rideCheck(km,tot); if(bad){toast(bad); return}
      if(!(km>0)){toast('اكتب المسافة بالكيلو'); return}
      if(b){b.km=r2(Math.min(km,1000)); if(tot!==(b.m||0)){b.s=null; b.e=null} b.m=Math.max(0,Math.min(tot,1440))}
    }
    edClose(); commit(k==='glow'?'goals':dk); 
  },
  emback:function(){ui.eMom=false; ui.momBig=null; render(); window.scrollTo(0,0); swap()},
  openpage:function(a){ui.page=a; render(); window.scrollTo(0,0); swap()},
  feedopen:function(){ui.page='feeds'; render(); window.scrollTo(0,0); swap()},
  cmdopen:function(){cmdOpen()},
  cmdclose:function(){cmdClose()},
  cmdclear:function(){cmdClear()},
  cmdstop:function(){},
  cmdsend:function(){cmdSend()},
  cmdchip:function(a){ if(typeof CMDHITS!=='undefined'&&CMDHITS[a]){var _cp=CMDHITS[a];delete CMDHITS[a];cmdRunPlan(_cp)}else cmdSend(a) },
  cmdvoice:function(){cmdVoice()},
  cmdgear:function(){cmdGearToggle()},
  cmdhourdel:function(a){cmdHourDel(a);cmdDrawLearn();toast('مسحت الساعة دي')},
  cmdhourclear:function(){cmdHourClear();cmdDrawLearn();toast('مسحت الساعات المحفوظة')},
  cmdforget:function(a){cmdLearnDel(a);cmdDrawLearn();toast('مسحت الجملة دي')},
  cmdforgetall:function(){CMDLEARN={};cmdLearnSave();cmdDrawLearn();toast('مسحت الجمل المتعلّمة')},
  cmdundo:function(a){
    var fn=CMDUNDO[a]; if(!fn) return;
    delete CMDUNDO[a];
    var say='تراجعت.';
    try{fn()}catch(e){}
    if(fn.say) say=fn.say;
    cmdLogAdd({w:'a',t:say,sys:1}); cmdDrawLog();
  },
  cmdnoteonce:function(a){
    var q=String(a||'').split('|');
    cmdLogAdd({w:'a',t:cmdNoteOnce({kind:'once',h:q[0],prev:q[1]}),sys:1});
    cmdDrawLog();
  },
  feedadd:function(){feedAddFromUrl(val('fUrl'))},
  feedpaste:function(){feedAddFromText(val('fTxt'),'ملف مستورد')},
  feedrefresh:function(a){feedRefresh(a,true)},
  feeddel:function(a){
    var f=feedById(a); if(!f) return;
    if(!confirm('تحذف «'+(f.name||'التقويم')+'» وكل مواعيده؟')) return;
    feedDrop(a); render(); toast('اتحذف التقويم ومواعيده');
  },
  pageback:function(){ui.page=null; render(); window.scrollTo(0,0); swap()},
  togglestep:function(a){var p=a.split('|'), all=false; (goals.g||[]).forEach(function(x){if(x.id!==p[0]) return; (x.st||[]).forEach(function(y){if(y.id===p[1]) y.d=!y.d}); all=(x.st||[]).length>0&&x.st.every(function(y){return y.d})}); commit('goals'); if(all) toast('خلصت كل الخطوات. علّم الهدف إنه اتحقق.')},
  wropen:function(){ui.wrOpen=true; ui.wrW=undefined; ui.wrN=undefined; render()},
  wrcancel:function(){ui.wrOpen=false; ui.wrW=ui.wrN=undefined; render()},
  wrsave:function(){var w=val('wrW').trim().slice(0,400), n=val('wrN').trim().slice(0,400); if(!w&&!n){toast('اكتب أي حاجة الأول'); return} goals.wr=goals.wr||{}; var ws=weekStart(todayKey()); goals.wr[ws]={w:w,n:n,t:Date.now()}; var ks=Object.keys(goals.wr).sort(); while(ks.length>60) delete goals.wr[ks.shift()]; ui.wrOpen=false; ui.wrW=ui.wrN=undefined; commit('goals'); toast('اتحفظت مراجعة الأسبوع')},
  carrytog:function(){ui.carryOpen=!ui.carryOpen; render()},
  mstats:function(){ui.eMode='month'; ui.eAnchor=ui.mY+'-'+p2(ui.mM+1)+'-01'; ui.cs={}; ui.eMom=false; setTab('review')},
  dsub:function(a){ui.dsub=a; ui.page=null; render(); swapLite()},
  mprev:function(){ui.mM--; if(ui.mM<0){ui.mM=11; ui.mY--} render()},
  mnext:function(){ui.mM++; if(ui.mM>11){ui.mM=0; ui.mY++} render()},
  mtoday:function(){var n=new Date(); ui.mY=n.getFullYear(); ui.mM=n.getMonth(); render()},
  selday:function(a,el){ui.sel[el.getAttribute('data-wk')]=a; render()},
  openday:function(a){
    if(ui.tab==='day'||ui.tab==='spend'||ui.tab==='moments'||ui.tab==='fun'){
      /* already in the day tab: just switch the day in place, keep page, sub-tab and scroll position */
      ui.dayKey=a; render(); soft();
    } else {ui.dayKey=a; setTab('day')}
  },
  emode:function(a){ui.eMode=a; ui.cs={}; render(); swapLite()},
  eprev:function(){ui.eAnchor=shiftAnchor(ui.eAnchor,ui.eMode,-1); ui.cs={}; render()},
  enext:function(){ui.eAnchor=shiftAnchor(ui.eAnchor,ui.eMode,1); ui.cs={}; render()},
  enow:function(){ui.eAnchor=todayKey(); ui.cs={}; render()},
  gmode:function(a){ui.gMode=a; render(); swapLite()},
  gprev:function(){ui.gAnchor=gShift(ui.gAnchor,ui.gMode,-1); render()},
  gnext:function(){ui.gAnchor=gShift(ui.gAnchor,ui.gMode,1); render()},
  gnow:function(){ui.gAnchor=todayKey(); render()}
};
function importBackup(txt){
  var o; try{o=JSON.parse(txt)}catch(e){toast('\u0627\u0644\u0645\u0644\u0641 \u0645\u0634 \u0646\u0633\u062e\u0629 \u0635\u0627\u0644\u062d\u0629'); return}
  if(!o||typeof o!=='object'||o.app!=='yawmi'||!o.days||typeof o.days!=='object'){toast('\u0627\u0644\u0645\u0644\u0641 \u0645\u0634 \u0646\u0633\u062e\u0629 \u0645\u0646 \u064a\u0648\u0645\u064a'); return}
  var nd=0, nm=0, ng=0;
  Object.keys(o.days).forEach(function(k){
    if(typeof k!=='string'||k.length>12) return;
    var b=norm(o.days[k]), l=days[k];
    if(!l||b.u>l.u){days[k]=b; ver[k]=(ver[k]||0)+1; dirty[k]=true; queue(k); nd++}
  });
  if(o.goals&&typeof o.goals==='object'&&(+o.goals.u||0)>(goals.u||0)){goals=Object.assign({pray:5,taskRate:80},o.goals); ver.goals=(ver.goals||0)+1; dirty.goals=true; queue('goals'); ng=1}
  if(o.moments&&typeof o.moments==='object') Object.keys(o.moments).forEach(function(i){
    var b=normMom(o.moments[i],i), l=moms[b.id];
    if(!l||b.u>l.u){var ph=o.photos&&o.photos[b.id]; if(typeof ph==='string'&&ph.indexOf('data:image/')===0){imgPut(b.id,ph); if(!(l&&l.aid===b.aid)){b.aid=null; upQ.push(b.id)}}
    moms[b.id]=b; delete gone[b.id]; var mk='m:'+b.id; pumpUp(); ver[mk]=(ver[mk]||0)+1; dirty[mk]=true; queue(mk); nm++}
  });
  saveLocal(); render();
  toast(nd||nm||ng?('\u0627\u062a\u0633\u062a\u0648\u0631\u062f '+nd+' \u064a\u0648\u0645 \u0648 '+nm+' \u0644\u062d\u0638\u0629'):'\u0645\u0641\u064a\u0634 \u062c\u062f\u064a\u062f \u0641\u064a \u0627\u0644\u0646\u0633\u062e\u0629');
}
document.addEventListener('change',function(e){
  var f=e.target;
  if(f&&f.id==='impF'&&f.files&&f.files[0]){
    var fr=new FileReader();
    fr.onerror=function(){toast('\u062a\u0639\u0630\u0651\u0631\u062a \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0645\u0644\u0641')};
    fr.onload=function(){importBackup(String(fr.result))};
    fr.readAsText(f.files[0]); f.value='';
  }
});
var DELS={deltask:1,delnote:1,delbike:1,delspend:1,delmom:1,delglow:1};
document.addEventListener('click',function(e){
  var t=tgt(e).closest('[data-act]');
  if(t&&DELS[t.getAttribute('data-act')]&&!t.classList.contains('arm')){
    t.classList.add('arm'); t.setAttribute('data-old',t.textContent); t.textContent='احذف';
    setTimeout(function(){if(t.classList.contains('arm')){t.classList.remove('arm'); t.textContent=t.getAttribute('data-old')||'\u00d7'}},3000);
    return;
  }
  if(t){var f=A_[t.getAttribute('data-act')]; if(f){try{f(t.getAttribute('data-arg'),t)}catch(err){toast('حصلت مشكلة، حاول تاني'); try{render()}catch(x){}}} return}
  var st=tgt(e).closest('[data-step]');
  if(st){var sw=st.closest('.pcw'); if(sw){var sc=CH[sw.getAttribute('data-ch')]; if(sc){var ni=(ui.cs[sw.getAttribute('data-ch')]||0)+(+st.getAttribute('data-step')); if(ni>=0&&ni<sc.items.length){pickBar(sw,ni); revealBar(sw,ni)}}} return}
  var pk=tgt(e).closest('[data-pick]');
  if(pk){var pw=pk.closest('.pcw'); if(pw){var pi=+pk.getAttribute('data-pick'); pickBar(pw,pi); revealBar(pw,pi)} return}
});
function revealBar(w,i){
  var sc=w.querySelector('.pcs'), c=CH[w.getAttribute('data-ch')]; if(!sc||!c) return;
  var max=sc.scrollWidth-sc.clientWidth; if(max<=2) return;
  var x=c.W-c.pr-c.slot*(i+0.5), l=x-sc.scrollLeft, m=c.slot*1.5, t=null;
  if(l<m) t=x-m; else if(l>sc.clientWidth-m) t=x-(sc.clientWidth-m);
  if(t===null) return;
  t=Math.max(0,Math.min(max,t));
  if(Math.abs(t-sc.scrollLeft)<1) return;
  sc.scrollTo({left:t,behavior:'smooth'});
}
function initScrollers(){
  Array.prototype.forEach.call(document.querySelectorAll('.pcs'),function(sc){
    var id=sc.getAttribute('data-sc'), w=sc.closest('.pcw'), sl=w&&w.querySelector('.pc-sl'), c=CH[id]; if(!sl||!c) return;
    var max=sc.scrollWidth-sc.clientWidth;
    if(max<=2){sl.style.display='none'; return}
    var sel=ui.cs[id]!=null?ui.cs[id]:0;
    sc.scrollLeft=Math.max(0,Math.min(max,c.W-c.pr-c.slot*(sel+0.5)-sc.clientWidth/2));
    sl.style.setProperty('--tw',Math.max(40,Math.round(sl.clientWidth*sc.clientWidth/sc.scrollWidth))+'px');
    function sync(){sl.value=Math.round(sc.scrollLeft/max*1000)}
    w._sync=sync; sync(); var sd=false; sl.addEventListener('pointerdown',function(){sd=true}); sl.addEventListener('pointerup',function(){sd=false}); sl.addEventListener('pointercancel',function(){sd=false}); sc.addEventListener('scroll',function(){if(!sd) sync()});
    sl.addEventListener('input',function(){sc.scrollLeft=sl.value/1000*max});
  });
}
(function(){
  var d=null;
  document.addEventListener('pointerdown',function(e){var svg=tgt(e).closest&&tgt(e).closest('.pcw svg'); if(!svg) return; var w=svg.closest('.pcw'), id=w.getAttribute('data-ch'); d={svg:svg,w:w,id:id,x:e.clientX,i:ui.cs[id]||0,moved:false,pid:e.pointerId}});
  document.addEventListener('pointermove',function(e){
    if(!d) return; var c=CH[d.id]; if(!c) return; var dx=e.clientX-d.x;
    if(!d.moved){if(Math.abs(dx)<6) return; d.moved=true; try{d.svg.setPointerCapture(d.pid)}catch(x){}}
    var r=d.svg.getBoundingClientRect(), vdx=dx/r.width*c.W, i=d.i-Math.round(vdx/c.slot);
    i=Math.max(0,Math.min(c.items.length-1,i)); pickBar(d.w,i); revealBar(d.w,i);
  });
  function end(){if(d&&d.moved) window._pcMoved=Date.now(); d=null}
  document.addEventListener('pointerup',end); document.addEventListener('pointercancel',end);
  document.addEventListener('click',function(e){if(Date.now()-(window._pcMoved||0)<350&&tgt(e).closest&&tgt(e).closest('.pcw svg')){e.stopPropagation(); e.preventDefault()}},true);
})();
function initScrollersOld(){
  Array.prototype.forEach.call(document.querySelectorAll('.pcs'),function(sc){
    var id=sc.getAttribute('data-sc'), w=sc.closest('.pcw'), sl=w&&w.querySelector('.pc-sl'), c=CH[id]; if(!sl||!c) return;
    var max=sc.scrollWidth-sc.clientWidth;
    if(max<=2){sl.style.display='none'; return}
    var sel=ui.cs[id]!=null?ui.cs[id]:0;
    sc.scrollLeft=Math.max(0,Math.min(max,c.W-c.pr-c.slot*(sel+0.5)-sc.clientWidth/2));
    sl.style.setProperty('--tw',Math.max(40,Math.round(sl.clientWidth*sc.clientWidth/sc.scrollWidth))+'px');
    sl.value=Math.round(sc.scrollLeft/max*1000);
    var lock=false;
    var snapT=null;
    sc.addEventListener('scroll',function(){
      if(!lock) sl.value=Math.round(sc.scrollLeft/max*1000);
      var i=Math.floor((c.W-c.pr-(sc.scrollLeft+sc.clientWidth/2))/c.slot); i=Math.max(0,Math.min(c.items.length-1,i));
      pickBar(w,i);
      clearTimeout(snapT);
      snapT=setTimeout(function(){
        if(lock) return;
        var tx=Math.max(0,Math.min(max,c.W-c.pr-c.slot*(i+0.5)-sc.clientWidth/2));
        if(Math.abs(tx-sc.scrollLeft)>1) sc.scrollTo({left:tx,behavior:'smooth'});
      },140);
    });
    sl.addEventListener('input',function(){lock=true; sc.scrollLeft=sl.value/1000*max; requestAnimationFrame(function(){lock=false})});
  });
}
document.addEventListener('mousedown',function(e){
  var b=tgt(e).closest&&tgt(e).closest('[data-act="saveride"],[data-act="addtask"],[data-act="addnote"]');
  if(b) e.preventDefault();
});
document.addEventListener('keydown',function(e){
  var ta=tgt(e).tagName==='TEXTAREA';
  if(e.key==='Enter'&&(ta?(e.ctrlKey||e.metaKey):!e.shiftKey)){
    var a=tgt(e).getAttribute&&tgt(e).getAttribute('data-enter');
    if(a&&A_[a]){e.preventDefault(); try{A_[a]()}catch(err){toast('حصلت مشكلة، حاول تاني')}}
  }
});
document.addEventListener('change',function(e){
  var el=e.target; if(!el||(el.id!=='momImg'&&el.id!=='momCam')) return;
  var f=el.files&&el.files[0]; try{el.value=''}catch(x){}
  if(!f) return;
  readImg2(f,function(r){ if(!r){toast('مقدرتش أقرأ الصورة'); return} ui.momImg=r.t; ui.momFull=r.f; ui.momFullOf=r.t; render() });
});
function growMom(){var t=gid('momTx'); if(!t) return; t.style.height='auto'; t.style.height=Math.min(t.scrollHeight+2,260)+'px'}
document.addEventListener('input',function(e){var t=e.target; if(!t) return; if(t.id==='wrW') ui.wrW=t.value; else if(t.id==='wrN') ui.wrN=t.value; if(t.id==='momTx') growMom(); else if(t.id==='tkTx'||t.id==='ntTx'){t.style.height='auto'; t.style.height=Math.min(t.scrollHeight+2,160)+'px'}});
document.addEventListener('change',function(e){var t=e.target; if(t&&t.id==='cmRt'&&goals.camp){goals.camp.r=t.value||null; commit('goals')}});
/* the calendar he picks is remembered, so the list stops coming back */
document.addEventListener('change',function(e){
  var t=e.target; if(!t||t.id!=='caC'||!t.value) return;
  calPickSave(t.value); ui.calPick=false; render();
});
/* wird / adhkar reminder time: save into goals.wr, sync settings, then re-sync the worker reminder list */
document.addEventListener('change',function(e){
  var t=e.target; if(!t||!t.getAttribute||t.getAttribute('data-wr')===null) return;
  var key=t.getAttribute('data-wr'), v=String(t.value||'').trim();
  if(!goals.wr||typeof goals.wr!=='object') goals.wr={};
  if(/^\d{1,2}:\d{2}$/.test(v)) goals.wr[key]=remPad(v); else delete goals.wr[key];
  goals.u=Date.now(); saveLocal(); queue('goals'); syncRem();
  if(t.classList) t.classList.toggle('has',!!goals.wr[key]);
});
var goalTimer=null;
document.addEventListener('input',function(e){
  var g=tgt(e).getAttribute&&tgt(e).getAttribute('data-goal'); if(!g) return;
  var v=parseFloat(digits(tgt(e).value)); if(!(v>0)) return;
  var cap=(g==='pray')?5:100; if(v>cap){v=cap; tgt(e).value=v; toast('أعلى قيمة '+cap+(g==='pray'?'':'%'))} setGoal(g,v); render();
  clearTimeout(goalTimer); goalTimer=setTimeout(function(){ver.goals=(ver.goals||0)+1; dirty.goals=true; queue('goals')},500);
});
var rz=null;
window.addEventListener('resize',function(){clearTimeout(rz); rz=setTimeout(function(){if(ui.tab==='review') render()},150)});
window.addEventListener('hashchange',function(){
  var h=location.hash.slice(1); if(['day','month','review','goals'].indexOf(h)>=0&&h!==ui.tab){ui.tab=h; render()}
});

/* ---------- tap haptics + swipe the photo viewer away ---------- */
document.addEventListener('pointerdown',function(e){var b=tgt(e).closest&&tgt(e).closest('button,[data-act]'); if(b&&!b.disabled) hap(6)},{passive:true});
(function(){
  var y0=null, dy=0;
  function lbEls(){var lb=document.querySelector('.lightbox'); return lb?[lb,lb.querySelector('img')]:null}
  document.addEventListener('touchstart',function(e){y0=(tgt(e).closest&&tgt(e).closest('.lightbox')&&e.touches.length===1)?e.touches[0].clientY:null; dy=0},{passive:true});
  document.addEventListener('touchmove',function(e){
    if(y0==null) return; var l=lbEls(); if(!l) return; dy=e.touches[0].clientY-y0;
    if(l[1]) l[1].style.transform='translateY('+dy+'px)';
    l[0].style.background='rgba(0,0,0,'+(0.9*(1-Math.min(1,Math.abs(dy)/400)))+')';
  },{passive:true});
  document.addEventListener('touchend',function(){
    if(y0==null) return; y0=null; var l=lbEls();
    if(Math.abs(dy)>100){A_.momclose()}
    else if(l){if(l[1]) l[1].style.transform=''; l[0].style.background=''}
    dy=0;
  });
})();
/* ---------- midnight rollover + ride check ---------- */
var lastToday=todayKey();
function rollover(){
  var nk=todayKey(); if(nk===lastToday) return;
  var old=lastToday; lastToday=nk;
  if(ui.dayKey===old) ui.dayKey=nk;
  if(ui.eAnchor===old) ui.eAnchor=nk;
  if(ui.gAnchor===old) ui.gAnchor=nk;
  var n=new Date();
  if(ui.mY===+old.slice(0,4)&&ui.mM===monthOf(old)){ui.mY=n.getFullYear(); ui.mM=n.getMonth()}
  var tl=gid('todayLabel'); if(tl) tl.textContent=WD[wIdx(nk)]+' '+n.getDate()+' '+MONTHS[n.getMonth()];
  render();
}
document.addEventListener('visibilitychange',function(){if(!document.hidden) rollover()});
window.addEventListener('focus',rollover);
setInterval(rollover,30000);
document.addEventListener('click',function(e){var m=gid('menuP'); if(m&&!m.hidden&&!tgt(e).closest('.mwrap')){m.hidden=true; gid('menuB').setAttribute('aria-expanded','false')}});
setInterval(function(){var e=gid('nxP'); if(e){var h=nextP(ui.dayKey,ptimes(ui.dayKey)); if(h) e.outerHTML=h}},20000);
function rideCheck(km,mins){
  if(km>500) return 'المسافة كبيرة أوي (أكتر من 500 كم)، راجعها';
  if(mins>1440) return 'الوقت أكتر من 24 ساعة، راجعه';
  if(mins>0&&km/(mins/60)>80) return 'السرعة مش منطقية ('+num(km/(mins/60))+' كم/س)، راجع المسافة أو الوقت';
  return '';
}
(function(){var t=document.querySelector('.top'); if(!t) return; function f(){document.documentElement.style.setProperty('--topH',t.offsetHeight+'px')} f(); if(window.ResizeObserver) new ResizeObserver(f).observe(t); window.addEventListener('resize',f)})();
function themeLbl(){var e=gid('themeL'); if(!e||!window.__yawmiTheme) return; var m=window.__yawmiTheme(); e.textContent=m==='light'?'فاتح':m==='dark'?'غامق':'تلقائي'}
/* the drawer's version line on the web; inside the app native.js fills it from the installed APK */
function addVerLine(){
  var menu=gid('menuP'); if(!menu) return;
  var d=menu.querySelector('[data-yawmi-version]');
  if(!d){ d=document.createElement('div'); d.className='verline'; d.setAttribute('data-yawmi-version','1'); menu.appendChild(d) }
  if(d.getAttribute('data-native')==='1'||d.textContent) return;
  d.textContent='الإصدار '+APP_VER.name;
}
/* ---------- native (Android app) hook: read-only view of what the shell needs ---------- */
window.YawmiApp={remItems:remItems,ptimes:ptimes,getDay:getDay,addDays:addDays,todayKey:todayKey,hhmm:hhmm,remPad:remPad,remPassed:remPassed,PR:PR,WRD:WRD,goals:function(){return goals},days:function(){return days},st:function(){return st},cal:function(){return CAL},bikeStats:bikeStats,agg:agg,weekStart:weekStart,prayN:prayN,rideW:rideW,startRide:function(){A_.startride()},wgo:function(a){return A_.wgo(a)},openEv:evOpenById};
document.addEventListener('change',function(e){
  var el=e.target;
  if(!el||el.id!=='fFile'||!el.files||!el.files.length) return;
  var file=el.files[0], fr=new FileReader();
  fr.onload=function(){ feedAddFromText(String(fr.result||''),(file.name||'').replace(/\.ics$/i,'')||'ملف مستورد') };
  fr.onerror=function(){ toast('مقدرتش أقرا الملف') };
  fr.readAsText(file);
});
/* ================= أوامر يومي: شريط بيفهم الكلام وينفذه =================
   كله على الجهاز: مفيش سيرفر ولا مفتاح ولا نت. القارئ هنا بيحوّل الجملة المصرية
   لخطة (أو أكتر)، والمنفّذ بيعملها في بيانات يومي نفسها. */
/* >>> cmd-core */
var CMDPEND = null, CMDLAST = null, CMDSLEARN = null, CMDNOTE = null, CMDSENT = '', CMDASK = null;

/* ---------- الجمل اللي اتعلمها من تصحيحه ----------
   أول مرة بيسأل سؤال واحد وبياخد الرد، فبيحفظ الجملة + الرد عشان المرة الجاية
   ينفذها على طول. المحفوظ هو الرد بس (بالليل / 20:00 / 50)، مش تاريخ ثابت،
   فلو قلتها بكرة تتحسب من بكرة. */
var CMDLEARN = {};
try { CMDLEARN = JSON.parse(localStorage.getItem('yawmi.cmdlearn') || '{}') || {} } catch (e) { CMDLEARN = {} }
/* وقفنا نحفظ نص جمله. المحفوظ القديم لسه مقروء عشان لو حب يمسحه، بس مفيش
   حاجة جديدة بتتحفظ: الفهم من المخ في كل مرة، ومش بنخزّن كلامه. */
var CMDLEARN_ON = false;
function cmdLearnSave(){ try { localStorage.setItem('yawmi.cmdlearn', JSON.stringify(CMDLEARN)) } catch (e) {} }
function cmdLearnGet(s){ var k = cmdNorm(s); return k ? (CMDLEARN[k] || null) : null }
function cmdLearnSet(s, kind, value, label){
  if (!CMDLEARN_ON) return;
  var key = cmdNorm(s);
  if (!key || !kind || value == null || value === '') return;
  CMDLEARN[key] = { kind: kind, value: String(value), label: String(label || value), t: Date.now(), raw: String(s) };
  var keys = Object.keys(CMDLEARN);
  if (keys.length > 120) {
    keys.sort(function (a, b) { return (CMDLEARN[a].t || 0) - (CMDLEARN[b].t || 0) });
    delete CMDLEARN[keys[0]];
  }
  cmdLearnSave();
}
function cmdLearnDel(key){ if (CMDLEARN[key]) { delete CMDLEARN[key]; cmdLearnSave() } }
function cmdLearnList(){
  return Object.keys(CMDLEARN).map(function (k) { return { k: k, raw: CMDLEARN[k].raw || k, t: CMDLEARN[k].t || 0 } })
    .sort(function (a, b) { return b.t - a.t });
}

/* الحروف والأرقام: تشكيل وتطويل وأرقام عربية وهندية وألف ويا وتاء مربوطة */
function cmdNorm(s){
  s = String(s == null ? '' : s);
  s = s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
  s = s.replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660) });
  s = s.replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0) });
  s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه');
  s = s.replace(/(^|\s)لل/g, '$1ال');
  s = s.replace(/[،,؛;!؟?"«»]/g, ' ').replace(/\s+/g, ' ').trim();
  return s;
}
function cmdHas(s, words){ return new RegExp('(^|\\s)(?:' + words + ')(?=\\s|$)').test(s) }
