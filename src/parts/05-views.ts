/* ---------- views ---------- */
function dayView(){
  var k=ui.dayKey, d=getDay(k), m=dayM(k), isToday=(k===todayKey());
  var h='';
  h+='<div class="card"><div class="datenav">'+
    '<button class="icon-btn" data-act="dnext" aria-label="اليوم اللي بعده">›</button>'.replace('dnext','dprev')+
    '<div class="t"><b>'+longDate(k)+'</b><span>'+(isToday?'النهارده':'')+'&nbsp;</span></div>'+
    '<button class="icon-btn" data-act="dnext" aria-label="اليوم اللي بعده">‹</button></div>'+
    (isToday?'':'<div style="text-align:center;margin-top:8px"><button class="btn sm" data-act="dtoday">ارجع للنهارده</button></div>')+'</div>';

  var hNav=h; h='';
  hNav+='<button class="card cmdbar" data-act="cmdopen" aria-label="أوامر يومي"><span class="cb-i" aria-hidden="true">💬</span><span class="cb-t">اكتبلي أمرك… «بكره ٥ العصر دكتور»</span></button>';
  // summary
  var sc=m.tracked?Math.round(m.score):0;
  h+='<div class="card"><div class="score-head"><div class="big num">'+sc+'<small>%</small></div><div><div class="lvl">'+(m.tracked?lvl(m.score):'لسه ما بدأتش')+'</div><div class="muted" style="font-size:13px;margin-top:4px">درجة اليوم (مهام + صلاة)</div></div></div>'+dayMeters(m,d)+'</div>';

  var pSum=h; h='';

  // tasks + notes: a summary card on this page, each opens its own full page
  var yk=addDays(k,-1), yUndone=getDay(yk).tasks.filter(function(t){return !t.d&&!t.mv&&!d.tasks.some(function(x){return x.t===t.t})});
  var done=d.tasks.filter(function(t){return t.d}).length, total=d.tasks.length;
  function tkTime(t){return t.c||t.a||t.z||0}
  var tl=d.tasks.map(function(t,i){return {t:t,i:i}}).sort(function(a,b){return (tkTime(a.t)-tkTime(b.t))||(a.i-b.i)});
  var notes=d.notes.slice().sort(function(a,b){return a.at<b.at?-1:a.at>b.at?1:0});
  function mcard(id,title,count,pv,bar){
    return '<button class="card mcard" data-act="openpage" data-arg="'+id+'"><span class="mc-h"><span class="fold-t"><b>'+title+'</b><small class="num">'+count+'</small></span><i class="chev" aria-hidden="true">‹</i></span>'+(bar||'')+'<span class="fold-pv">'+pv+'</span></button>';
  }
  var nx=tl.filter(function(x){return !x.t.d})[0], ln=notes.length?notes[notes.length-1]:null;
  h=mcard('tasks','المهام',total?done+' من '+total:'مفيش مهام',total?(nx?'التالي: '+esc(nx.t.t):'كل المهام خلصت'):'اضغط عشان تضيف مهمة',
      total?'<span class="track" style="display:block;margin-top:12px"><span style="width:'+(done/total*100)+'%;background:var(--task)"></span></span>':'')+
    mcard('notes','ملاحظات اليوم',notes.length?notes.length+' ملاحظة':'مفيش ملاحظات',ln?'<span class="num">'+ln.at+'</span> · '+esc(ln.t.length>80?ln.t.slice(0,80)+'…':ln.t):'اكتب ملاحظة');
  function pageHead(title,sub){
    return '<div class="pgh"><button class="btn sm" data-act="pageback">› رجوع</button><b>'+title+'</b></div>';
  }
  var tasksPage=pageHead('المهام',total?done+' من '+total:'')+'<div class="pg" style="--pc:var(--task)"><div class="card">'+
    '<div class="addmini"><textarea id="tkTx" rows="1" placeholder="اكتب مهمة جديدة" aria-label="المهمة" data-enter="addtask"></textarea><input type="time" id="tkRm" aria-label="وقت التنبيه" title="وقت التنبيه (اختياري)"><button class="btn primary" data-act="addtask">أضف</button></div>'+
    (yUndone.length?'<div style="margin:10px 0 2px"><button class="btn sm" data-act="carry">رحّل '+yUndone.length+' من امبارح</button></div>':'');
  tasksPage+='</div>';
  if(total){
    tasksPage+='<div class="card tkl">'+tl.map(function(o){
      var t=o.t, bits=[], open=(ui.tkMenu===t.id);
      if(t.a&&t.z) bits.push('من '+clock(t.a)+' ← '+clock(t.z)+((t.z-t.a>=60000)?' · '+dur(t.z-t.a):''));
      else if(t.z) bits.push('إلى '+clock(t.z));
      else if(t.a) bits.push('من '+clock(t.a));
      if(t.r) bits.push('⏰ '+esc(t.r));
      if(t.fr) bits.push('↪ '+shortD(t.fr));
      return '<div class="tkr'+(t.d?' done':'')+'"><button class="tkc" role="checkbox" aria-checked="'+(!!t.d)+'" data-act="toggletask" data-arg="'+t.id+'" aria-label="تمت">'+(t.d?'✓':'')+'</button>'+
      '<span class="tki" aria-hidden="true">'+taskIcon(t.t)+'</span><div class="tkt" data-act="edit" data-arg="task:'+t.id+'" role="button" aria-label="تعديل"><span class="tt">'+esc(t.t)+'</span>'+(bits.length?'<small class="num">'+bits.join(' · ')+'</small>':'')+'</div>'+
      '<div class="tkm">'+(open?'<button class="tkb'+((t.a&&!t.d)?' on':'')+'" data-act="starttask" data-arg="'+t.id+'" aria-label="ابدأ المهمة">▶</button><button class="tkb" data-act="edit" data-arg="task:'+t.id+'" aria-label="تعديل">✎</button><button class="tkb" data-act="deltask" data-arg="'+t.id+'" aria-label="احذف">×</button>':'')+
      '<button class="tkb" data-act="tkmenu" data-arg="'+t.id+'" aria-label="المزيد" aria-expanded="'+open+'">⋯</button></div></div>'}).join('')+'</div>';
  }else tasksPage+='<div class="card"><div class="empty">مفيش مهام لليوم ده.</div></div>';
  tasksPage+='</div>';
  var notesPage=pageHead('الملاحظات',notes.length?notes.length+' ملاحظة':'')+'<div class="pg" style="--pc:var(--task)"><div class="card">'+
    '<div class="addmini"><textarea id="ntTx" rows="1" placeholder="اكتب ملاحظة" aria-label="ملاحظة" data-enter="addnote"></textarea><button class="btn primary" data-act="addnote">سجّل</button></div></div>';
  if(notes.length) notesPage+=notes.map(function(n){return '<div class="card ic"><ul class="list nt"><li class="ni"><span class="notetime num">'+n.at+'</span><span class="tx" style="white-space:pre-wrap">'+esc(n.t)+'</span><span class="mact"><button class="x" data-act="edit" data-arg="note:'+n.id+'" aria-label="\u062a\u0639\u062f\u064a\u0644">✎</button><button class="x" data-act="delnote" data-arg="'+n.id+'" aria-label="احذف">×</button></span></li></ul></div>'}).join('');
  else notesPage+='<div class="card"><div class="empty">مفيش ملاحظات لسه.</div></div>';
  notesPage+='</div>';
  if(ui.page==='tasks') return tasksPage;
  if(ui.page==='notes') return notesPage;
  var pTasks=h, pFun=funCard(k,d), pg=ui.dsub||'pray', own=(ui.tab==='spend'||ui.tab==='moments'||ui.tab==='fun'); if(own) pg=ui.tab;
  var PG=[['pray','الصلاة','--pc-pray'],['tasks','المهام والملاحظات','--task'],['habits',cgIn(k)?'العادات والأهداف':'العادات','--camp'],['rv','مراجعة اليوم','--camp'],['wr','مراجعة الأسبوع','--camp']];
  var HID={fun:['الرحلات','--fun'],carry:['متراكمة','--task'],moments:['لحظات مثيرة','--log'],spend:['المصروفات','--spend']};
  if(pg==='cgoals') pg='habits'; if(pg==='quick') pg='pray';
  if(HID[pg]) PG.push([pg,HID[pg][0],HID[pg][1]]);
  var bar='<div class="subtabs" role="tablist" aria-label="أقسام اليوم">'+PG.map(function(x){return '<button role="tab" style="--c:var('+x[2]+')" data-act="dsub" data-arg="'+x[0]+'" aria-selected="'+(pg===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>';
  var body=pg==='wr'?weekPage(k):pg==='habits'?habitsPage(k,d):pg==='rv'?rvPage(k,d):pg==='tasks'?pSum+carryLink()+pTasks:pg==='carry'?carryPage():pg==='cgoals'?cgPage(k,d):pg==='fun'?pFun:pg==='moments'?momPage(k):pg==='spend'?spendPage(k,d):prayPage(k,d);
  var pcol=(pg==='habits'||pg==='rv'||pg==='wr')?'--camp':(pg==='tasks'||pg==='carry')?'--task':pg==='cgoals'?'--camp':pg==='fun'?'--fun':pg==='moments'?'--log':pg==='spend'?'--spend':'--pc-pray';
  if(own) return hNav+'<div class="pgh"><b style="color:var('+pcol+')">'+HID[pg][0]+'</b></div><div class="pg" style="--pc:var('+pcol+')">'+body+'</div>';
  return hNav+bar+'<div class="pg" style="--pc:var('+pcol+')">'+body+'</div>';
}
var SPC=[['transport','مواصلات'],['tea','شاي'],['gum','لبان'],['tissue','مناديل'],['water','مياه'],['other','أخرى']];
function spName(c){var n='أخرى'; SPC.forEach(function(x){if(x[0]===c) n=x[1]}); return n}
function spTotal(d){var t=0; ((d&&d.expenses)||[]).forEach(function(x){t+=+x.a||0}); return r2(t)}
function spGroups(ex){
  var g=[], idx={};
  ex.forEach(function(x){
    var n=(x.c==='other')?String(x.n||'').trim():'', key=x.c+'|'+n;
    if(idx[key]===undefined){idx[key]=g.length; g.push({c:x.c,n:n,items:[],t:0})}
    var o=g[idx[key]]; o.items.push(x); o.t=r2(o.t+(+x.a||0));
  });
  return g.map(function(o){
    var one=o.items.length===1, x0=o.items[0];
    var E='تعديل';
    function acts(x){return '<span class="mact"><button class="x" data-act="edit" data-arg="spend:'+esc(x.id)+'" aria-label="'+E+'">✎</button><button class="x" data-act="delspend" data-arg="'+esc(x.id)+'" aria-label="احذف">×</button></span>'}
    var head='<li><span class="tx">'+spName(o.c)+(o.n?'<small>'+esc(o.n)+'</small>':'')+'</span><span class="meta num" style="font-size:15px;font-weight:500;color:var(--ink)">'+num(o.t)+' جنيه</span><span class="notetime num">'+(one?esc(x0.at||''):'×'+o.items.length)+'</span>'+(one?acts(x0):'')+'</li>';
    var subs=one?'':o.items.map(function(x){return '<li style="min-height:40px;padding-block:6px"><span class="tx"></span><span class="meta num" style="font-size:14px">'+num(+x.a||0)+' جنيه</span><span class="notetime num">'+esc(x.at||'')+'</span>'+acts(x)+'</li>'}).join('');
    return '<div class="card ic"><ul class="list nt sl">'+head+subs+'</ul></div>';
  }).join('');
}
function spendPage(k,d){
  var ex=d.expenses||[], tot=spTotal(d), cat=ui.spCat||'transport', by={};
  ex.forEach(function(x){by[x.c]=r2((by[x.c]||0)+(+x.a||0))});
  var h='<div class="card"><h2>مصروفات اليوم <small class="num">'+ex.length+' بند</small></h2><div class="score-head" style="margin-bottom:12px"><div class="big num">'+num(tot)+'<small>جنيه</small></div><div class="muted" style="font-size:13px">إجمالي اليوم</div></div>';
  var tg=SPC.filter(function(x){return by[x[0]]}).map(function(x){return '<span class="tag num">'+x[1]+' '+num(by[x[0]])+'</span>'}).join('');
  if(tg) h+='<div class="subj-sum" style="margin-top:0">'+tg+'</div>';
  var cash=(typeof d.cash==='number')?d.cash:null, rem=(cash===null)?null:r2(cash-tot);
  h+='<div style="border-top:1px solid var(--line);margin-top:14px;padding-top:14px"><div class="row" style="align-items:flex-end"><div style="flex:1 1 120px"><label class="field-label" for="spCash">المبلغ اللي معايا</label><input type="text" id="spCash" inputmode="decimal" placeholder="مثلاً 200" value="'+(cash===null?'':cash)+'" data-enter="setcash" autocomplete="off"></div><button class="btn primary" data-act="setcash">حفظ</button></div>';
  h+=(rem===null)?'':'<div class="score-head" style="margin-top:12px"><div class="big num"'+(rem<0?' style="color:var(--danger)"':'')+'>'+(rem<0?'−':'')+String(Math.abs(rem))+'<small>جنيه</small></div><div class="muted" style="font-size:13px">'+(rem<0?'عجز عن اللي معاك':'المتبقي')+'</div></div>';
  h+='</div>';
  h+='</div><div class="card"><h2>سجّل مصروف</h2><div class="row" style="margin-bottom:12px">'+SPC.map(function(x){return '<button class="chip" data-act="spcat" data-arg="'+x[0]+'" aria-pressed="'+(cat===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
    '<div class="addmini"><input type="text" id="spAmt" inputmode="decimal" placeholder="المبلغ بالجنيه" aria-label="المبلغ" data-enter="addspend" autocomplete="off"><button class="btn primary" data-act="addspend">أضف</button></div>'+
    (cat==='other'?'<div class="addmini" style="margin-top:8px"><input type="text" id="spNote" placeholder="إيه المصروف؟ (اختياري)" aria-label="وصف المصروف" data-enter="addspend" autocomplete="off"></div>':'')+'</div>';
  h+='<div class="dh">المصروفات المسجلة <span class="num">'+(ex.length||'')+'</span></div>';
  h+=ex.length?spGroups(ex):'<div class="card"><div class="empty">مفيش مصروفات في اليوم ده.</div></div>';
  return h;
}
var WRD=[['quran','ورد القرآن'],['am','أذكار الصباح'],['pm','أذكار المساء'],['sl','أذكار النوم'],['sn','السنن الرواتب'],['du','الضحى'],['wt','الوتر']];
function wdN(d){var n=0; WRD.forEach(function(w){if(d.wd&&d.wd[w[0]]) n++}); return n}
function fxm(a,b){a=a-b*Math.floor(a/b); return a<0?a+b:a}
var PT_C={};
function ptimes(k){
  if(PT_C[k]) return PT_C[k];
  var p=k.split('-'),Y=+p[0],M=+p[1],D=+p[2],la=28.4167,lo=30.7833,R=Math.PI/180;
  var tz=-new Date(Y,M-1,D,12).getTimezoneOffset()/60, jd=Date.UTC(Y,M-1,D)/864e5+2440587.5-lo/360;
  function sp(t){var d=jd+t-2451545,g=fxm(357.529+0.98560028*d,360),q=fxm(280.459+0.98564736*d,360),L=fxm(q+1.915*Math.sin(g*R)+0.02*Math.sin(2*g*R),360),e=23.439-3.6e-7*d,ra=fxm(Math.atan2(Math.cos(e*R)*Math.sin(L*R),Math.cos(L*R))/R/15,24);return {dec:Math.asin(Math.sin(e*R)*Math.sin(L*R))/R,eq:q/15-ra}}
  function md(t){return fxm(12-sp(t).eq,24)}
  function sa(a,t,ccw){var dc=sp(t).dec,v=Math.acos((-Math.sin(a*R)-Math.sin(dc*R)*Math.sin(la*R))/(Math.cos(dc*R)*Math.cos(la*R)))/R/15;return md(t)+(ccw?-v:v)}
  function as(t){var dc=sp(t).dec;return sa(-Math.atan(1/(1+Math.tan(Math.abs(la-dc)*R)))/R,t)}
  var o=tz-lo/15;
  return PT_C[k]={fajr:sa(19.5,5/24,true)+o,dhuhr:md(.5)+o,asr:as(13/24)+o,maghrib:sa(0.833,.75)+o,isha:sa(17.5,.75)+o};
}
function pf(h){h=fxm(h+0.5/60,24); var H=Math.floor(h),m=Math.floor((h-H)*60); return (H%12||12)+':'+(m<10?'0':'')+m+(H<12?' ص':' م')}
function nextP(k,T){
  if(k!==todayKey()) return '';
  var nw=new Date(), hn=nw.getHours()+nw.getMinutes()/60, nm='', t=0;
  for(var i=0;i<5;i++){if(T[PR[i][0]]>hn){nm=PR[i][1]; t=T[PR[i][0]]; break}}
  if(!nm){nm=PR[0][1]; t=ptimes(addDays(k,1)).fajr+24}
  var m=Math.max(0,Math.round((t-hn)*60)), x=m>=60?Math.floor(m/60)+' س '+(m%60)+' د':m+' د';
  return '<div id="nxP" class="muted num" style="font-size:13px;margin:6px 0 10px">الجاية: '+nm+' '+pf(t)+' · بعد '+x+' · توقيت مطاي</div>';
}
function wirdCard(k,d){
  var n=wdN(d), WRv=(goals.wr&&typeof goals.wr==='object')?goals.wr:{}, anyT=false;
  var rows=WRD.map(function(w){
    var on=!!(d.wd&&d.wd[w[0]]), tv=WRv[w[0]]||''; if(tv) anyT=true;
    return '<li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="togglewd" data-arg="'+w[0]+'" aria-label="'+w[1]+'">'+(on?'✓':'')+'</button>'+
      '<span class="tx"'+(on?' style="color:var(--ink)"':' style="color:var(--ink2)"')+'>'+w[1]+'</span>'+
      '<input type="time" class="wrt'+(tv?' has':'')+'" id="wrt-'+w[0]+'" data-wr="'+w[0]+'" value="'+esc(tv)+'" step="60" title="وقت التذكير (اختياري)" aria-label="وقت تذكير '+w[1]+'">'+
      '<span class="meta">'+(on?'تم':'')+'</span></li>';
  }).join('');
  return '<div class="card"><h2>الورد والأذكار <small class="num">'+n+' من '+WRD.length+'</small></h2><div class="track" style="margin-bottom:4px"><span style="width:'+(n/WRD.length*100)+'%;background:var(--pc)"></span></div><ul class="list prl">'+rows+'</ul>'+
    (anyT?'':'<div class="muted" style="font-size:12px;margin-top:8px">حطّ وقت جنب أي ورد يوصلك تذكير بيه</div>')+'</div>';
}
function dsc(k){var d=days[k]; if(!d) return 0; var a=[prayN(d)/5,wdN(d)/WRD.length], hb=habsActive(k); if(hb.length) a.push(hb.filter(function(x){return d.hb&&d.hb[x.id]}).length/hb.length); return a.reduce(function(s,x){return s+x},0)/a.length}
function heatReview(){
  var tk=todayKey(), st=addDays(weekStart(tk),-119), c='', n=0;
  for(var i=0;i<126;i++){var k=addDays(st,i); if(k>tk){c+='<i style="visibility:hidden"></i>'; continue}
    var s=dsc(k), l=s<=0?0:s<.34?1:s<.67?2:s<1?3:4; if(l) n++;
    c+='<i title="'+k+'" style="border-radius:3px;background:'+(l?'color-mix(in srgb,var(--accent) '+(l*25)+'%,transparent)':'var(--grid)')+(k===tk?';outline:1px solid var(--ink2)':'')+'"></i>'}
  return '<div class="card"><h2>خريطة الالتزام <small class="num">'+n+' يوم نشط في 18 أسبوع</small></h2><div style="overflow-x:auto;direction:ltr"><div style="display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,14px);grid-auto-columns:14px;gap:3px;width:max-content">'+c+'</div></div><div class="muted" style="font-size:12px;margin-top:8px">الصلاة + الورد والأذكار + العادات</div></div>';
}
function moodReview(){
  var tk=todayKey(), S=[['e','الطاقة','--score'],['m','المزاج','--pc'],['f','التركيز','--glow']], cnt=0, sv='';
  var ks=[]; for(var i=29;i>=0;i--) ks.push(addDays(tk,-i));
  S.forEach(function(s){var pth='',pen=false,sum=0,c=0;
    ks.forEach(function(k,i){var v=days[k]&&days[k].rv?days[k].rv[s[0]]:0; if(v>=1&&v<=5){pth+=(pen?'L':'M')+(5+i/29*290).toFixed(1)+' '+(110-(v-1)*25)+' '; pen=true; sum+=v; c++; cnt++}else pen=false});
    s.push(c?(sum/c).toFixed(1):'-'); sv+='<path d="'+pth+'" fill="none" stroke="var('+s[2]+')" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'});
  if(!cnt) return '<div class="card"><h2>الطاقة والمزاج والتركيز</h2><div class="empty">سجّل مراجعة يومك وهيظهر الرسم هنا.</div></div>';
  var g=''; for(var j=1;j<=5;j++) g+='<line x1="5" x2="295" y1="'+(110-(j-1)*25)+'" y2="'+(110-(j-1)*25)+'" stroke="var(--grid)"/>';
  return '<div class="card"><h2>الطاقة والمزاج والتركيز <small class="num">آخر 30 يوم · التقييم من 1 لـ 5</small></h2><div style="direction:ltr"><svg viewBox="0 0 300 120" width="100%" role="img" aria-label="الطاقة والمزاج والتركيز">'+g+sv+'</svg></div><div class="row" style="gap:14px;margin-top:8px;font-size:13px">'+S.map(function(s){return '<span><i class="dot" style="background:var('+s[2]+')"></i> '+s[1]+' <b class="num">'+s[3]+'</b></span>'}).join('')+'</div></div>';
}
var PR=[['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
function prayN(d){var n=0; PR.forEach(function(p){if(d.pray&&d.pray[p[0]]) n++}); return n}
function prayPage(k,d){return prayPage0(k,d)+(k===todayKey()?sleepBox():'')}
function prayPage0(k,d){
  var n=prayN(d), PT=ptimes(k);
  var h='<div class="card"><h2>الصلوات <small class="num">'+n+' من 5</small></h2>'+nextP(k,PT)+'<div class="track" style="margin-bottom:4px"><span style="width:'+(n/5*100)+'%;background:var(--pc)"></span></div><ul class="list prl">'+PR.map(function(p){var on=!!(d.pray&&d.pray[p[0]]);
    return '<li><button class="check" role="checkbox" aria-checked="'+on+'" data-act="togglepray" data-arg="'+p[0]+'" aria-label="'+p[1]+'">'+(on?'✓':'')+'</button><span class="tx"'+(on?' style="color:var(--ink)"':' style="color:var(--ink2)"')+'>'+p[1]+'</span><span class="meta num">'+pf(PT[p[0]])+(on?' · تمت':'')+'</span></li>'}).join('')+'</ul></div>';
  h+=wirdCard(k,d);
  var ws=weekStart(k), tot=0, row='', wk=[];
  for(var i=0;i<7;i++){var dk=addDays(ws,i), c=prayN(getDay(dk)); tot+=c; wk.push(dk);
    row+='<button class="dc'+(dk===todayKey()?' today':'')+'" data-act="openday" data-arg="'+dk+'" aria-pressed="'+(dk===k)+'" aria-label="'+longDate(dk)+'"><span class="w">'+WDS[i]+'</span><span class="d num">'+c+'</span><span class="bar"><i style="width:'+(c/5*100)+'%;background:var(--pc)"></i></span></button>'}
  h+='<div class="card"><h2>الأسبوع <small class="num">'+tot+' من '+((elapsedN(wk)||7)*5)+' صلاة</small></h2><div class="daysrow">'+row+'</div></div>';
  return h;
}



function dayPanel(k){
  var d=getDay(k), m=dayM(k);
  var h='<div class="panel"><div class="panel-h"><b>'+longDate(k)+'</b>';
  h+=m.tracked?'<span><span class="lvl">'+lvl(m.score)+'</span> <b class="num" style="margin-inline-start:6px">'+Math.round(m.score)+'%</b></span>':'<span class="muted" style="font-size:13px">يوم من غير تسجيل</span>';
  h+='</div>'+dayMeters(m,d,k);
  var pn=prayN(d); if(pn) h+='<div class="subj-sum"><span class="tag pray">صلاة '+pn+' من 5</span></div>';
  var spT=spTotal(d); if(spT) h+='<div class="subj-sum"><span class="tag" style="background:color-mix(in srgb,var(--spend) 16%,transparent);color:var(--spend)">مصروفات '+num(spT)+' جنيه</span></div>'; var bk=bikeStats(d); if(bk.n) h+='<div class="subj-sum"><span class="tag fun">🚲 '+num(bk.km)+' كم'+(bk.m?' · '+hrs(bk.m):'')+'</span></div>';
  h+='<div class="panel-foot"><span class="muted" style="font-size:13px">'+(d.notes.length?d.notes.length+' ملاحظات':'مفيش ملاحظات')+'</span><button class="btn sm" data-act="openday" data-arg="'+k+'">عرض اليوم</button></div></div>';
  return h;
}

function monthView(){
  var y=ui.mY, m=ui.mM, weeks=monthWeeks(y,m), tk=todayKey();
  var h='<div class="card"><div class="datenav"><button class="icon-btn" data-act="mprev" aria-label="الشهر اللي قبله">›</button>'+
    '<div class="t"><b>'+MONTHS[m]+' '+y+'</b><span>'+daysIn(y,m)+' يوم · '+weeks.length+' أسابيع</span></div>'+
    '<button class="icon-btn" data-act="mnext" aria-label="الشهر اللي بعده">‹</button></div>'+
    ((y!==new Date().getFullYear()||m!==new Date().getMonth())?'<div style="text-align:center;margin-top:8px"><button class="btn sm" data-act="mtoday">ارجع لشهر النهارده</button></div>':'')+
    '<div style="text-align:center;margin-top:10px"><button class="btn sm" data-act="mstats">إحصائيات الشهر ›</button></div></div>';

  weeks.forEach(function(ws,wi){
    var keys=[]; for(var j=0;j<7;j++) keys.push(addDays(ws,j));
    var W=agg(keys), selK=ui.sel[ws];
    if(!selK && keys.indexOf(tk)>=0) selK=tk;
    h+='<section class="week" aria-label="الأسبوع '+(wi+1)+'"><div class="week-h"><b>الأسبوع '+(wi+1)+' <span class="num">· '+rangeLabel(keys[0],keys[6])+'</span></b>'+
      '<span class="num">'+(W.avg==null?'لسه':Math.round(W.avg)+'%')+(W.bikeKm?' · 🚲 '+num(W.bikeKm)+' كم':'')+'</span></div><div class="daysrow">';
    keys.forEach(function(dk,di){
      var dm=dayM(dk), inM=(monthOf(dk)===m);
      h+='<button class="dc'+(inM?'':' off')+(dk===tk?' today':'')+'" data-act="selday" data-arg="'+dk+'" data-wk="'+ws+'" aria-pressed="'+(dk===selK)+'" aria-label="'+longDate(dk)+'">'+
        '<span class="w">'+WDS[di]+'</span><span class="d num">'+dayNum(dk)+'</span><span class="bar"><i style="width:'+(dm.tracked?Math.round(dm.score):0)+'%"></i></span></button>';
    });
    h+='</div>';
    if(selK) h+=dayPanel(selK);
    else h+='<div class="empty" style="margin-top:10px">اختار يوم</div>';
    h+='</section>';
  });
  return h;
}

/* ---------- charts ---------- */
function chartW(){var v=gid('view'); return Math.max(260,(v?v.clientWidth:340)-38)}
function topRound(x,y,w,h,r){
  r=Math.min(r,w/2,h); if(h<=0) return '';
  return 'M'+x+' '+(y+h)+'V'+(y+r)+'Q'+x+' '+y+' '+(x+r)+' '+y+'H'+(x+w-r)+'Q'+(x+w)+' '+y+' '+(x+w)+' '+(y+r)+'V'+(y+h)+'Z';
}
function frame(W,H,pt,pb,pr,pl,max,ticks,fmt){
  var ih=H-pt-pb, s='';
  ticks.forEach(function(t){
    var y=pt+ih-(t/max)*ih;
    s+='<line class="'+(t===0?'base':'gl')+'" x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'"/>'+
       '<text class="ax" x="'+(W-pr+6)+'" y="'+(y+4)+'" text-anchor="start">'+fmt(t)+'</text>';
  });
  return s;
}
function evalKeys(anchor,mode){
  if(mode==='day') return [anchor];
  if(mode==='year') return periodKeys('year',anchor);
  var out=[];
  if(mode==='week'){var s=weekStart(anchor); for(var i=0;i<7;i++) out.push(addDays(s,i))}
  else{var d=parse(anchor), y=d.getFullYear(), m=d.getMonth(); for(var j=1;j<=daysIn(y,m);j++) out.push(y+'-'+p2(m+1)+'-'+p2(j))}
  return out;
}
function shiftAnchor(anchor,mode,dir){
  if(mode==='day') return addDays(anchor,dir);
  if(mode==='week') return addDays(anchor,7*dir);
  if(mode==='year') return (+anchor.slice(0,4)+dir)+'-01-01';
  var d=parse(anchor); d.setDate(1); d.setMonth(d.getMonth()+dir); return key(d);
}
function reviewView(){
  CH={};
  var mode=ui.eMode, keys=evalKeys(ui.eAnchor,mode), A=agg(keys), W=PW(mode);
  var pk0=evalKeys(shiftAnchor(ui.eAnchor,mode,-1),mode), tk0=todayKey(), el0=keys.filter(function(k){return k<=tk0}).length;
  PARTIAL=(mode!=='day'&&el0>0&&el0<keys.length&&keys[0]<=tk0);
  var P=agg(PARTIAL?pk0.slice(0,el0):pk0);
  var ed=parse(ui.eAnchor), tk=todayKey();
  var title=mode==='day'?longDate(ui.eAnchor):mode==='week'?rangeLabel(keys[0],keys[keys.length-1]):mode==='month'?MONTHS[ed.getMonth()]+' '+ed.getFullYear():String(ed.getFullYear());
  var cur=mode==='day'?(ui.eAnchor===tk):mode==='week'?(weekStart(tk)===weekStart(ui.eAnchor)):mode==='month'?(tk.slice(0,7)===ui.eAnchor.slice(0,7)):(tk.slice(0,4)===ui.eAnchor.slice(0,4));
  if(ui.eMom) return momsReview(keys,title);
  var sub=mode==='day'?ed.getFullYear()+' · '+(A.tracked?'مسجل':'مفيش تسجيل'):A.tracked+' من '+A.n+' يوم مسجل';
  var SEG=[['day','يومي'],['week','أسبوعي'],['month','شهري'],['year','سنوي']];
  var h='<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:14px"><div class="seg" role="group" aria-label="الفترة">'+
    SEG.map(function(s){return '<button data-act="emode" data-arg="'+s[0]+'" aria-pressed="'+(mode===s[0])+'">'+s[1]+'</button>'}).join('')+'</div>'+
    (cur?'':'<button class="btn sm" data-act="enow">'+W.now+'</button>')+'</div>'+
    '<div class="datenav"><button class="icon-btn" data-act="eprev" aria-label="الفترة اللي قبلها">›</button><div class="t"><b class="num">'+title+'</b><span>'+sub+'</span></div><button class="icon-btn" data-act="enext" aria-label="الفترة اللي بعدها">‹</button></div></div>';

  if(mode==='week') h+=wrCard(keys[0]);
  h+=carryReview(keys,mode);
  h+=sleepReview(keys,evalKeys(shiftAnchor(ui.eAnchor,mode,-1),mode),mode);
  var delta='';
  if(A.avg!=null&&P.avg!=null){
    var dd=Math.round(A.avg-P.avg);
    delta='<div class="delta '+(dd>=0?'up':'down')+' num">'+(dd===0?'زي '+W.prev:(dd>0?'▲ أحسن بـ '+dd+' نقطة':'▼ أقل بـ '+Math.abs(dd)+' نقطة')+' من '+W.prev)+'</div>';
  }
  var tg=0, pgl=0;
  keys.forEach(function(k){var g=gw(k); pgl+=g.pray; tg+=g.taskRate});
  pgl=Math.round(pgl/keys.length*10)/10; tg=Math.round(tg/keys.length);
  if(mode==='month'||mode==='year'){var MG=gRes(mode,mode==='month'?ui.eAnchor.slice(0,7):ui.eAnchor.slice(0,4)); if(MG.explicit){pgl=Math.min(5,MG.v.pray); tg=Math.min(100,MG.v.taskRate)}}
  var PP=prayProg(A,keys,pgl);
  var tPct=A.total?A.done/A.total*100:0;
  h+='<div class="card"><div class="score-head"><div class="big num">'+(A.avg==null?'—':Math.round(A.avg))+'<small>%</small></div><div><div class="lvl">'+(A.avg==null?'مفيش بيانات':lvl(A.avg))+'</div><div class="muted" style="font-size:13px;margin:4px 0 2px">متوسط درجة اليوم (مهام + صلاة)</div>'+delta+'</div></div>'+
    '<div class="meters">'+
    meter('المهام','--task',A.total?A.done+' من '+A.total+' (هدفك '+tg+'%)':'مفيش مهام',tPct)+
    meter('الصلاة','--pc-pray',PP.txt,PP.pct)+'</div></div>';

  h+='<button class="card mcard" data-act="emoms"><span class="mc-h"><span class="fold-t"><b>لحظات مثيرة</b></span><i class="chev" aria-hidden="true">‹</i></span><span class="big num" style="display:block;margin-top:6px">'+momsIn(keys).length+'</span></button>';

  var gs=chartGroups(mode,ui.eAnchor), si=scoreItems(gs);
  h+='<div class="card chartbox"><h2>درجة الإنجاز (مهام + صلاة) '+(mode==='year'?'شهر بشهر':'يوم بيوم')+'</h2>'+
    proChart('score',si,{max:100,ticks:[0,50,100],fmt:function(t){return t+'%'},color:'--score',aria:'إنجاز المهام',h:190,sel:defSel(gs,si,mode,ui.eAnchor),legend:'<span><i class="dot" style="background:var(--score)"></i>'+(mode==='year'?'متوسط الشهر':'تحقيق اليوم')+'</span><span>100% = حققت هدف المهام والصلاة</span>'})+'</div>';

  h+=prayReview(A,P,mode);
  h+=glowReview(A,P,mode);
  h+=spendReview(A,P,mode);
  h+=funReview(A,P,mode);
  h+=moodReview()+heatReview();
  return h;
}

function gShift(a,mode,dir){
  if(mode==='week') return addDays(a,7*dir);
  if(mode==='month') return shiftAnchor(a,'month',dir);
  return (+a.slice(0,4)+dir)+'-01-01';
}
function gLbl(m,k){return m==='week'?rangeLabel(k,addDays(k,6)):m==='month'?MONTHS[+k.slice(5,7)-1]+' '+k.slice(0,4):k}
