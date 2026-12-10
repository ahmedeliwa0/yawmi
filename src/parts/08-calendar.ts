/* ---------- التقويم: the phone's own calendar (inside the APK) + يومي's own times ---------- */
var CAL_KEY='yawmi.cal';
var CAL={granted:null, canWrite:false, cals:[], primary:'', ev:[], err:'', busy:false, loadedFor:'', asked:false, add:false, saving:false, dur:60, pick:'', wEv:null, wState:'', wAt:0};
try{CAL.pick=localStorage.getItem(CAL_KEY)||''}catch(e){}
function calNative(){return !!(window.YawmiCal)}
function calPickSave(v){CAL.pick=v||''; try{if(v) localStorage.setItem(CAL_KEY,v); else localStorage.removeItem(CAL_KEY)}catch(e){}}
function calMs(k,hh,mm){var d=parse(k); d.setHours(hh||0,mm||0,0,0); return d.getTime()}
function calCells(){
  var out=[], w=monthWeeks(ui.cY,ui.cM);
  w.forEach(function(s){for(var i=0;i<7;i++) out.push(addDays(s,i))});
  return out;
}
/* every date key an event covers (all-day events use the phone's own day numbers) */
function calSpan(e){
  var out=[], k, end, g=0;
  if(e.allDay&&e.d0){k=e.d0; end=e.d1||e.d0}
  else{k=key(new Date(+e.begin)); end=key(new Date(Math.max(+e.begin,+e.end-1)))}
  while(k<=end&&g<40){out.push(k); k=addDays(k,1); g++}
  return out;
}
function calFor(k){
  var out=[];
  CAL.ev.forEach(function(e){if(calSpan(e).indexOf(k)>=0) out.push(e)});
  return out;
}
function calTime(e){
  if(e.allDay) return 'طوال اليوم';
  var d=new Date(+e.begin);
  return hm(p2(d.getHours())+':'+p2(d.getMinutes()));
}
/* what sits under an event title: the time, then the calendar it came from, then the place.
   A calendar that has never been renamed is displayed by its account address, which is not a
   name and must never show up here, so anything address-shaped is dropped. */
function calSub(e){
  var out=[calTime(e)], nm=String(e.calName||'').trim();
  if(nm&&nm.indexOf('@')<0) out.push(esc(nm));
  if(e.loc) out.push(esc(e.loc));
  return out.join(' · ');
}
/* the second line of an appointment row: which calendar, and where */
function calMeta(e){
  var out=[], nm=String(e.calName||'').trim();
  if(nm&&nm.indexOf('@')<0) out.push(esc(nm));
  if(e.cat) out.push(esc(e.cat));
  if(e.feed) out.push('من '+esc(feedLabel(e.feed)||'تقويم مستورد'));
  if(e.loc) out.push(esc(e.loc));
  return out.join(' · ');
}
function calIsShared(c){return !!(c&&c.owner&&c.account&&String(c.owner).toLowerCase()!==String(c.account).toLowerCase())}
function calLabel(c){
  if(!c) return '';
  var nm=String(c.name||'').trim()||'تقويم', bits=[];
  if(calIsShared(c)) bits.push('مشترك');
  else if(nm.indexOf('@')>=0) bits.push('حسابك');
  else if(/^Holidays in /i.test(nm)||/^Birthday calendar$/i.test(nm)) bits.push('جاهز من جوجل');
  bits.push(nm);
  if(!c.writable) bits.push('للقراءة بس');
  return bits.join(' · ');
}
/* Events added in the app are also kept in يومي's own day record, next to the tasks, so they
   sync the same way and show on the web. Each record keeps the id of the phone-calendar event
   it created (pid); that id is how one appointment is shown once instead of twice. */
function evRec(k,id){return ((days[k]&&days[k].evs)||[]).filter(function(x){return x.id===id})[0]||null}
function evKey(x){return key(new Date(+x.s))}
function ownEvs(k){return ((days[k]&&days[k].evs)||[]).filter(function(x){return !x.del&&evKey(x)===k})}
function evMarkDel(k,id){
  var d=days[k]; if(!d||!d.evs) return;
  d.evs.forEach(function(x){ if(x.id===id){ x.del=true; x.w='web' } });
  commit(k);
}
/* A change made on the web touches only يومي's record. The next time the app opens it brings the
   phone calendar in line with that record (or removes the phone event the web deleted), so both
   surfaces show the same appointment. */
function evReconcile(){
  if(!calNative()||!CAL.granted||!window.YawmiCal) return;
  var jobs=[];
  Object.keys(days).forEach(function(k){
    ((days[k]&&days[k].evs)||[]).forEach(function(x){ if(x.pid&&(x.del||x.w==='web')) jobs.push({k:k,x:x}) });
  });
  if(!jobs.length) return;
  var work=jobs.slice(0,20).map(function(j){
    var x=j.x;
    if(x.del){
      return window.YawmiCal.del({eventId:x.pid}).then(function(){ evDrop(j.k,x.id) }).catch(function(){});
    }
    return window.YawmiCal.update({eventId:x.pid,title:x.t,begin:+x.s,end:+x.e}).then(function(){
      var d=editDay(j.k);
      (d.evs||[]).forEach(function(y){ if(y.id===x.id) y.w='app' });
      commit(j.k);
    }).catch(function(){});
  });
  Promise.all(work).then(function(){ CAL.loadedFor=''; if(ui.tab==='cal') render() });
}
function evSave(k,rec){
  var d=editDay(k); d.evs=d.evs||[];
  var hit=false;
  d.evs.forEach(function(x,i){if(x.id===rec.id){d.evs[i]=rec; hit=true}});
  if(!hit) d.evs.push(rec);
  commit(k);
}
function evDrop(k,id){
  if(!days[k]||!days[k].evs) return;
  days[k].evs=days[k].evs.filter(function(x){return x.id!==id}); commit(k);
}
/* كل موعد في يومي بينبّه في ميعاده بالظبط. الجدولة نفسها بتحصل مع كل حفظ، لأن commit بينده
   syncRem، فالتعديل والحذف بيتبعوا الموعد من غير أي خطوة زيادة. اللي هنا هو السؤال: أول موعد
   بيسأل عن إذن الإشعارات والمنبّه الدقيق بدل ما التنبيه يفشل في السكوت. */
function apptNotify(){
  if(!window.YawmiNotify) return;
  var first=false;
  try{ first=!localStorage.getItem('yawmi.appt.asked') }catch(e){}
  window.YawmiNotify.ensure().then(function(s){
    s=s||{};
    if(first){ try{ localStorage.setItem('yawmi.appt.asked','1') }catch(e){} }
    if(s.notif===false){
      toast('الإشعارات مقفولة ليومي — الموعد مش هينبّهك. الإعدادات › التطبيقات › يومي › الإشعارات');
      return;
    }
    if(s.exact===false){
      if(first&&confirm('عشان التنبيه يجي في ميعاد الموعد بالظبط، لازم تسمح لـ يومي بـ«المنبهات والتذكيرات». أفتحلك الإعدادات؟'))
        window.YawmiNotify.openSettings();
      else if(!first) toast('المنبّه الدقيق مقفول — التنبيه ممكن يتأخر شوية');
    }
  }).catch(function(){});
}
/* من التنبيه للموعد: يفتح يوم الموعد في التقويم، وبعده ورقة الموعد نفسه */
function evOpenById(id){
  if(!id) return false;
  var k='', rec=null;
  Object.keys(days).forEach(function(x){
    ((days[x]&&days[x].evs)||[]).forEach(function(y){ if(y&&y.id===id&&!y.del){ rec=y; k=x } });
  });
  if(!rec) return false;
  ui.cY=+k.slice(0,4); ui.cM=+k.slice(5,7)-1; ui.cSel=k; CAL.add=false;
  setTab('cal');
  calEvOpen('|'+(+rec.s)+'|'+rec.id+'|'+k);
  return true;
}

