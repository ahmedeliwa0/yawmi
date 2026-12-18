/* Settings and data: sync now, the alarm test and settings, adding a glow-up goal, signing out, wiping the device copy, notifications, and exporting or importing the backup. */
export interface SettingsActionDeps {
  alarmPaint: any;
  collectPhotos: any;
  commit: any;
  firebase: any;
  flushAll: any;
  forgetLock: any;
  gid: any;
  goals: any;
  location: any;
  pending: any;
  setStatus: any;
  st: any;
  toast: any;
  todayKey: any;
  uid: any;
  val: any;
  moms: any;
  days: any;
}

export function settingsActions(D: SettingsActionDeps) {
  return {
  retrynow:function(){D.flushAll(); D.setStatus('wait','جاري المزامنة')},
  alarmtest:function(){ if(!window.yawmiAlarmTest){ D.toast('التجربة في تطبيق الأندرويد بس'); return }
    window.yawmiAlarmTest().then(function(st){ D.toast(st&&st.testAt? 'التنبيه جاي بعد ١٠ ثواني' : 'مش قادر أسلّح التجربة'); setTimeout(function(){ D.alarmPaint() },500); }).catch(function(){ D.toast('مش قادر أسلّح التجربة') }) },
  alarmset:function(){ if(window.yawmiAlarmSettings) window.yawmiAlarmSettings().then(function(){ setTimeout(function(){ D.alarmPaint() },800) }); else D.toast('ده في تطبيق الأندرويد بس') },
  addglow:function(){
    var t=D.val('glTx').trim(); if(!t){var e0=D.gid('glTx'); if(e0) e0.focus(); return}
    D.goals.g=D.goals.g||[]; D.goals.g.push({id:D.uid(),t:t,s:D.todayKey(),c:null,r:D.val('glRm')||null});
    D.gid('glTx').value=''; var gre=D.gid('glRm'); if(gre) gre.value=''; D.commit('goals');  var el=D.gid('glTx'); if(el) el.focus();
  },
  logout:function(){
    var n=D.pending();
    var msg='تسجيل الخروج والرجوع لشاشة الدخول؟\n\n';
    msg+=n?('فيه '+n+' تعديل لسه مترفعوش للسيرفر. هيفضلوا محفوظين على الجهاز، ومش هيوصلوا لحسابك غير لما تدخل تاني من نفس الجهاز.\n\n'):'كل حاجة متزامنة مع حسابك.\n\n';
    msg+='بياناتك على الجهاز مش هتتمسح.';
    if(!confirm(msg)) return;
    var done=function(){ D.location.reload() };
    try{ D.firebase.auth().signOut().then(done,done) }catch(e){ done() }
  },
  wipelocal:function(){
    var n=D.pending();
    if(n){ alert('فيه '+n+' تعديل لسه مترفعوش. استنى لحد ما المزامنة تخلص قبل ما تمسح بيانات الجهاز.'); return }
    if(!confirm('مسح بيانات الإدارة من الجهاز؟\n\nهيتشال كل حاجة محفوظة على الموبايل: الأيام والأهداف والمصروفات والصور. اللي متزامن مع حسابك هيرجع لما تدخل تاني.')) return;
    if(!confirm('متأكد؟ الحذف من الجهاز مش بيترجع.')) return;
    try{ Object.keys(localStorage).forEach(function(k){ if(k===LS||k.indexOf(LS+'.')===0) localStorage.removeItem(k) }) }catch(e){}
    /* the habits password goes with the rest: wiping the device is the one way out of it */
    try{ D.forgetLock() }catch(e){}
    D.location.reload();
  },
  notif:function(){ if(typeof window.yawmiPush==='function') window.yawmiPush(); else D.toast('الإشعارات بتتفعّل في تطبيق الأندرويد بس'); },
  notifstatus:function(){
    if(!(window.YawmiNative&&window.YawmiNative.status)){ D.toast('الإشعارات بتتفعّل في تطبيق الأندرويد بس'); return }
    window.YawmiNative.status().then(function(s){ alert(s) }).catch(function(){ D.toast('مقدرتش أقرا حالة الإشعارات') });
  },
  exportdata:function(){
    var c=window.claude; if(!c||!c.use){D.toast('\u0627\u0644\u062a\u0635\u062f\u064a\u0631 \u0645\u0634 \u0645\u062a\u0627\u062d \u0647\u0646\u0627'); return}
    c.use('downloads').then(function(dl){
      if(!dl){D.toast('\u0627\u0644\u062a\u0635\u062f\u064a\u0631 \u0645\u0634 \u0645\u062a\u0627\u062d \u0647\u0646\u0627'); return}
      var bk: any = {app:'yawmi',exported:new Date().toISOString(),days:D.days,goals:D.goals,state:D.st,moments:D.moms}, bkBad=0; D.toast('جاري تجهيز النسخة مع الصور…');
      return D.collectPhotos().then(function(r){bk.photos=(r as any).p; bkBad=(r as any).bad; return dl.save({filename:'yawmi-backup-'+D.todayKey()+'.json',data:JSON.stringify(bk)})}).then(function(){D.toast(bkBad?('اتحفظت النسخة، '+bkBad+' صورة مقدرتش أجيبها كاملة'):'اتحفظت النسخة مع الصور')});
    }).catch(function(e){if(e&&e.code==='declined') return; D.toast('\u062a\u0639\u0630\u0651\u0631 \u0627\u0644\u062a\u0635\u062f\u064a\u0631')});
  },
  importdata:function(){var f=D.gid('impF'); if(f) f.click()},
  };
}
