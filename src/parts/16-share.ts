/* the share sheet lives in src/screens/share.ts */
var SHARE_DEPS:any = {
  p2:p2, todayKey:todayKey, cmdDigits:cmdDigits, gid:gid, toast:toast, MONTHS:MONTHS, PR:PR, WRD:WRD,
  days:function(){ return days }, goals:function(){ return goals }, moms:function(){ return moms },
  get on(){ return SHARE_ON }, set on(v){ SHARE_ON = v },
  doc:function(){ return document }, nav:function(){ return navigator }
};
var SHARE_SEC = SHX.SHARE_SEC, SHARE_ON = SHX.SHARE_ON;
function shareEmpty(v){ return SHX.shareEmpty(v) }
function shareClock(ms){ return SHX.shareClock(SHARE_DEPS, ms) }
function shareLine(f, it){ return SHX.shareLine(SHARE_DEPS, f, it) }
function shareBuild(){ return SHX.shareBuild(SHARE_DEPS) }
function shareClose(){ return SHX.shareClose(SHARE_DEPS) }
function shareDraw(){ return SHX.shareDraw(SHARE_DEPS) }
function shareOpen(){ return SHX.shareOpen(SHARE_DEPS) }
function shareGo(){ return SHX.shareGo(SHARE_DEPS) }