/* ================= استيراد تقويم =================
   Moodle (وأي حد تاني) بيصدّر تقويمه كملف ics. الصفحة بتاخد رابط أو ملف أو نص ملزوق،
   بتقرا الـVEVENT وتخليهم مواعيد في يومي نفسها — بنفس الشكل اللي التقويم بيعرضه، وبنفس
   تنبيه الموعد اللي اتعمل في 0.1.16. */
/* >>> ics-core */
function icsText(t){return String(t==null?'':t).replace(/\r\n/g,'\n').replace(/\r/g,'\n').replace(/\n[ \t]/g,'')}
function icsUn(s){return String(s==null?'':s).replace(/\\[nN]/g,'\n').replace(/\\,/g,',').replace(/\\;/g,';').replace(/\\\\/g,'\\')}
/* 20261205 (يوم كامل) أو 20261205T200000Z (UTC) أو 20261205T200000 (توقيت الجهاز) */
function icsDate(v){
  v=String(v==null?'':v).trim();
  var m=/^(\d{4})(\d{2})(\d{2})$/.exec(v);
  if(m) return {t:new Date(+m[1],+m[2]-1,+m[3],0,0,0,0).getTime(),allDay:true};
  m=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(v);
  if(!m) return null;
  if(m[7]==='Z') return {t:Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6]),allDay:false};
  return {t:new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6],0).getTime(),allDay:false};
}
function icsProp(b,name){
  var re=new RegExp('^'+name+'[;:]([^\\n]*)$','m'), m=re.exec(b);
  if(!m) return '';
  var line=m[0], i=line.indexOf(':');
  return i<0?'':line.slice(i+1);
}
/* تكرار بسيط: DAILY/WEEKLY/MONTHLY/YEARLY مع INTERVAL وCOUNT وUNTIL، ومحدود بـ200 نسخة */
function icsRepeat(ev,out){
  var R={}, i;
  String(ev.rr||'').split(';').forEach(function(p){var a=p.split('='); if(a[0]) R[a[0].toUpperCase()]=a[1]||''});
  var freq=String(R.FREQ||'').toUpperCase();
  if(freq!=='DAILY'&&freq!=='WEEKLY'&&freq!=='MONTHLY'&&freq!=='YEARLY') return;
  var step=Math.max(1,+R.INTERVAL||1), count=Math.min(200,+R.COUNT||60), until=0, u=icsDate(R.UNTIL);
  if(u) until=u.t;
  var dur=(+ev.e||ev.s)-(+ev.s||0), d=new Date(ev.s), lim=ev.s+400*86400000, k=1;
  while(k<count){
    if(freq==='DAILY') d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+step,d.getHours(),d.getMinutes(),0,0);
    else if(freq==='WEEKLY') d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+7*step,d.getHours(),d.getMinutes(),0,0);
    else if(freq==='MONTHLY') d=new Date(d.getFullYear(),d.getMonth()+step,d.getDate(),d.getHours(),d.getMinutes(),0,0);
    else d=new Date(d.getFullYear()+step,d.getMonth(),d.getDate(),d.getHours(),d.getMinutes(),0,0);
    var ms=d.getTime();
    if(ms>lim||(until&&ms>until)) break;
    out.push({uid:ev.uid,sum:ev.sum,s:ms,e:ms+dur,allDay:ev.allDay,loc:ev.loc,desc:ev.desc,cat:ev.cat,rr:''});
    k++;
  }
}
function icsParse(text){
  var t=icsText(text), out=[], i=0;
  while(i<t.length){
    var a=t.indexOf('BEGIN:VEVENT',i);
    if(a<0) break;
    var b=t.indexOf('END:VEVENT',a);
    if(b<0) break;
    var blk=t.slice(a,b);
    var ds=icsDate(icsProp(blk,'DTSTART')), de=icsDate(icsProp(blk,'DTEND'));
    if(ds){
      var ev={uid:icsUn(icsProp(blk,'UID')).trim(),sum:icsUn(icsProp(blk,'SUMMARY')).replace(/\s+/g,' ').trim()||'موعد',
              s:ds.t,e:de?de.t:ds.t,allDay:ds.allDay,loc:icsUn(icsProp(blk,'LOCATION')).trim(),
              desc:icsUn(icsProp(blk,'DESCRIPTION')).trim(),cat:icsUn(icsProp(blk,'CATEGORIES')).trim(),
              rr:icsProp(blk,'RRULE').trim()};
      out.push(ev);
      if(ev.rr) icsRepeat(ev,out);
    }
    i=b+9;
  }
  return out;
}
/* <<< ics-core */

