/* The feed network layer and its small pure helpers: a short hash for ids, the host of a
   link, the Moodle export fix, a readable error, and fetching the file. No page state. */

export function h32(s: any): string { var h = 5381, i = 0; s = String(s==null?'':s); for (i=0;i<s.length;i++) h = ((h*33)^s.charCodeAt(i))>>>0; return h.toString(36) }

export function feedEvId(fid: string, uid: any, start: any): string { return 'ics-'+fid+'-'+h32(String(uid||'')+'@'+start) }

export function feedHost(url: any): string {
  var m = /^https?:\/\/([^\/?#]+)/i.exec(String(url||''));
  return m ? m[1] : 'تقويم مستورد';
}

/* Moodle's user/monthnow export comes back empty; all/recentupcoming returns the whole calendar. */
export function feedMoodleFix(url: any): string {
  var u = String(url||'');
  if (!/[?&]preset_/.test(u)) return u;
  return u.replace(/([?&])preset_what=[^&]*/, '$1preset_what=all').replace(/([?&])preset_time=[^&]*/, '$1preset_time=recentupcoming');
}

export function feedErr(e: any): string {
  var m = (e&&(e.message||e.name))||String(e||'');
  if (/Failed to fetch|NetworkError|Load failed|CORS|TypeError/i.test(m)) return 'المتصفح مش بيسمح بقراءة الرابط من برّه — نزّل الملف والزقه، أو استخدم التطبيق';
  return m||'مقدرتش أجيبه';
}

/* The link is read by the Android layer (no CORS there); in the browser we try and explain a refusal. */
export function feedFetch(url: any): Promise<string> {
  var w: any = window;
  if (w.YawmiFeed && w.YawmiFeed.fetch) return w.YawmiFeed.fetch(url);
  if (!/^https?:\/\//i.test(url)) return Promise.reject(new Error('الرابط لازم يبدأ بـ http'));
  if (!w.fetch) return Promise.reject(new Error('المتصفح ده مش بيعرف يقرا الروابط'));
  return w.fetch(url, { cache: 'no-store' }).then(function (r: any) {
    if (!r.ok) throw new Error('السيرفر رد '+r.status);
    return r.text();
  });
}

/* Imported calendars: applying a fetched list to the days, dropping a feed, adding one,
   refreshing it, and the quiet refresh on open. Edits days and goals through the deps. */

export interface FeedStoreDeps {
  days: any;
  goals: any;
  key: any;
  editDay: any;
  commit: any;
  render: any;
  toast: any;
  ui: any;
  icsParse: any;
  feedFetch: any;
  feedMoodleFix: any;
  feedErr: any;
  feedEvId: any;
  feedHost: any;
  feeds: any;
  feedById: any;
}

export function feedStore(P: FeedStoreDeps) {
function feedApply(fid,list){
  var f=P.feedById(fid);
  if(!f) return 0;
  var seen={}, touched={}, n=0;
  (list||[]).forEach(function(x){
    if(!x||!x.s) return;
    var id=P.feedEvId(fid,x.uid,x.s);
    if(seen[id]) return;
    seen[id]=1;
    var k=P.key(new Date(x.s)), d=P.editDay(k), hit=false;
    d.evs=d.evs||[];
    var rec={id:id,t:x.sum,s:x.s,e:(x.e==null?x.s:x.e),loc:x.loc||'',cal:'',w:'ics',feed:fid,uid:x.uid||'',cat:x.cat||''};
    d.evs.forEach(function(y,i){ if(y&&y.id===id){ d.evs[i]=rec; hit=true } });
    if(!hit) d.evs.push(rec);
    touched[k]=1; n++;
  });
  /* اللي اتشال من المصدر بيتشال من الإدارة */
  Object.keys(P.days).forEach(function(k){
    var evs=(P.days[k]&&P.days[k].evs)||[], keep=[], cut=false;
    evs.forEach(function(y){ if(y&&y.feed===fid&&!seen[y.id]){ cut=true; return } keep.push(y) });
    if(cut){ P.days[k].evs=keep; touched[k]=1 }
  });
  f.n=n; f.at=Date.now(); f.empty=(n===0);
  Object.keys(touched).forEach(function(k){ P.commit(k) });
  P.commit('goals');
  return n;
}
function feedDrop(fid){
  var touched={};
  Object.keys(P.days).forEach(function(k){
    var evs=(P.days[k]&&P.days[k].evs)||[];
    if(!evs.some(function(y){return y&&y.feed===fid})) return;
    P.days[k].evs=evs.filter(function(y){return !(y&&y.feed===fid)});
    touched[k]=1;
  });
  P.goals.feeds=P.feeds().filter(function(f){return f&&f.id!==fid});
  Object.keys(touched).forEach(function(k){ P.commit(k) });
  P.commit('goals');
}
function feedNew(url,name?){
  var id='f'+h32(String(url||name||'')+Date.now());
  P.feeds().push({id:id,name:name||P.feedHost(url),url:url||'',at:0,n:0,err:'',empty:false});
  P.commit('goals');
  return id;
}
function feedRefresh(fid,manual){
  var f=P.feedById(fid);
  if(!f) return Promise.resolve();
  if(!f.url){ if(manual) P.toast('التقويم ده اتضاف من ملف، مفيش رابط يتحدّث منه'); return Promise.resolve() }
  if(manual){ f.err=''; P.render() }
  var url=f.url;
  return P.feedFetch(url).then(function(txt){
    var list=P.icsParse(txt);
    if(!list.length&&/[?&]preset_/.test(url)){
      var alt=P.feedMoodleFix(url);
      if(alt!==url) return P.feedFetch(alt).then(function(t2){
        var l2=P.icsParse(t2);
        if(l2.length){ f.url=alt; return {list:l2,fixed:true} }
        return {list:[],fixed:false};
      });
    }
    return {list:list,fixed:false};
  }).then(function(r){
    var n=feedApply(fid,r.list);
    if(r.fixed) P.toast('الرابط ده كان بيرجع فاضي — ظبطته على «كل المواعيد»');
    else if(!n) P.toast('الرابط رجع من غير ولا موعد. جرّب تصدير «كل المواعيد» من Moodle.');
    else P.toast(n===1?'اتستورد موعد واحد':(n+' موعد اتستوردوا'));
    if(manual||P.ui.page==='feeds') P.render();
  }).catch(function(e){
    f.err=P.feedErr(e); f.at=Date.now(); P.commit('goals');
    if(manual||P.ui.page==='feeds'){ P.render(); P.toast('مقدرتش أجيب التقويم: '+f.err) }
  });
}
function feedAddFromUrl(url){
  url=String(url||'').trim();
  if(!/^https?:\/\//i.test(url)){ P.toast('الصق رابط بيبدأ بـ http'); return }
  var fid=feedNew(url);
  P.render();
  feedRefresh(fid,false);
}
function feedAddFromText(txt,name){
  var list=P.icsParse(txt);
  if(!list.length){ P.toast('مفيش مواعيد في المحتوى ده'); return }
  var fid=feedNew('',name||'ملف مستورد');
  feedApply(fid,list);
  P.render();
  P.toast(list.length===1?'اتستورد موعد واحد':(list.length+' موعد اتستوردوا'));
}
function feedAuto(){
  if(!window.YawmiFeed) return;
  P.feeds().forEach(function(f){
    if(!f||!f.url) return;
    if(Date.now()-(+f.at||0)<600000) return;
    feedRefresh(f.id,false);
  });
}
  return { feedApply, feedDrop, feedNew, feedRefresh, feedAddFromUrl, feedAddFromText, feedAuto };
}