function h32(s){var h=5381,i=0; s=String(s==null?'':s); for(i=0;i<s.length;i++) h=((h*33)^s.charCodeAt(i))>>>0; return h.toString(36)}
function feeds(){ if(!Array.isArray(goals.feeds)) goals.feeds=[]; return goals.feeds }
function feedById(id){ return feeds().filter(function(f){return f&&f.id===id})[0]||null }
function feedLabel(id){ var f=feedById(id); return f?(f.name||'تقويم'):'' }
function feedEvId(fid,uid,start){ return 'ics-'+fid+'-'+h32(String(uid||'')+'@'+start) }
function feedHost(url){
  var m=/^https?:\/\/([^\/?#]+)/i.exec(String(url||''));
  return m?m[1]:'تقويم مستورد';
}
/* رابط Moodle بتصدير «user/monthnow» بيرجع فاضي؛ «all/recentupcoming» بيرجع التقويم كله */
function feedMoodleFix(url){
  var u=String(url||'');
  if(!/[?&]preset_/.test(u)) return u;
  return u.replace(/([?&])preset_what=[^&]*/,'$1preset_what=all').replace(/([?&])preset_time=[^&]*/,'$1preset_time=recentupcoming');
}
function feedErr(e){
  var m=(e&&(e.message||e.name))||String(e||'');
  if(/Failed to fetch|NetworkError|Load failed|CORS|TypeError/i.test(m)) return 'المتصفح مش بيسمح بقراءة الرابط من برّه — نزّل الملف والزقه، أو استخدم التطبيق';
  return m||'مقدرتش أجيبه';
}
/* مواعيد المصدر بتتحفظ كسجلات يومي نفسها، فبتظهر في التقويم وبتنبّه زي أي موعد */
function feedApply(fid,list){
  var f=feedById(fid);
  if(!f) return 0;
  var seen={}, touched={}, n=0;
  (list||[]).forEach(function(x){
    if(!x||!x.s) return;
    var id=feedEvId(fid,x.uid,x.s);
    if(seen[id]) return;
    seen[id]=1;
    var k=key(new Date(x.s)), d=editDay(k), hit=false;
    d.evs=d.evs||[];
    var rec={id:id,t:x.sum,s:x.s,e:(x.e==null?x.s:x.e),loc:x.loc||'',cal:'',w:'ics',feed:fid,uid:x.uid||'',cat:x.cat||''};
    d.evs.forEach(function(y,i){ if(y&&y.id===id){ d.evs[i]=rec; hit=true } });
    if(!hit) d.evs.push(rec);
    touched[k]=1; n++;
  });
  /* اللي اتشال من المصدر بيتشال من يومي */
  Object.keys(days).forEach(function(k){
    var evs=(days[k]&&days[k].evs)||[], keep=[], cut=false;
    evs.forEach(function(y){ if(y&&y.feed===fid&&!seen[y.id]){ cut=true; return } keep.push(y) });
    if(cut){ days[k].evs=keep; touched[k]=1 }
  });
  f.n=n; f.at=Date.now(); f.empty=(n===0);
  Object.keys(touched).forEach(function(k){ commit(k) });
  commit('goals');
  return n;
}
/* تقويم واحد بيتشال ومعه كل مواعيده */
function feedDrop(fid){
  var touched={};
  Object.keys(days).forEach(function(k){
    var evs=(days[k]&&days[k].evs)||[];
    if(!evs.some(function(y){return y&&y.feed===fid})) return;
    days[k].evs=evs.filter(function(y){return !(y&&y.feed===fid)});
    touched[k]=1;
  });
  goals.feeds=feeds().filter(function(f){return f&&f.id!==fid});
  Object.keys(touched).forEach(function(k){ commit(k) });
  commit('goals');
}
function feedNew(url,name){
  var id='f'+h32(String(url||name||'')+Date.now());
  feeds().push({id:id,name:name||feedHost(url),url:url||'',at:0,n:0,err:'',empty:false});
  commit('goals');
  return id;
}
/* الرابط بيتقري من طبقة أندرويد (مفيش CORS هناك)؛ في المتصفح بنجرّب وبنشرح لو اترفض */
function feedFetch(url){
  if(window.YawmiFeed&&window.YawmiFeed.fetch) return window.YawmiFeed.fetch(url);
  if(!/^https?:\/\//i.test(url)) return Promise.reject(new Error('الرابط لازم يبدأ بـ http'));
  if(!window.fetch) return Promise.reject(new Error('المتصفح ده مش بيعرف يقرا الروابط'));
  return fetch(url,{cache:'no-store'}).then(function(r){
    if(!r.ok) throw new Error('السيرفر رد '+r.status);
    return r.text();
  });
}
function feedRefresh(fid,manual){
  var f=feedById(fid);
  if(!f) return Promise.resolve();
  if(!f.url){ if(manual) toast('التقويم ده اتضاف من ملف، مفيش رابط يتحدّث منه'); return Promise.resolve() }
  if(manual){ f.err=''; render() }
  var url=f.url;
  return feedFetch(url).then(function(txt){
    var list=icsParse(txt);
    if(!list.length&&/[?&]preset_/.test(url)){
      var alt=feedMoodleFix(url);
      if(alt!==url) return feedFetch(alt).then(function(t2){
        var l2=icsParse(t2);
        if(l2.length){ f.url=alt; return {list:l2,fixed:true} }
        return {list:[],fixed:false};
      });
    }
    return {list:list,fixed:false};
  }).then(function(r){
    var n=feedApply(fid,r.list);
    if(r.fixed) toast('الرابط ده كان بيرجع فاضي — ظبطته على «كل المواعيد»');
    else if(!n) toast('الرابط رجع من غير ولا موعد. جرّب تصدير «كل المواعيد» من Moodle.');
    else toast(n===1?'اتستورد موعد واحد':(n+' موعد اتستوردوا'));
    if(manual||ui.page==='feeds') render();
  }).catch(function(e){
    f.err=feedErr(e); f.at=Date.now(); commit('goals');
    if(manual||ui.page==='feeds'){ render(); toast('مقدرتش أجيب التقويم: '+f.err) }
  });
}
function feedAddFromUrl(url){
  url=String(url||'').trim();
  if(!/^https?:\/\//i.test(url)){ toast('الصق رابط بيبدأ بـ http'); return }
  var fid=feedNew(url);
  render();
  feedRefresh(fid,false);
}
function feedAddFromText(txt,name){
  var list=icsParse(txt);
  if(!list.length){ toast('مفيش مواعيد في المحتوى ده'); return }
  var fid=feedNew('',name||'ملف مستورد');
  feedApply(fid,list);
  render();
  toast(list.length===1?'اتستورد موعد واحد':(list.length+' موعد اتستوردوا'));
}
/* كل مرة يفتح التطبيق: التقاويم اللي ليها رابط بتتحدّث (مرة كل عشر دقايق بالكتير) */
function feedAuto(){
  if(!window.YawmiFeed) return;
  feeds().forEach(function(f){
    if(!f||!f.url) return;
    if(Date.now()-(+f.at||0)<600000) return;
    feedRefresh(f.id,false);
  });
}
function feedsView(){
  var fs=feeds(), h='<div class="pgh"><button class="btn sm" data-act="pageback">› رجوع</button><b>استيراد تقويم</b></div>';
  h+='<div class="pg" style="--pc:var(--accent)">';
  h+='<div class="card"><b style="font-size:15px">رابط تقويم</b>'+
    '<div class="muted" style="font-size:13px;margin:6px 0 10px">من Moodle: التقويم › تصدير › «كل المواعيد»، وخد الرابط اللي فيه authtoken. الرابط بيفضل يتحدّث لوحده.</div>'+
    '<input type="url" id="fUrl" dir="ltr" placeholder="https://lms.example.edu/calendar/export_execute.php?..." autocomplete="off">'+
    '<button class="btn primary" data-act="feedadd" style="width:100%;margin-top:10px">استورد من الرابط</button></div>';
  h+='<div class="card"><b style="font-size:15px">ملف .ics</b>'+
    '<input type="file" id="fFile" accept=".ics,text/calendar,text/plain" aria-label="ملف التقويم" style="margin-top:10px;width:100%">'+
    '<div class="field-label" style="margin-top:12px">أو الزق محتوى الملف</div>'+
    '<textarea id="fTxt" rows="3" dir="ltr" placeholder="BEGIN:VCALENDAR ..." style="margin-top:6px;font-size:12px"></textarea>'+
    '<button class="btn" data-act="feedpaste" style="width:100%;margin-top:8px">استورد اللي مكتوب</button></div>';
  if(fs.length){
    h+='<div class="card"><b style="font-size:15px">التقاويم المستوردة</b>';
    fs.forEach(function(f){
      var st=f.at?('آخر تحديث '+agoTxt(f.at)):'لسه ما اتحدّثش';
      if(f.empty) st+=' · آخر مرة رجعت فاضية';
      if(f.err) st+=' · '+f.err;
      h+='<div style="border-top:1px solid var(--line);padding-top:12px;margin-top:12px">'+
        '<div class="row" style="justify-content:space-between;align-items:baseline"><b>'+esc(f.name||'تقويم')+'</b><small class="num muted">'+((+f.n||0)+' موعد')+'</small></div>'+
        '<div class="muted" style="font-size:12px;margin-top:4px">'+esc(st)+'</div>'+
        '<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm" data-act="feedrefresh" data-arg="'+esc(f.id)+'">حدّث</button>'+
        '<button class="btn sm" data-act="feeddel" data-arg="'+esc(f.id)+'" style="color:var(--danger)">احذفه ومعه مواعيده</button></div></div>';
    });
    h+='</div>';
  }else{
    h+='<div class="card"><div class="empty">مفيش تقويم مستورد لسه.</div></div>';
  }
  h+='<div class="card"><div class="muted" style="font-size:12px">مواعيد المستورد بتتحدّث من المصدر كل ما تفتح التطبيق، وأي تعديل عليها في يومي بيرجع زي ما هو في المصدر. حذف التقويم بيشيل مواعيده كلها مرة واحدة.</div></div>';
  h+='</div>';
  return h;
}
/* the day's list: the phone's own events plus the ones يومي recorded, minus any that are
   both (same phone event id), sorted by start time */
function calAll(k){
  var out=[], byPid={}, gone={};
  ((days[k]&&days[k].evs)||[]).forEach(function(x){
    if(x.del){ if(x.pid) gone[String(x.pid)]=1; return }
    if(x.pid) byPid[String(x.pid)]=x;
  });
  calFor(k).forEach(function(e){
    if(e.eventId&&gone[String(e.eventId)]) return;
    var r=e.eventId?byPid[String(e.eventId)]:null;
    if(r){ e.recId=r.id; e.recDay=k }
    out.push(e);
  });
  ownEvs(k).forEach(function(x){
    var dup=false;
    out.forEach(function(e){ if(e.eventId&&String(e.eventId)===String(x.pid||'-')) dup=true });
    if(dup) return;
    out.push({begin:+x.s,end:+x.e,title:x.t,allDay:false,cal:x.cal||'',calName:'',loc:x.loc||'',recId:x.id,recDay:k,eventId:x.pid||'',feed:x.feed||'',cat:x.cat||''});
  });
  return out.sort(function(a,b){return (+a.begin)-(+b.begin)});
}
/* the one calendar new events go into: his pick if it still exists, else his own writable
   primary calendar, else the first writable one. Chosen once, not every time. */
function calTarget(){
  var pick=CAL.pick||'';
  var c=(CAL.cals||[]).filter(function(x){return String(x.id)===String(pick)})[0];
  if(!c||!c.writable) c=(CAL.cals||[]).filter(function(x){return x.writable&&x.primary})[0]||(CAL.cals||[]).filter(function(x){return x.writable})[0];
  return c||null;
}
function calEnsure(){
  if(!calNative()){CAL.granted=false; return}
  var tag=ui.cY+'-'+ui.cM;
  if(CAL.busy||CAL.loadedFor===tag) return;
  CAL.busy=true; CAL.loadedFor=tag; CAL.err='';
  window.YawmiCal.status().then(function(s){
    CAL.granted=!!(s&&s.granted); CAL.canWrite=!!(s&&s.write);
    if(!CAL.granted) return null;
    return window.YawmiCal.calendars().then(function(r){
      CAL.cals=(r&&r.calendars)||[]; CAL.primary=(r&&r.primary)||'';
      var ks=calCells();
      return window.YawmiCal.events(calMs(ks[0]),calMs(ks[ks.length-1])+86400000).then(function(ev){
        CAL.ev=(ev&&ev.events)||[]; CAL.err=(ev&&ev.err)||'';
        try{evReconcile()}catch(e){}
      });
    });
  }).catch(function(e){CAL.err=String((e&&(e.message||e))||'')}).then(function(){
    CAL.busy=false;
    if(ui.tab==='cal') render();
    calUpStart();
  });
}
function calAsk(){
  if(!calNative()) return;
  CAL.asked=true; CAL.busy=true;
  window.YawmiCal.request().then(function(s){
    CAL.granted=!!(s&&s.granted); CAL.canWrite=!!(s&&s.write);
  }).catch(function(){}).then(function(){
    CAL.busy=false; CAL.loadedFor='';
    if(ui.tab==='cal') render();
  });
}
/* ---------- what the home-screen calendar card reads ----------
   The card has to read what the calendar page reads, and it must never say "no appointments"
   just because the app has not looked at the phone's calendar yet. So the app reads the next
   two weeks when it starts, not only when the calendar tab is opened, and records why the list
   could be empty: no permission, still reading, or a read that failed. */
function calUpStart(){
  if(!calNative()){CAL.wState='off'; calUpPush(); return}
  var now=Date.now();
  window.YawmiCal.status().then(function(s){
    CAL.granted=!!(s&&s.granted); CAL.canWrite=!!(s&&s.write);
    if(!CAL.granted){CAL.wState='perm'; return null}
    return window.YawmiCal.events(now,now+14*86400000).then(function(ev){
      CAL.wEv=(ev&&ev.events)||[]; CAL.err=(ev&&ev.err)||'';
      CAL.wState=CAL.err?'err':'ok';
    });
  }).catch(function(e){
    CAL.err=String((e&&(e.message||e))||''); CAL.wState='err';
  }).then(function(){
    CAL.wAt=Date.now();
    calUpPush();
  });
}
/* one push once the answer is in, so the card stops saying "reading" as soon as it can */
function calUpPush(){
  if(!CAL.wState||CAL.wState==='wait') return;
  try{ if(window.yawmiWidgetPush) window.yawmiWidgetPush(true) }catch(e){}
}
function calOwnTimes(k){
  var PT=ptimes(k), wr=(goals.wr&&typeof goals.wr==='object')?goals.wr:{}, out=[];
  PR.forEach(function(p){out.push({t:PT[p[0]],n:p[1]})});
  WRD.forEach(function(w){
    var v=wr[w[0]];
    if(!v||!/^\d{1,2}:\d{2}$/.test(v)) return;
    var a=String(v).split(':');
    out.push({t:(+a[0])+(+a[1])/60,n:w[1]});
  });
  out.sort(function(a,b){return a.t-b.t});
  return out;
}
function calView(){
  calEnsure();
  var y=ui.cY, m=ui.cM, tk=todayKey(), ks=calCells(), sel=ui.cSel||tk;
  if(monthOf(sel)!==m||+sel.slice(0,4)!==y) sel=(y===new Date().getFullYear()&&m===new Date().getMonth())?tk:y+'-'+p2(m+1)+'-01';
  var h='<div class="pgh"><b>التقويم</b>'+(calNative()&&CAL.granted?'<button class="btn sm" data-act="calrefresh">تحديث</button>':'')+'</div>';

  h+='<div class="card calcard"><div class="datenav"><button class="icon-btn" data-act="calprev" aria-label="الشهر اللي قبله">›</button>'+
    '<div class="t"><b>'+MONTHS[m]+' '+y+'</b><span class="num">'+daysIn(y,m)+' يوم</span></div>'+
    '<button class="icon-btn" data-act="calnext" aria-label="الشهر اللي بعده">‹</button></div>'+
    ((y!==new Date().getFullYear()||m!==new Date().getMonth())?'<div style="text-align:center;margin-top:8px"><button class="btn sm" data-act="caltoday">ارجع لشهر النهارده</button></div>':'')+
    '<div class="calwd">'+WDS.map(function(w){return '<span>'+w+'</span>'}).join('')+'</div><div class="calgrid">';

  ks.forEach(function(k){
    var ev=calAll(k), inM=(monthOf(k)===m&&+k.slice(0,4)===y);
    h+='<button class="calc'+(inM?'':' off')+(k===tk?' today':'')+(k===sel?' sel':'')+'" data-act="calsel" data-arg="'+k+'" aria-pressed="'+(k===sel)+'" aria-label="'+longDate(k)+(ev.length?' · '+ev.length+' موعد':'')+'">'+
      '<span class="d num">'+dayNum(k)+'</span><span class="dots">'+
      ev.slice(0,3).map(function(e){return '<i style="background:'+esc(e.color||'var(--accent)')+'"></i>'}).join('')+'</span></button>';
  });
  h+='</div>';
  if(!calNative()) h+='<div class="calnote">تقويم الموبايل بيظهر جوه تطبيق أندرويد بس. اللي هنا مواعيد يومي.</div>';
  else if(CAL.err) h+='<div class="calnote">'+esc(CAL.err)+'</div>';
  h+='</div>';

  /* the day */
  h+='<div class="card calday"><h2>'+longDate(sel)+'</h2>';
  var evList=calAll(sel);
  if(evList.length) h+='<ul class="list calev">'+evList.map(function(e){
    var mt=calMeta(e);
    return '<li data-act="calev" data-arg="'+esc(String(e.eventId||''))+'|'+(+e.begin||0)+'|'+esc(e.recId||'')+'|'+esc(e.recDay||'')+'"><span class="tx"><span class="l1"><span class="cdot" style="background:'+esc(e.color||'var(--accent)')+'"></span><b>'+esc(e.title)+'</b><small class="num">'+calTime(e)+'</small></span>'+(mt?'<em class="l2">'+mt+'</em>':'')+'</span></li>';
  }).join('')+'</ul>';
  else if(calNative()&&CAL.granted) h+='<div class="empty">'+(CAL.busy?'بنجيب مواعيد اليوم…':'مفيش مواعيد في اليوم ده.')+'</div>';
  h+='<div class="own-h">مواعيد يومي · توقيت مطاي</div><ul class="list calev">'+calOwnTimes(sel).map(function(o){
    return '<li><span class="tx"><span class="l1"><span class="cdot" style="background:var(--accent)"></span><b>'+esc(o.n)+'</b><small class="num">'+pf(o.t)+'</small></span></span></li>';
  }).join('')+'</ul></div>';

  /* imported feeds */
  h+='<button class="card mcard" data-act="feedopen"><span class="mc-h"><span class="fold-t"><b>استيراد تقويم</b><small class="num">'+(feeds().length||'')+'</small></span><i class="chev" aria-hidden="true">‹</i></span><span class="fold-pv">مواعيد Moodle أو أي ملف ics</span></button>';

  /* adding */
  if(!calNative()){
    h+='<div class="card"><div class="muted" style="font-size:13px">إضافة موعد للتقويم متاحة في تطبيق أندرويد.</div></div>';
  }else if(!CAL.granted){
    h+='<div class="card"><b style="font-size:16px">محتاجين إذن التقويم</b>'+
      '<div class="muted" style="font-size:13px;margin-top:6px">يومي بيقرا مواعيد فونك ويعرضها هنا، ويقدر يضيف موعد جديد. مفيش حاجة بتطلع من الفون.</div>'+
      '<button class="btn primary" data-act="calask" style="margin-top:12px;width:100%">'+(CAL.asked?'جرّب تسمح تاني':'اسمح بالتقويم')+'</button>'+
      '<div class="muted" style="font-size:12px;margin-top:8px">لو شاشة الإذن مش ظاهرة: الإعدادات › التطبيقات › يومي › الأذونات › التقويم.</div></div>';
  }else if(CAL.add){
    var nn=new Date(), hh=nn.getHours(), mm2=nn.getMinutes()>=30?30:0;
    var defT=p2(Math.min(23,hh+1))+':'+p2(mm2), tg=calTarget();
    h+='<div class="card"><h2>موعد جديد <small>'+longDate(ui.cSel||todayKey())+'</small></h2>'+
      '<label class="field-label" for="caT">اسم الموعد</label><input type="text" id="caT" placeholder="مثال: دكتور" data-enter="calsave" autocomplete="off">'+
      '<div class="row" style="gap:8px;margin-top:10px"><div style="flex:1 1 130px"><label class="field-label" for="caD">اليوم</label><input type="date" id="caD" value="'+(ui.cSel||todayKey())+'"></div>'+
      '<div style="flex:1 1 100px"><label class="field-label" for="caS">الساعة</label><input type="time" id="caS" value="'+defT+'"></div></div>'+
      '<div class="field-label" style="margin-top:10px">المدة</div><div class="row" style="gap:6px">'+[[30,'30 د'],[60,'ساعة'],[90,'ساعة ونص'],[120,'ساعتين']].map(function(x){
        return '<button class="chip num" data-act="caldur" data-arg="'+x[0]+'" aria-pressed="'+(+CAL.dur===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
      ((CAL.cals.length>1&&ui.calPick)?'<label class="field-label" for="caC" style="margin-top:10px">التقويم</label><select id="caC">'+CAL.cals.map(function(c){
        return '<option value="'+esc(c.id)+'"'+(tg&&String(c.id)===String(tg.id)?' selected':'')+(c.writable?'':' disabled')+'>'+esc(calLabel(c))+'</option>'}).join('')+'</select>'+
        '<button class="btn ghost sm" data-act="calpick" data-arg="0" style="margin-top:8px">خليه زي ما هو</button>':
        (tg?'<div class="muted" style="font-size:13px;margin-top:10px">هيتحفظ في: '+esc(calLabel(tg))+(CAL.cals.length>1?' <button class="btn ghost sm" data-act="calpick" data-arg="1">تغيير</button>':'')+'</div>':''))+
      '<div class="row" style="gap:8px;margin-top:14px"><button class="btn primary" style="flex:1" data-act="calsave">'+(CAL.saving?'بينزل…':'أضف الموعد')+'</button><button class="btn" style="flex:1" data-act="caladdclose">إلغاء</button></div>'+
      '<div class="muted" style="font-size:12px;margin-top:8px">الموعد بيتحفظ في تقويم الفون نفسه، فهيظهر في أي تطبيق تقويم عندك.</div></div>';
  }else{
    h+='<div class="card caladd"><button class="btn primary" data-act="caladdopen" style="width:100%">+ إضافة موعد</button></div>';
  }
  return h;
}
/* tapping an event opens it prefilled: saving changes that appointment, deleting removes it.
   It may be a phone-calendar event, a record يومي keeps (web too), or both. */
var calEvUI=null;
function calEvClose(){var b=gid('calBox'); if(b&&b.parentNode) b.parentNode.removeChild(b); calEvUI=null}
function calEvFind(a){
  var p=String(a||'').split('|'), pid=p[0]||'', b=+p[1]||0, rid=p[2]||'', dk=p[3]||'';
  var rec=rid?evRec(dk,rid):null;
  var inst=pid?(CAL.ev||[]).filter(function(e){return String(e.eventId)===pid&&+e.begin===b})[0]:null;
  if(!inst&&!rec) return null;
  return {inst:inst||null,rec:rec||null,day:dk||(rec?evKey(rec):key(new Date(b||Date.now())))};
}
function calEvOpen(a,dur){
  var f=calEvFind(a); if(!f) return;
  /* a browser cannot reach the phone's calendar: there an appointment opens only when يومي has
     its own record of it, and saving changes that record */
  if(!f.rec&&!calNative()) return;
  var inst=f.inst, rec=f.rec;
  var title=inst?inst.title:(rec?rec.t:'');
  var begin=inst?(+inst.begin):(rec?+rec.s:0);
  var end=inst?(+inst.end):(rec?+rec.e:begin);
  var allDay=inst?!!inst.allDay:false;
  var calId=inst?String(inst.cal||''):(rec?String(rec.cal||''):'');
  var loc=inst?(inst.loc||''):(rec?(rec.loc||''):'');
  var c=(CAL.cals||[]).filter(function(x){return String(x.id)===calId})[0];
  var beg=new Date(+begin), mins=Math.max(5,Math.round((end-begin)/60000))||60;
  calEvClose();
  calEvUI={eventId:inst?String(inst.eventId):'',recId:rec?rec.id:'',day:f.day,begin:begin,allDay:allDay,
           dur:+dur||mins,cal:calId,loc:loc};
  var dk=key(beg), tm=p2(beg.getHours())+':'+p2(beg.getMinutes());
  var h='<h3>تعديل الموعد</h3>'+
    '<label class="field-label" for="ceT">اسم الموعد</label><input type="text" id="ceT" value="'+esc(title)+'" data-enter="calevsave" autocomplete="off">';
  if(!allDay){
    h+='<div class="fr"><div><label class="field-label" for="ceD">اليوم</label><input type="date" id="ceD" value="'+dk+'"></div>'+
       '<div><label class="field-label" for="ceS">الساعة</label><input type="time" id="ceS" value="'+tm+'"></div></div>'+
       '<div class="field-label">المدة</div><div class="row" style="gap:6px">'+[[30,'30 د'],[60,'ساعة'],[90,'ساعة ونص'],[120,'ساعتين']].map(function(x){
         return '<button class="chip num" data-act="calevdur" data-arg="'+x[0]+'" aria-pressed="'+(+calEvUI.dur===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>';
  }else{
    h+='<div class="muted" style="font-size:13px">موعد طوال اليوم: تقدر تغيّر اسمه أو تحذفه.</div>';
  }
  h+='<div class="muted" style="font-size:13px">التقويم: '+esc(c?calLabel(c):'يومي')+'</div>'+
     (rec&&rec.feed?'<div class="muted" style="font-size:12px">مستورد من: '+esc(feedLabel(rec.feed)||'تقويم')+'</div>':'')+
     (calNative()?'':'<div class="muted" style="font-size:12px">التعديل هنا في يومي، وبيتزامن مع تقويم الفون أول ما تفتح التطبيق.</div>')+
     '<div class="acts"><button class="btn primary" data-act="calevsave">حفظ</button><button class="btn" data-act="calevcancel">إلغاء</button><button class="btn" data-act="calevdel" style="color:var(--danger)">احذف</button></div>';
  var box=document.createElement('div'); box.id='calBox'; box.className='edb'; box.setAttribute('data-act','calevcancel');
  box.innerHTML='<div class="sh" data-act="calstop" role="dialog" aria-label="تعديل الموعد">'+h+'</div>';
  document.body.appendChild(box);
  var fe=box.querySelector('input'); if(fe){fe.focus(); try{var n=fe.value.length; fe.setSelectionRange(n,n)}catch(err){}}
}

/* ================= الدراسة: المواد وملفاتها وأيام الامتحانات =================
   المواد وسجلات الملفات بتتحفظ جوه goals.study، فبتركب نفس مستند Firestore بتاع
   باقي التطبيق وبتظهر على كل أجهزته. ملفات الـPDF نفسها لأ: بتتحفظ في IndexedDB
   على الجهاز اللي اترفعت منه (نفس قاعدة بيانات صور اللحظات)، لأن مستند Firestore
   سقفه 1 ميجا وكتاب مادة أكبر من كده بكتير. يعني القايمة في كل حتة، والملف في
   المكان اللي رفعته منه. */
var STUDY_SEED=LS+'.study.seed';
function studyData(){
  if(!goals.study||typeof goals.study!=='object') goals.study={};
  var s=goals.study;
  if(!Array.isArray(s.subs)) s.subs=[];
  if(!Array.isArray(s.files)) s.files=[];
  s.subs=s.subs.filter(function(x){return x&&x.id}).map(function(x){return {id:String(x.id),name:String(x.name||'مادة'),exam:/^\d{4}-\d{2}-\d{2}$/.test(String(x.exam||''))?x.exam:'',note:String(x.note||'')}});
  s.files=s.files.filter(function(x){return x&&x.id&&x.sub}).map(function(x){return {id:String(x.id),sub:String(x.sub),name:String(x.name||'ملف'),size:+x.size||0,added:+x.added||0}});
  return s;
}
function stSub(id){return studyData().subs.filter(function(x){return x.id===String(id)})[0]||null}
function stFileRec(id){return studyData().files.filter(function(x){return x.id===String(id)})[0]||null}
function stFilesOf(sub){return studyData().files.filter(function(x){return x.sub===String(sub)}).sort(function(a,b){return b.added-a.added})}
function stLeft(k){ if(!k) return null; return Math.round((parse(k)-parse(todayKey()))/864e5) }
function stDays(n){
  if(n===1) return 'يوم واحد';
  if(n===2) return 'يومين';
  if(n>=3&&n<=10) return n+' أيام';
  return n+' يوم';
}
function stLeftTxt(n){
  if(n===null) return 'من غير يوم';
  if(n===0) return 'النهارده';
  if(n===1) return 'بكرة';
  if(n===2) return 'بعد بكرة';
  if(n>0) return 'باقي '+stDays(n);
  if(n===-1) return 'كان امبارح';
  return 'عدّى من '+stDays(Math.abs(n));
}
/* the badge already says PDF, so the row shows the name without the extension */
function stDisp(n){ return String(n||'').replace(/\.pdf$/i,'') }
function stSorted(){
  return studyData().subs.slice().sort(function(a,b){
    if(!a.exam&&!b.exam) return a.name<b.name?-1:1;
    if(!a.exam) return 1;
    if(!b.exam) return -1;
    return a.exam<b.exam?-1:a.exam>b.exam?1:0;
  });
}
function stNearest(){
  var tk=todayKey(), best=null;
  stSorted().forEach(function(s){ if(!s.exam||s.exam<tk) return; if(!best||s.exam<best.exam) best=s });
  return best;
}
function stSize(n){
  if(!n) return '';
  if(n<1048576) return Math.max(1,Math.round(n/1024))+' كيلو';
  return (Math.round(n/1048576*10)/10)+' ميجا';
}
/* مواد الفرقة الأولى وأيام امتحانها من جدول العملي والشفوي اللي بعته يوم 6 ديسمبر.
   بتتحط مرة واحدة، ويقدر يغيّر اسمها أو تاريخها أو يشيلها. */
function stSeed(){
  try{ if(localStorage.getItem(STUDY_SEED)) return }catch(e){}
  var s=studyData();
  if(s.subs.length){ try{localStorage.setItem(STUDY_SEED,'1')}catch(e){} return }
  s.subs=[
    {id:uid(),name:'فيزياء ١',exam:'2026-12-12',note:'عملي وشفوي · 12:15 م'},
    {id:uid(),name:'أخلاق مهنية',exam:'2026-12-14',note:'11:15 ص'},
    {id:uid(),name:'تجارة إلكترونية',exam:'2026-12-15',note:'10:15 ص'},
    {id:uid(),name:'إنجليزي',exam:'2026-12-16',note:'1:15 م'},
    {id:uid(),name:'مقدمة في علوم الحاسب',exam:'2026-12-19',note:'حسب لجنة الامتحان · 9:30–1:30'},
    {id:uid(),name:'رياضة',exam:'',note:'التحريري يبدأ 26 ديسمبر'}
  ];
  try{localStorage.setItem(STUDY_SEED,'1')}catch(e){}
  goals.u=Date.now(); saveLocal(); queue('goals');
}

/* الملفات نفسها: مخزن 'pdf' جوه نفس قاعدة بيانات الصور */
function idbPdf(mode,fn){
  return idb().then(function(db){return new Promise(function(ok,no){
    var tx=db.transaction('pdf',mode), q=fn(tx.objectStore('pdf'));
    tx.oncomplete=function(){ok(q&&q.result)}; tx.onerror=tx.onabort=function(){no(tx.error)};
  })});
}
function filePut(id,b){return idbPdf('readwrite',function(s){return s.put(b,id)})}
function fileGet(id){return idbPdf('readonly',function(s){return s.get(id)}).catch(function(){return null})}
function fileDel(id){return idbPdf('readwrite',function(s){return s.delete(id)}).catch(function(){})}

/* قراءة الـPDF: pdf.js بيتحمّل أول مرة يفتح ملف بس، فمش بيتقل التطبيق */
var pdfP=null, STV={doc:null,page:1,pages:0,id:''};
function pdfLib(){
  if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if(pdfP) return pdfP;
  pdfP=new Promise(function(ok,no){
    var s=document.createElement('script'); s.src='pdf.min.js';
    s.onload=function(){ try{ window.pdfjsLib.GlobalWorkerOptions.workerSrc='pdf.worker.min.js' }catch(e){}; ok(window.pdfjsLib) };
    s.onerror=function(){ pdfP=null; no(new Error('no-lib')) };
    document.head.appendChild(s);
  });
  return pdfP;
}
function stvClose(){ var b=gid('stView'); if(b&&b.parentNode) b.parentNode.removeChild(b); STV={doc:null,page:1,pages:0,id:''} }
function stvPage(p){
  if(!STV.doc) return;
  p=Math.max(1,Math.min(STV.pages,p)); STV.page=p;
  var body=gid('stvB'), lab=gid('stvN');
  if(lab) lab.textContent=p+' / '+STV.pages;
  if(!body) return;
  STV.doc.getPage(p).then(function(pg){
    var w=Math.max(120,(body.clientWidth||320)-20), vp=pg.getViewport({scale:1}), dpr=Math.min(2,window.devicePixelRatio||1);
    var sc=Math.max(0.2,w/vp.width)*dpr, v=pg.getViewport({scale:sc}), c=document.createElement('canvas');
    c.width=Math.round(v.width); c.height=Math.round(v.height);
    pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise.then(function(){
      var im=document.createElement('img'); im.className='stv-pg'; im.alt='';
      im.src=c.toDataURL('image/png');
      im.style.width=Math.round(v.width/dpr)+'px';
      body.innerHTML=''; body.appendChild(im);
      c.width=0; c.height=0;
    }).catch(function(){});
  }).catch(function(){ body.innerHTML='<div class="stv-msg">مش قادر أعرض الصفحة دي.</div>' });
}
function stvOpen(id){
  var f=stFileRec(id); if(!f) return;
  var box=document.createElement('div'); box.id='stView'; box.className='stv';
  box.innerHTML='<div class="stv-top"><button class="x" data-act="stclose" aria-label="اقفل">×</button><b>'+esc(stDisp(f.name))+'</b><span class="num" id="stvN" dir="ltr">…</span></div>'+
    '<div class="stv-body" id="stvB"><div class="stv-msg">بجهّز الملف…</div></div>'+
    '<div class="stv-foot"><button class="btn sm" data-act="stprev">‹ اللي قبله</button><a class="btn sm" id="stvDl" download="'+esc(f.name)+'">نزّله</a><button class="btn sm" data-act="stnext">اللي بعده ›</button></div>';
  document.body.appendChild(box);
  var body=gid('stvB');
  Promise.all([fileGet(id),pdfLib()]).then(function(r){
    var blob=r[0], lib=r[1];
    if(!blob){ body.innerHTML='<div class="stv-msg">الملف نفسه مش على الجهاز ده.<br>القايمة بتتزامن مع أجهزتك، والملف بيتحفظ على الجهاز اللي رفعته منه.<br>ارفع نفس الملف تاني من المادة.</div>'; return }
    var url=URL.createObjectURL(blob), dl=gid('stvDl'); if(dl) dl.href=url;
    return blob.arrayBuffer().then(function(buf){ return lib.getDocument({data:buf}).promise }).then(function(doc){
      STV.doc=doc; STV.pages=doc.numPages; STV.id=id; stvPage(1);
    });
  }).catch(function(){ body.innerHTML='<div class="stv-msg">مش قادر أفتح الملف ده.</div>' });
}
function stUpload(input,subId){
  var f=input.files&&input.files[0]; if(!f) return;
  if(!/pdf$/i.test(f.name)&&f.type!=='application/pdf'){ toast('الملف لازم يكون PDF'); input.value=''; return }
  if(f.size>83886080){ toast('الملف أكبر من ٨٠ ميجا'); input.value=''; return }
  var id=uid();
  filePut(id,f).then(function(){
    studyData().files.push({id:id,sub:String(subId),name:f.name,size:f.size,added:Date.now()});
    commit('goals'); toast('اتضاف: '+f.name);
  }).catch(function(){ toast('مش قادر أحفظ الملف على الجهاز') });
  input.value='';
}

/* شيت تعديل المادة */
var stUI=null;
function stEdit(id){
  var s=id?stSub(id):null;
  stUI={id:id||'',name:s?s.name:'',exam:(s&&s.exam)||'',note:(s&&s.note)||'',ym:(s&&s.exam?s.exam.slice(0,7):todayKey().slice(0,7)),pick:false};
  stEditDraw();
}
/* one month of tappable days; picking a day never raises the keyboard */
function stCalHtml(){
  var u=stUI, ym=u.ym||todayKey().slice(0,7), y=+ym.slice(0,4), m=+ym.slice(5,7)-1;
  var lead=wIdx(y+'-'+p2(m+1)+'-01'), n=daysIn(y,m), tk=todayKey(), h='';
  h+='<div class="h"><button type="button" class="btn ghost sm" data-act="dpPrev" aria-label="الشهر اللي قبله">›</button><b>'+MONTHS[m]+' '+y+'</b><button type="button" class="btn ghost sm" data-act="dpNext" aria-label="الشهر اللي بعده">‹</button></div><div class="g">';
  ['سبت','أحد','اثن','ثلا','أرب','خمي','جمع'].forEach(function(w){h+='<span class="wd">'+w+'</span>'});
  for(var i=0;i<lead;i++) h+='<span></span>';
  for(var d=1;d<=n;d++){
    var k=y+'-'+p2(m+1)+'-'+p2(d);
    h+='<button type="button" class="d'+(k===u.exam?' on':'')+(k===tk?' today':'')+'" data-act="dpPick" data-arg="'+k+'" aria-label="'+longDate(k)+'">'+d+'</button>';
  }
  h+='</div>'+(u.exam?'<div class="foot"><button type="button" class="btn ghost sm" data-act="dpClear">امسح اليوم</button></div>':'');
  return h;
}
function dpPaint(){
  var u=stUI; if(!u) return;
  var b=gid('stE');
  if(b) b.innerHTML='<b>'+(u.exam?longDate(u.exam):'اختار اليوم')+'</b><span>'+(u.exam?u.exam:'من غير يوم')+'</span>';
  var c=gid('stCal');
  if(c) c.innerHTML=u.pick?('<div class="dpcal">'+stCalHtml()+'</div>'):'';
}
function stEditDraw(){
  var old=gid('stBox'); if(old&&old.parentNode) old.parentNode.removeChild(old);
  var u=stUI; if(!u) return;
  var box=document.createElement('div'); box.id='stBox'; box.className='edb';
  box.innerHTML='<div class="sh" role="dialog" aria-label="مادة">'+
    '<h3>'+(u.id?'تعديل المادة':'مادة جديدة')+'</h3>'+
    '<div class="bd">'+
      '<div><label class="field-label" for="stN">اسم المادة</label><input type="text" id="stN" value="'+esc(u.name)+'" placeholder="مثال: فيزياء ١" autocomplete="off"></div>'+
      '<div><span class="field-label">يوم الامتحان</span>'+
        '<button type="button" class="dp" id="stE" data-act="dpOpen"><b>—</b><span></span></button>'+
        '<div id="stCal"></div></div>'+
      '<div><label class="field-label" for="stM">ملاحظة (اختياري)</label><input type="text" id="stM" value="'+esc(u.note)+'" placeholder="الوقت أو اللجنة"></div>'+
    '</div>'+
    '<div class="acts"><button class="btn primary" data-act="stsave">حفظ</button><button class="btn" data-act="stcancel">إلغاء</button>'+(u.id?'<button class="btn" data-act="stdelsub" style="color:var(--danger)">احذف</button>':'')+'</div></div>';
  document.body.appendChild(box);
  dpPaint();
}

function studyView(){
  stSeed();
  var subs=stSorted(), near=stNearest(), h='';
  h+='<div class="pgh"><b>الدراسة</b><button class="btn sm" data-act="stnewsub">+ مادة</button></div>';
  if(near){
    var nn=stLeft(near.exam), nf=stFilesOf(near.id).length;
    h+='<div class="card stband"><div class="stband-h"><span class="tag">أقرب امتحان</span><b class="num">'+stLeftTxt(nn)+'</b></div>'+
      '<div class="stband-n">'+esc(near.name)+'</div>'+
      '<div class="stband-m">'+longDate(near.exam)+(near.note?' · '+esc(near.note):'')+(nf?' · '+nf+' ملف':' · مفيش ملفات')+'</div></div>';
  }
  if(!subs.length){
    h+='<div class="card"><div class="muted" style="font-size:14px;line-height:1.6">ابدأ بمادة واحدة: اسمها ويوم امتحانها، وبعد كده ارفع ملفاتها.</div>'+
      '<button class="btn primary" data-act="stnewsub" style="width:100%;margin-top:12px">+ مادة جديدة</button></div>';
  }
  subs.forEach(function(s){
    var fs=stFilesOf(s.id), n=stLeft(s.exam);
    h+='<div class="card stsub"><div class="stsub-h"><div style="min-width:0"><b>'+esc(s.name)+'</b>'+
      '<span class="stsub-m'+(n!==null&&n>=0&&n<=3?' soon':'')+'">'+(s.exam?longDate(s.exam)+' · '+stLeftTxt(n):'من غير يوم امتحان')+(s.note?' · '+esc(s.note):'')+'</span></div>'+
      '<span class="stbadge num">'+(fs.length?fs.length+' ملف':'فاضي')+'</span></div>';
    if(fs.length){
      h+='<ul class="list stfiles">'+fs.map(function(f){
        return '<li><span class="pdfi">PDF</span><button class="tx" data-act="stopen" data-arg="'+f.id+'" style="background:none;border:0;padding:0;text-align:right;color:inherit;font:inherit;flex:1;min-width:0"><b>'+esc(stDisp(f.name))+'</b><small>'+(stSize(f.size)||'ملف')+'</small></button><button class="x" data-act="stdel" data-arg="'+f.id+'" aria-label="احذف الملف">×</button></li>';
      }).join('')+'</ul>';
    }
    h+='<div class="row" style="gap:8px;margin-top:'+(fs.length?'8px':'12px')+'"><button class="btn sm" data-act="stpick" data-arg="'+s.id+'">+ ارفع PDF</button>'+
      '<button class="btn ghost sm" data-act="stedit" data-arg="'+s.id+'">تعديل</button></div>'+
      '<input class="stfile" type="file" accept="application/pdf,.pdf" id="stf-'+s.id+'"></div>';
  });
  h+='<div class="muted" style="font-size:11.5px;line-height:1.6;padding:2px 4px">الملفات محفوظة على الجهاز اللي رفعتها منه. المواد وأيام الامتحانات وقايمة الملفات بتتزامن مع كل أجهزتك.</div>';
  return h;
}

/* ================= بحث في كل حاجة ================= */
function sqNorm(s){
  return String(s||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
}
function searchHits(q){
  var nq=sqNorm(q); if(nq.length<2) return [];
  var out=[], add=function(k,kind,txt,extra,act,arg){ out.push({k:k||'',kind:kind,txt:String(txt||''),extra:extra||'',act:act||'sjump',arg:arg===undefined?(k||''):arg}) };
  var hit=function(s){ return sqNorm(s).indexOf(nq)>=0 };
  Object.keys(days).forEach(function(k){
    var d=days[k]; if(!d) return;
    (d.tasks||[]).forEach(function(t){ if(hit(t.t)) add(k,'مهمة',t.t,t.d?'خلصت':'مفتوحة') });
    (d.notes||[]).forEach(function(x){ if(hit(x.t)) add(k,'ملاحظة',x.t,x.at||'') });
    (d.evs||[]).forEach(function(e){ if(hit(e.t)) add(k,'موعد',e.t,'') });
    (d.expenses||[]).forEach(function(x){ if(hit(x.n)||hit(x.c)) add(k,'مصروف',(x.n||x.c||''),x.a?String(x.a):'') });
    (d.ev||[]).forEach(function(x){ if(hit(x.txt)) add(k,'تسجيل',x.txt,'') });
  });
  Object.keys(moms).forEach(function(id){ var m=moms[id]; if(hit(m.t)) add(m.k,'لحظة',m.t,m.at||'') });
  (goals.g||[]).forEach(function(x){ if(hit(x.t)) add('','هدف',x.t,'','sggoals','') });
  (goals.habs||[]).forEach(function(x){ if(hit(x.t)) add('','عادة',x.t,'','sggoals','') });
  var sd=studyData();
  sd.subs.forEach(function(s){ if(hit(s.name)) add('','مادة',s.name,s.exam?longDate(s.exam):'','sgstudy','') });
  sd.files.forEach(function(f){ if(hit(f.name)) add('','ملف',f.name,stSize(f.size),'sgstudy','') });
  return out.sort(function(a,b){ return (b.k||'')<(a.k||'')?-1:(b.k||'')>(a.k||'')?1:0 }).slice(0,80);
}
function searchBody(q){
  if(sqNorm(q).length<2) return '<div class="card srlist"><div class="srnote">اكتب حرفين على الأقل. البحث بيلف على كل المهام والملاحظات والمواعيد والمصروفات واللحظات والمواد، من أول يوم لآخر يوم.</div></div>';
  var hits=searchHits(q);
  if(!hits.length) return '<div class="card srlist"><div class="srnote">مفيش حاجة فيها «'+esc(q)+'».</div></div>';
  var h='<div class="card srlist">'+hits.map(function(x){
    return '<button class="srhit" data-act="'+x.act+'" data-arg="'+esc(x.arg)+'"><span class="srkind">'+x.kind+'</span><span class="st">'+esc(x.txt)+'</span><span class="sd num">'+(x.k?longDate(x.k):esc(x.extra))+'</span></button>';
  }).join('')+'</div>';
  h+='<div class="muted" style="font-size:11.5px;padding:2px 4px">'+hits.length+' نتيجة</div>';
  return h;
}
function searchView(){
  var q=ui.sq||'';
  return '<div class="pgh"><b>بحث</b></div>'+
    '<div class="card"><div class="sqbox"><span class="si"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></span>'+
    '<input type="search" id="sq" value="'+esc(q)+'" placeholder="مهمة، ملاحظة، موعد، ملف…" autocomplete="off" enterkeyhint="search"></div></div>'+
    '<div id="sres">'+searchBody(q)+'</div>';
}
document.addEventListener('change',function(e){
  var t:any=e.target;
  if(t&&t.classList&&t.classList.contains('stfile')) stUpload(t,String(t.id||'').replace(/^stf-/,''));
});
document.addEventListener('input',function(e){
  var t=e.target;
  if(t&&t.id==='sq'){ ui.sq=t.value; var r=gid('sres'); if(r) r.innerHTML=searchBody(t.value) }
});
